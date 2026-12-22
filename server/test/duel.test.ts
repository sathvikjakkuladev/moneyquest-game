import { describe, expect, it } from 'vitest';
import type { ClientMsg, ServerMsg } from '../../src/net/protocol.ts';
import { parseClient, parseServer } from '../../src/net/protocol.ts';
import { ASK_MS, correctOf, DUEL_END, DUEL_NO, HEARTS, MAX_TURNS, NO_AGAIN_MS, SHOW_MS, TURN_MS } from '../../src/net/duel.ts';
import { Duels } from '../src/duels.ts';
import { Hub } from '../src/hub.ts';
import type { Out } from '../src/hub.ts';

const PLAZA = 'coinfall-docks/0-1', MARKET = 'coinfall-docks/1-0';
const hello = (s: string): Extract<ClientMsg, { t: 'hello' }> => ({ t: 'hello', token: 'm_' + 'a'.repeat(43), s, x: 300, y: 200, f: 0, h: null, p: null, b: false });
const to = (out: Out[], pid: number) => out.filter((o) => o.to === pid).map((o) => o.msg);
const turnOf = (out: Out[], pid: number) => to(out, pid).find((m): m is Extract<ServerMsg, { t: 'duelTurn' }> => m.t === 'duelTurn');

/** A duel between pids 1 and 2 that always gives the first turn to 1 (rnd 0). */
function started() {
  const d = new Duels(() => 0);
  d.challenge(1, 2, 25, 0, 0, true);
  const out = d.reply(2, true, 1, 0);
  return { d, out };
}
/** The shown place of the right (or a wrong) answer for the turn just asked. */
const placeFor = (t: Extract<ServerMsg, { t: 'duelTurn' }>, right: boolean) => {
  const c = t.o.indexOf(correctOf(t.q)!);
  return right ? c : (c + 1) % 4;
};

describe('duels', () => {
  it('a challenge reaches the other player; yes starts the duel for both and asks the first question', () => {
    const d = new Duels(() => 0);
    expect(d.challenge(1, 2, 25, 0, 0, true)).toEqual([{ to: 2, msg: { t: 'duelAsk', id: 1, bet: 25 } }]);
    const out = d.reply(2, true, 1, 0);
    expect(to(out, 1)[0]).toEqual({ t: 'duelStart', id: 2, bet: 25, hp: HEARTS });
    expect(to(out, 2)[0]).toEqual({ t: 'duelStart', id: 1, bet: 25, hp: HEARTS });
    const t1 = turnOf(out, 1)!, t2 = turnOf(out, 2)!;
    expect(t1.mine).toBe(true);
    expect(t2.mine).toBe(false);
    expect(t1.q).toBe(t2.q);
    expect(t1.q).toMatch(/-E-/); // player 1 said K-5 (band 0)
  });

  it('no, busy, gone and asking again too soon', () => {
    const d = new Duels(() => 0);
    expect(d.challenge(1, 2, 0, 0, 0, false)).toEqual([{ to: 1, msg: { t: 'duelNo', id: 2, why: DUEL_NO.gone } }]);
    d.challenge(1, 2, 0, 0, 0, true);
    expect(d.challenge(3, 2, 0, 0, 0, true)).toEqual([{ to: 3, msg: { t: 'duelNo', id: 2, why: DUEL_NO.busy } }]);
    expect(d.reply(2, false, 0, 1)).toEqual([{ to: 1, msg: { t: 'duelNo', id: 2, why: DUEL_NO.no } }]);
    expect(d.challenge(1, 2, 0, 0, 2, true)).toEqual([{ to: 1, msg: { t: 'duelNo', id: 2, why: DUEL_NO.soon } }]);
    expect(d.challenge(1, 2, 0, 0, 2 + NO_AGAIN_MS, true)[0]!.msg.t).toBe('duelAsk');
  });

  it('an unanswered challenge times out for both', () => {
    const d = new Duels();
    d.challenge(1, 2, 10, 0, 0, true);
    expect(d.tick(ASK_MS - 1)).toEqual([]);
    expect(d.tick(ASK_MS)).toEqual([
      { to: 1, msg: { t: 'duelNo', id: 2, why: DUEL_NO.gone } },
      { to: 2, msg: { t: 'duelNo', id: 1, why: DUEL_NO.gone } },
    ]);
    expect(d.active).toBe(false);
  });

  it('right answers take a heart; turns alternate after a pause; three hits win', () => {
    const { d, out } = started();
    let turn = turnOf(out, 1)!;
    let now = 0;
    for (let i = 0; i < HEARTS; i++) {
      // Player 1 answers right.
      const hit = d.pick(1, placeFor(turn, true), now);
      expect(to(hit, 1)[0]).toMatchObject({ t: 'duelHit', mine: true, hp: [HEARTS, HEARTS - 1 - i] });
      expect(to(hit, 2)[0]).toMatchObject({ t: 'duelHit', mine: false, hp: [HEARTS - 1 - i, HEARTS] });
      if (i === HEARTS - 1) {
        expect(to(hit, 1)).toContainEqual({ t: 'duelEnd', r: DUEL_END.win, left: false });
        expect(to(hit, 2)).toContainEqual({ t: 'duelEnd', r: DUEL_END.lose, left: false });
        break;
      }
      expect(d.pick(2, 0, now)).toEqual([]); // not their turn yet (still showing the answer)
      now += SHOW_MS;
      const t2 = turnOf(d.tick(now), 2)!;
      expect(t2.mine).toBe(true);
      expect(t2.q).toMatch(/-M-/); // player 2's own band
      // Player 2 answers wrong: no heart lost.
      expect(to(d.pick(2, placeFor(t2, false), now), 2)[0]).toMatchObject({ t: 'duelHit', mine: true, hp: [HEARTS - 1 - i, HEARTS] });
      now += SHOW_MS;
      turn = turnOf(d.tick(now), 1)!;
    }
    expect(d.active).toBe(false);
  });

  it('no answer in time counts as wrong', () => {
    const { d } = started();
    const out = d.tick(TURN_MS);
    expect(to(out, 1)[0]).toMatchObject({ t: 'duelHit', mine: true, pick: -1, hp: [HEARTS, HEARTS] });
  });

  it('after MAX_TURNS with nobody out, equal hearts is a tie', () => {
    const { d } = started();
    let now = 0, last: Out[] = [];
    for (let n = 0; n < MAX_TURNS; n++) {
      last = d.tick((now += TURN_MS)); // timeout: wrong
      if (n < MAX_TURNS - 1) d.tick((now += SHOW_MS));
    }
    expect(to(last, 1)).toContainEqual({ t: 'duelEnd', r: DUEL_END.tie, left: false });
  });

  it('giving up or leaving loses; the other player is told', () => {
    const a = started();
    expect(a.d.quit(2)).toEqual([
      { to: 1, msg: { t: 'duelEnd', r: DUEL_END.win, left: true } },
      { to: 2, msg: { t: 'duelEnd', r: DUEL_END.lose, left: true } },
    ]);
    const b = started();
    expect(b.d.leave(1)).toEqual([{ to: 2, msg: { t: 'duelEnd', r: DUEL_END.win, left: true } }]);
  });

  it('the class room only pairs players on the same screen, not in a battle', () => {
    const hub = new Hub();
    const a = hub.newPid(), b = hub.newPid(), c = hub.newPid();
    hub.hello(a, { id: 'A', public_name: 'BraveA1', muted: 0 }, hello(PLAZA), 0);
    hub.hello(b, { id: 'B', public_name: 'BraveB1', muted: 0 }, hello(PLAZA), 0);
    hub.hello(c, { id: 'C', public_name: 'BraveC1', muted: 0 }, hello(MARKET), 0);
    expect(hub.handle(a, { t: 'duel', id: c, bet: 0, g: 0 }, 1).out).toEqual([{ to: a, msg: { t: 'duelNo', id: c, why: DUEL_NO.gone } }]);
    expect(hub.handle(a, { t: 'duel', id: b, bet: 0, g: 0 }, 1).out).toEqual([{ to: b, msg: { t: 'duelAsk', id: a, bet: 0 } }]);
    // Leaving the room ends the challenge for the other player.
    expect(hub.leave(a)).toContainEqual({ to: b, msg: { t: 'duelNo', id: a, why: DUEL_NO.gone } });
  });

  it('wire format: bets from the list only, answers 0-3, server messages checked', () => {
    expect(parseClient(JSON.stringify({ t: 'duel', id: 3, bet: 25, g: 1 }))).toEqual({ t: 'duel', id: 3, bet: 25, g: 1 });
    expect(parseClient(JSON.stringify({ t: 'duel', id: 3, bet: 7, g: 1 }))).toBeNull();
    expect(parseClient(JSON.stringify({ t: 'duelPick', i: 4 }))).toBeNull();
    expect(parseClient(JSON.stringify({ t: 'duelReply', yes: true, g: 2 }))).toBeNull();
    const { out } = started();
    const t = turnOf(out, 1)!;
    expect(parseServer(JSON.stringify(t))).toEqual(t);
    expect(parseServer(JSON.stringify({ ...t, q: 'NOPE' }))).toBeNull();
    expect(parseServer(JSON.stringify({ ...t, o: [0, 0, 1, 2] }))).toBeNull();
  });
});
