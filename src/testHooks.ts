// Hooks for the Playwright smoke test, installed only with `?e2e` in the URL.
import type * as Phaser from 'phaser';
import type { RoomScene } from './game/scenes/RoomScene.ts';
import { useSave } from './state/save.ts';
import { useSession } from './state/session.ts';
import { bridge, useNet } from './net/bridge.ts';
import { BANK } from './data/bank.ts';

export function installTestHooks(game: Phaser.Game): void {
  if (!new URLSearchParams(location.search).has('e2e')) return;
  const room = () => (game.scene.isActive('room') ? (game.scene.getScene('room') as RoomScene) : null);
  (window as unknown as Record<string, unknown>).__mq = {
    session: () => useSession.getState(),
    save: () => useSave.getState(),
    correct: () => useSession.getState().battle?.q.correct ?? -1,
    where: () => room()?.where() ?? { screen: useSession.getState().scene?.kind ?? null, at: null },
    teleport: (x: number, y: number) => room()?.teleport(x, y),
    /** Multiplayer: connection status and the classmates on this screen (where they're drawn). */
    net: () => ({ on: bridge.on, status: useNet.getState().status, muted: useNet.getState().muted, says: useNet.getState().says, people: useNet.getState().people, remotes: [...bridge.remotes.values()].map((r) => ({ id: r.id, name: r.name, x: r.x, y: r.y, busy: r.b, look: r.a ?? null, petLook: r.pl ?? null })), labels: [...bridge.labels.entries()] }),
    /** Duels: the duel as this game sees it, and where the right answer to the current question is shown. */
    duel: () => useNet.getState().duel,
    duelRight: () => {
      const t = useNet.getState().duel?.turn;
      const q = t && BANK.find((x) => x.id === t.q);
      return q ? t.o.indexOf(q.correct) : -1;
    },
    /** Draw order: every sprite (props, people, monsters), with its texture, depth and box. */
    layers: () =>
      (room()?.children.list ?? []).flatMap((o) => {
        const g = o as Phaser.GameObjects.Image;
        if (!g.texture) return [];
        const b = g.getBounds();
        return [{ key: g.texture.key, depth: g.depth, x: b.x, y: b.y, w: b.width, h: b.height }];
      }),
  };
}
