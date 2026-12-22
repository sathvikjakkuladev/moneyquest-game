// Where the game and the (optional, lazily loaded) multiplayer code meet. This file has no network
// code: with multiplayer off, `bridge.on` stays false, `report` does nothing and nobody is drawn.
import { create } from 'zustand';
import type { Sample } from './interp.ts';
import type { Face } from './protocol.ts';
import type { SayKind } from './says.ts';

export interface Remote { id: number; name: string; world: boolean; s: string; x: number; y: number; f: Face; h: string | null; p: string | null; b: boolean; /** The look, as list indexes (core/look.ts); absent from an older server. */ a?: number[]; /** The pet's look: an index into the district list, or -1 for its home look. */ pl?: number; samples: Sample[] }
export interface Report { s: string; x: number; y: number; f: Face; moving: boolean }

export const bridge = {
  /** Multiplayer is active for this save (connected or trying to connect). */
  on: false,
  /** Other players on the same screen, by id. Written by the network code, drawn by RoomScene. */
  remotes: new Map<number, Remote>(),
  /** Where each remote player's head is drawn (canvas px). Written by RoomScene, read by the labels. */
  labels: new Map<number, { x: number; y: number }>(),
  /** Where the player's own head is drawn (canvas px), for their own speech bubble. Written by RoomScene. */
  me: null as { x: number; y: number } | null,
  /** RoomScene calls this every frame with the player's screen and position. */
  report: (_r: Report): void => {},
  /** Send an emote or phrase (set by the network code). */
  say: (_k: SayKind, _i: number): void => {},
  /** Report a player to the teacher (set by the network code). */
  flag: (_id: number): void => {},
  /** Duels (set by the network code): challenge a player, answer a challenge, answer a question, give up. */
  duel: (_id: number, _bet: number): void => {},
  duelReply: (_yes: boolean): void => {},
  duelPick: (_i: number): void => {},
  duelQuit: (): void => {},
  /** Add (or take away) coins in the open save: the duel's bets (set by the network code). */
  coins: (_delta: number): void => {},
  /** In a monster battle: challenges are turned down by themselves (set by the network code). */
  inBattle: (): boolean => false,
};

/** The duel ended without word from the server (connection lost): call it a tie, so the bet comes back. */
export function duelLost(): void {
  const d = useNet.getState().duel;
  if (!d || d.phase !== 'on') return;
  bridge.coins(d.bet);
  useNet.setState({ duel: { ...d, phase: 'over', r: 2, left: false, lost: true } });
}

/** A duel challenge sent to this player. */
export interface DuelAsk { id: number; name: string; bet: number; at: number }
/** This player's duel, from sending the challenge to the result. */
export interface DuelView {
  foe: number;
  name: string;
  bet: number;
  /** waiting: challenge sent; on: playing; no: it didn't start (`why`, a DUEL_NO value); over: finished (`r`, a DUEL_END value). */
  phase: 'waiting' | 'on' | 'no' | 'over';
  why?: number;
  r?: number;
  left?: boolean;
  /** The connection was lost mid-duel: bets returned. */
  lost?: boolean;
  hp: [number, number];
  /** The current question: whose turn, the question id, the order of its options, when it was asked. */
  turn?: { mine: boolean; q: string; o: number[]; ms: number; at: number };
  /** The answer to the current question, once given: place picked (-1 = time ran out) and the right place. */
  hit?: { mine: boolean; pick: number; c: number };
  /** Last time the server said anything about this duel (for the lost-connection check). */
  seen: number;
}

/** id 0 is the player themself (the server's ids start at 1). */
export const ME = 0;
export interface Said { k: SayKind; i: number; at: number }
export interface Goal { n: number; of: number }

export type NetStatus = 'off' | 'connecting' | 'online' | 'offline';

export interface NetState {
  status: NetStatus;
  /** Who's on this screen (re-renders only when that list changes). World players have negative ids. */
  people: { id: number; name: string; busy: boolean; world: boolean }[];
  /** The latest thing each player said (ME for yourself); bubbles show it for BUBBLE_MS. */
  says: Record<number, Said>;
  /** The teacher turned this player's emotes and phrases off. */
  muted: boolean;
  /** Public names this player muted on this device (until the game is closed). */
  hidden: string[];
  /** What's open: the emote and phrase picker, or the menu for one player. The player can't move meanwhile. */
  open: 'say' | number | null;
  /** Players whose report reached the teacher. */
  reported: number[];
  /** The server said this save is no longer in the class (the teacher removed it, or deleted the class). */
  removed: boolean;
  /** This week's class goal: correct answers so far, of the teacher's target. */
  goal: Goal | null;
  /** The class just reached its goal (cleared once the celebration has shown). */
  goalHit: boolean;
  /** World mode is on for this student (their class's switch, unless the admin blocked them). */
  world: boolean;
  /** The world-screen connection, while world mode is on. 'full': every shard of this screen is busy. */
  worldStatus: 'off' | 'connecting' | 'online' | 'full';
  /** A duel challenge waiting for this player's answer. */
  ask: DuelAsk | null;
  /** This player's duel (or challenge), until they close the result. */
  duel: DuelView | null;
}

export const useNet = create<NetState>(() => ({ status: 'off', people: [], says: {}, muted: false, hidden: [], open: null, reported: [], removed: false, goal: null, goalHit: false, world: false, worldStatus: 'off', ask: null, duel: null }));

/** A new goal figure, from the server. Crossing the target sets off the celebration. */
export function publishGoal(goal: Goal): void {
  useNet.setState((n) => ({ goal, goalHit: n.goalHit || (!!n.goal && n.goal.n < n.goal.of && goal.n >= goal.of) }));
}

export function publishPeople(): void {
  useNet.setState({ people: [...bridge.remotes.values()].map((r) => ({ id: r.id, name: r.name, busy: r.b, world: r.world })) });
}
