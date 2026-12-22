// Duels between two players on the same screen (PLAN.md, "Duels"), shared by the game and the server.
// Turn-based like a monster battle: players take turns answering a question from their own grade
// band; a right answer takes one heart from the other player. Both put the same bet in at the start;
// the winner gets both bets back, a tie returns each bet. Coins live in each game's save, so the server
// only says who won; it checks the answers itself so a changed game can't claim a right answer.
import { BANK } from '../data/bank.ts';
import { HELD_OUT } from '../data/moneyCheckForms.ts';
import type { Band } from '../core/types.ts';
import { BANDS } from '../core/types.ts';

export const HEARTS = 3;
/** Bets a challenger can pick (coins). 0 = just for fun. */
export const BETS = [0, 10, 25, 50, 100] as const;
/** Time to answer a question; no answer counts as wrong. */
export const TURN_MS = 20_000;
/** Time to accept or turn down a challenge. */
export const ASK_MS = 20_000;
/** Pause after each answer so both players see what happened. */
export const SHOW_MS = 4_000;
/** After this many questions in total, the player with more hearts wins (equal: a tie). */
export const MAX_TURNS = 20;
/** After a "no", the same challenger can't ask the same player again for this long. */
export const NO_AGAIN_MS = 30_000;

/** Why a challenge didn't start: they said no, they're busy (battle or duel), gone or timed out, or it was called off. */
export const DUEL_NO = { no: 0, busy: 1, gone: 2, cancel: 3, soon: 4 } as const;
/** How a duel ended for you. */
export const DUEL_END = { lose: 0, win: 1, tie: 2 } as const;

export const bandIndex = (b: Band) => BANDS.indexOf(b);

/** Questions duels can use in each band: battle questions (Money Check questions held out). */
export const DUEL_POOL: readonly (readonly string[])[] = BANDS.map((b) => BANK.filter((q) => q.band === b && !HELD_OUT.has(q.id)).map((q) => q.id));
const CORRECT = new Map(BANK.map((q) => [q.id, q.correct]));
export const correctOf = (id: string) => CORRECT.get(id);
export const validQuestionId = (v: unknown): v is string => typeof v === 'string' && CORRECT.has(v);
export const validOrder = (v: unknown): v is number[] => Array.isArray(v) && v.length === 4 && [...v].sort().join() === '0,1,2,3';
