// Duels between two connections of one room (a class room or one world screen). Pure logic, tested
// directly; the hubs pass duel messages here and the Durable Objects call tick() about twice a second
// while anything is going on. Rules and timings are in src/net/duel.ts. The server picks every
// question and checks every answer; each game moves its own coins when the duel starts and ends.
import type { Out } from './hub.ts';
import { ASK_MS, correctOf, DUEL_END, DUEL_NO, DUEL_POOL, HEARTS, MAX_TURNS, NO_AGAIN_MS, SHOW_MS, TURN_MS } from '../../src/net/duel.ts';

export const TICK_MS = 500;

interface Ask { from: number; to: number; bet: number; g: number; until: number }
interface Duel {
  a: number; b: number; bet: number;
  hp: Record<number, number>;
  g: Record<number, number>;
  turn: number;
  n: number;
  phase: 'q' | 'show';
  until: number;
  q: string;
  o: number[];
  used: string[];
}

const shuffled = (n: number, rnd: () => number) => {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};

export class Duels {
  private asks: Ask[] = [];
  private duels: Duel[] = [];
  private refused = new Map<string, number>();
  private rnd: () => number;

  constructor(rnd: () => number = Math.random) {
    this.rnd = rnd;
  }

  /** Something is waiting on a timer (the Durable Object keeps ticking). */
  get active(): boolean {
    return this.asks.length > 0 || this.duels.length > 0;
  }
  /** In a duel, or asking or being asked. */
  busy(pid: number): boolean {
    return this.duels.some((d) => d.a === pid || d.b === pid) || this.asks.some((x) => x.from === pid || x.to === pid);
  }
  private duelOf(pid: number): Duel | undefined {
    return this.duels.find((d) => d.a === pid || d.b === pid);
  }
  private foe(d: Duel, pid: number): number {
    return d.a === pid ? d.b : d.a;
  }

  /** `canPair`: the target is here, visible to the challenger and not in a battle. */
  challenge(from: number, to: number, bet: number, g: number, now: number, canPair: boolean): Out[] {
    const no = (why: number): Out[] => [{ to: from, msg: { t: 'duelNo', id: to, why } }];
    if (to === from || this.busy(from)) return [];
    if (!canPair) return no(DUEL_NO.gone);
    if ((this.refused.get(`${from}>${to}`) ?? 0) > now) return no(DUEL_NO.soon);
    if (this.busy(to)) return no(DUEL_NO.busy);
    this.asks.push({ from, to, bet, g, until: now + ASK_MS });
    return [{ to, msg: { t: 'duelAsk', id: from, bet } }];
  }

  /** The challenged player said yes or no. */
  reply(pid: number, yes: boolean, g: number, now: number): Out[] {
    const ask = this.asks.find((x) => x.to === pid);
    if (!ask) return [];
    this.asks = this.asks.filter((x) => x !== ask);
    if (!yes) {
      this.refused.set(`${ask.from}>${ask.to}`, now + NO_AGAIN_MS);
      return [{ to: ask.from, msg: { t: 'duelNo', id: pid, why: DUEL_NO.no } }];
    }
    const d: Duel = {
      a: ask.from, b: pid, bet: ask.bet,
      hp: { [ask.from]: HEARTS, [pid]: HEARTS }, g: { [ask.from]: ask.g, [pid]: g },
      turn: this.rnd() < 0.5 ? ask.from : pid, n: 0, phase: 'q', until: 0, q: '', o: [], used: [],
    };
    this.duels.push(d);
    return [
      { to: d.a, msg: { t: 'duelStart', id: d.b, bet: d.bet, hp: HEARTS } },
      { to: d.b, msg: { t: 'duelStart', id: d.a, bet: d.bet, hp: HEARTS } },
      ...this.ask(d, now),
    ];
  }

  /** Put the next question to whoever's turn it is; both players see it. */
  private ask(d: Duel, now: number): Out[] {
    const pool = DUEL_POOL[d.g[d.turn]!]!;
    let left = pool.filter((id) => !d.used.includes(id));
    if (!left.length) (d.used = []), (left = [...pool]);
    d.q = left[Math.floor(this.rnd() * left.length)]!;
    d.used.push(d.q);
    d.o = shuffled(4, this.rnd);
    d.phase = 'q';
    d.until = now + TURN_MS;
    return [d.a, d.b].map((to) => ({ to, msg: { t: 'duelTurn' as const, mine: to === d.turn, q: d.q, o: d.o, ms: TURN_MS } }));
  }

  /** An answer: `i` is the place as shown, -1 when time ran out. */
  pick(pid: number, i: number, now: number): Out[] {
    const d = this.duelOf(pid);
    if (!d || d.turn !== pid || d.phase !== 'q') return [];
    return this.answer(d, i, now);
  }

  private answer(d: Duel, i: number, now: number): Out[] {
    const me = d.turn, them = this.foe(d, me);
    const right = correctOf(d.q)!;
    const ok = i >= 0 && d.o[i] === right;
    if (ok) d.hp[them] = d.hp[them]! - 1;
    d.n++;
    const c = d.o.indexOf(right);
    const out: Out[] = [me, them].map((to) => ({ to, msg: { t: 'duelHit' as const, mine: to === me, pick: i, c, hp: [d.hp[to]!, d.hp[this.foe(d, to)]!] as [number, number] } }));
    if (d.hp[them] === 0) return [...out, ...this.end(d, me, false)];
    if (d.n >= MAX_TURNS) return [...out, ...this.end(d, d.hp[d.a]! === d.hp[d.b]! ? null : d.hp[d.a]! > d.hp[d.b]! ? d.a : d.b, false)];
    d.turn = them;
    d.phase = 'show';
    d.until = now + SHOW_MS;
    return out;
  }

  private end(d: Duel, winner: number | null, left: boolean): Out[] {
    this.duels = this.duels.filter((x) => x !== d);
    return [d.a, d.b].map((to) => ({ to, msg: { t: 'duelEnd' as const, r: winner === null ? DUEL_END.tie : winner === to ? DUEL_END.win : DUEL_END.lose, left } }));
  }

  /** Call off your challenge, or give up: the other player wins. */
  quit(pid: number): Out[] {
    const ask = this.asks.find((x) => x.from === pid);
    if (ask) {
      this.asks = this.asks.filter((x) => x !== ask);
      return [{ to: ask.to, msg: { t: 'duelNo', id: pid, why: DUEL_NO.cancel } }];
    }
    const d = this.duelOf(pid);
    return d ? this.end(d, this.foe(d, pid), true) : [];
  }

  /** A connection closed or changed screen: its challenges are off and its duel is lost. */
  leave(pid: number): Out[] {
    const out: Out[] = [];
    for (const x of this.asks.filter((x) => x.from === pid || x.to === pid)) {
      const other = x.from === pid ? x.to : x.from;
      out.push({ to: other, msg: { t: 'duelNo', id: pid, why: DUEL_NO.gone } });
    }
    this.asks = this.asks.filter((x) => x.from !== pid && x.to !== pid);
    const d = this.duelOf(pid);
    if (d) out.push(...this.end(d, this.foe(d, pid), true).filter((o) => o.to !== pid));
    return out;
  }

  /** Timeouts: unanswered challenges, unanswered questions, and the pause after each answer. */
  tick(now: number): Out[] {
    const out: Out[] = [];
    for (const x of this.asks.filter((x) => x.until <= now)) {
      out.push({ to: x.from, msg: { t: 'duelNo', id: x.to, why: DUEL_NO.gone } }, { to: x.to, msg: { t: 'duelNo', id: x.from, why: DUEL_NO.gone } });
    }
    this.asks = this.asks.filter((x) => x.until > now);
    for (const d of [...this.duels]) {
      if (d.until > now) continue;
      out.push(...(d.phase === 'q' ? this.answer(d, -1, now) : this.ask(d, now)));
    }
    for (const [k, until] of this.refused) if (until <= now) this.refused.delete(k);
    return out;
  }
}
