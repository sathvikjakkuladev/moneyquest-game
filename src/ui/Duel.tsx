// Duels (src/net/duel.ts): the bet picker in a player's menu, the "you've been challenged" box, and
// the duel itself. Turn-based: on your turn you answer; on theirs you watch their question. Coins move
// when the duel starts (your bet goes in) and ends (the winner gets both bets; a tie returns them).
// Only built when VITE_MP_URL is set.
import { useEffect, useState } from 'react';
import { bridge, duelLost, useNet } from '../net/bridge.ts';
import type { DuelView } from '../net/bridge.ts';
import { ASK_MS, BETS, DUEL_END, DUEL_NO, HEARTS, SHOW_MS } from '../net/duel.ts';
import { BANK } from '../data/bank.ts';
import { useSave } from '../state/save.ts';
import { canSpeak, speak } from './speech.ts';

const BY_ID = new Map(BANK.map((q) => [q.id, q]));
const L = ['A', 'B', 'C', 'D'];
/** No word from the server for this long mid-duel: the connection is gone (bets come back). */
const LOST_MS = 45_000;

const useCoins = () => useSave((s) => (s.active === null ? 0 : (s.slots[s.active]?.progress.coins ?? 0)));
const betText = (bet: number) => (bet ? `${bet} coins each` : 'just for fun (no coins)');

/** Re-render every `ms` while `on`. */
function useTick(on: boolean, ms = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [on, ms]);
  return now;
}

/** In a player's menu: pick a bet and send the challenge. */
export function DuelPicker({ id, name, busy }: { id: number; name: string; busy: boolean }) {
  const coins = useCoins();
  const mine = useNet((s) => s.duel);
  if (busy) return <p className="text-lg">⚔️ {name} is in a battle right now.</p>;
  if (mine && (mine.phase === 'waiting' || mine.phase === 'on')) return null;
  return (
    <section className="flex flex-col gap-2" aria-label={`Duel ${name}`}>
      <h3 className="text-xl font-bold">⚔️ Challenge {name} to a duel</h3>
      <p className="text-lg">Take turns answering. A right answer takes one of their {HEARTS} hearts. Pick a bet: the winner gets both bets.</p>
      <div className="flex flex-wrap gap-2">
        {BETS.map((b) => (
          <button key={b} className={`btn ${b ? '' : 'btn-quiet'}`} disabled={coins < b} onClick={() => bridge.duel(id, b)} aria-label={b ? `Bet ${b} coins` : 'Duel just for fun'}>
            {b ? `🪙 ${b}` : 'For fun'}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Someone challenged you. */
export function DuelAskBox() {
  const ask = useNet((s) => s.ask);
  const coins = useCoins();
  const now = useTick(!!ask, 500);
  if (!ask) return null;
  const left = Math.max(0, Math.ceil((ask.at + ASK_MS - now) / 1000));
  const short = coins < ask.bet;
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-3" role="dialog" aria-modal="true" aria-labelledby="duel-ask">
      <div className="panel flex max-h-full w-[min(28rem,100%)] flex-col gap-3 overflow-auto p-4">
        <h2 id="duel-ask" className="text-2xl font-bold">⚔️ {ask.name} challenges you to a duel!</h2>
        <p className="text-lg">Bet: <b>{betText(ask.bet)}</b>. {ask.bet ? `The winner gets ${ask.bet * 2} coins.` : ''}</p>
        {short && <p className="text-lg t-bad">You need {ask.bet} coins to accept. You have {coins}.</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={short} onClick={() => bridge.duelReply(true)}>Accept</button>
          <button className="btn btn-quiet" onClick={() => bridge.duelReply(false)}>No thanks ({left})</button>
        </div>
      </div>
    </div>
  );
}

const NO_TEXT: Record<number, (n: string) => string> = {
  [DUEL_NO.no]: (n) => `${n} said no thanks.`,
  [DUEL_NO.busy]: (n) => `${n} is busy right now.`,
  [DUEL_NO.gone]: (n) => `${n} didn’t answer in time.`,
  [DUEL_NO.cancel]: () => 'The challenge was called off.',
  [DUEL_NO.soon]: (n) => `${n} just said no. Wait a little before asking again.`,
};

function Hearts({ n, label }: { n: number; label: string }) {
  return (
    <span className="text-2xl" role="img" aria-label={`${label}: ${n} of ${HEARTS} hearts`}>
      {Array.from({ length: HEARTS }, (_, i) => (i < n ? '❤️' : '🖤')).join('')}
    </span>
  );
}

/** Your duel: waiting for an answer, playing, or the result. */
export function DuelScreen() {
  const d = useNet((s) => s.duel);
  const now = useTick(!!d && (d.phase === 'on' || d.phase === 'waiting'));
  const close = () => useNet.setState({ duel: null });

  // Lost connection mid-duel: give the bet back. No answer to a challenge at all (an older server): stop waiting.
  useEffect(() => {
    if (d?.phase === 'on' && now - d.seen > LOST_MS) duelLost();
    if (d?.phase === 'waiting' && now - d.seen > ASK_MS + 5000) useNet.setState({ duel: { ...d, phase: 'no', why: DUEL_NO.gone } });
  }, [d, now]);

  if (!d) return null;
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-2" role="dialog" aria-modal="true" aria-labelledby="duel-title">
      <div className="panel flex max-h-full w-[min(44rem,100%)] flex-col gap-2 overflow-auto p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="duel-title" className="text-2xl font-bold">⚔️ Duel with {d.name}</h2>
          {d.bet > 0 && <span className="text-lg t-good">🪙 Winner gets {d.bet * 2}</span>}
        </div>
        {d.phase === 'waiting' && (
          <>
            <p className="text-lg" role="status">Waiting for {d.name} to answer your challenge ({betText(d.bet)})…</p>
            <button className="btn btn-quiet self-start" onClick={() => (bridge.duelQuit(), close())}>Call it off</button>
          </>
        )}
        {d.phase === 'no' && (
          <>
            <p className="text-lg" role="status">{(NO_TEXT[d.why ?? DUEL_NO.gone] ?? NO_TEXT[DUEL_NO.gone]!)(d.name)}</p>
            <button className="btn self-start" onClick={close}>OK</button>
          </>
        )}
        {(d.phase === 'on' || d.phase === 'over') && <Board d={d} now={now} />}
        {d.phase === 'over' && (
          <>
            <p className="text-2xl font-bold" role="status">{result(d)}</p>
            <button className="btn self-start" onClick={close} autoFocus>Back to exploring</button>
          </>
        )}
      </div>
    </div>
  );
}

function result(d: DuelView): string {
  if (d.lost) return d.bet ? `The connection was lost, so the duel is off. Your ${d.bet} coins are back.` : 'The connection was lost, so the duel is off.';
  if (d.r === DUEL_END.win) return `🏆 You won${d.left ? ` (${d.name} left)` : ''}!${d.bet ? ` +${d.bet * 2} coins` : ''}`;
  if (d.r === DUEL_END.tie) return `🤝 It’s a tie!${d.bet ? ` Your ${d.bet} coins are back.` : ''}`;
  return `${d.name} won this time.${d.bet ? ` You lost your ${d.bet} coins.` : ''} Keep practicing!`;
}

function Board({ d, now }: { d: DuelView; now: number }) {
  const t = d.turn;
  const q = t ? BY_ID.get(t.q) : undefined;
  const asking = d.phase === 'on' && !!t && !d.hit;
  const myTurn = asking && t!.mine;
  const left = t ? Math.max(0, t.at + t.ms - now) : 0;

  // 1–4 or A–D to answer on your turn.
  useEffect(() => {
    if (!myTurn) return;
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const pos = ['1', '2', '3', '4'].indexOf(k) >= 0 ? ['1', '2', '3', '4'].indexOf(k) : ['a', 'b', 'c', 'd'].indexOf(k);
      if (pos >= 0) (e.preventDefault(), bridge.duelPick(pos));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [myTurn]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-lg font-semibold">You <Hearts n={d.hp[0]} label="You" /></span>
        <span className="flex items-center gap-2 text-lg font-semibold"><Hearts n={d.hp[1]} label={d.name} /> {d.name}</span>
      </div>
      {!t && <p className="text-lg" role="status">The duel is starting…</p>}
      {t && q && (
        <>
          <p className="text-lg font-bold" aria-live="polite">{t.mine ? 'Your turn!' : `${d.name}’s turn. Watch their question:`}</p>
          {asking && (
            <span className="block h-3 overflow-hidden track" role="progressbar" aria-label="Time left" aria-valuenow={Math.ceil(left / 1000)} aria-valuemin={0} aria-valuemax={Math.round(t.ms / 1000)}>
              <span className="block h-full bg-[#7DF3FF]" style={{ width: `${(left / t.ms) * 100}%` }} />
            </span>
          )}
          <div className="flex items-start gap-2">
            <p className="flex-1 text-xl font-semibold leading-snug">{q.question}</p>
            {canSpeak() && <button className="btn btn-quiet shrink-0" onClick={() => speak(`${q.question} ${t.o.map((oi, i) => `${L[i]}: ${q.options[oi]}`).join('. ')}`)} aria-label="Read the question aloud">🔊</button>}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {t.o.map((oi, pos) => {
              const h = d.hit;
              const mark = h ? (pos === h.c ? '✓' : pos === h.pick ? '✗' : '') : '';
              return (
                <button key={oi} className={`opt ${mark === '✓' ? 'opt-right' : mark === '✗' ? 'opt-wrong' : ''}`} disabled={!myTurn} onClick={() => bridge.duelPick(pos)} aria-label={`${L[pos]}: ${q.options[oi]}${mark === '✓' ? ', correct' : mark === '✗' ? ', wrong' : ''}`}>
                  <span className="opt-letter">{L[pos]}</span>
                  <span className="flex-1 text-left">{q.options[oi]}</span>
                  {mark && <span className="text-2xl font-bold" aria-hidden>{mark}</span>}
                </button>
              );
            })}
          </div>
          {d.hit && <HitLine d={d} />}
        </>
      )}
      {d.phase === 'on' && (
        <button className="btn btn-quiet self-start" onClick={() => bridge.duelQuit()}>
          Give up{d.bet ? ` (lose ${d.bet} coins)` : ''}
        </button>
      )}
    </>
  );
}

function HitLine({ d }: { d: DuelView }) {
  const h = d.hit!;
  const right = h.pick === h.c;
  const who = h.mine ? 'You' : d.name;
  const q = d.turn ? BY_ID.get(d.turn.q) : undefined;
  return (
    <div aria-live="assertive">
      <p className={`text-xl font-bold ${right ? 't-good' : 't-bad'}`}>
        {right ? `✓ ${who} got it right!${h.mine ? ` ${d.name} loses a heart.` : ' You lose a heart.'}` : h.pick === -1 ? `⏱ ${who} ran out of time.` : `✗ ${who} got it wrong.`}
      </p>
      {q && d.phase === 'on' && <p className="text-lg">{q.explanation}</p>}
      <span className="sr-only">Next question in {Math.round(SHOW_MS / 1000)} seconds.</span>
    </div>
  );
}
