import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { RotatePrompt } from './ui/RotatePrompt.tsx';
import * as Phaser from 'phaser';
import { connectDirector } from './game/director.ts';
import { BattleScene } from './game/scenes/BattleScene.ts';
import { BootScene } from './game/scenes/BootScene.ts';
import { RoomScene } from './game/scenes/RoomScene.ts';
import { WorldScene } from './game/scenes/WorldScene.ts';
import { useSession } from './state/session.ts';
import { installTestHooks } from './testHooks.ts';
import { BattleUI } from './ui/BattleUI.tsx';
import { Dialogue } from './ui/Dialogue.tsx';
import { Floats } from './ui/Floats.tsx';
import { DPad, Hud, Prompt } from './ui/Hud.tsx';
import { Onboarding } from './ui/Onboarding.tsx';
import { Panels } from './ui/Panels.tsx';
import { codeFromHash } from './rewards/redeem.ts';
import { Title } from './ui/Title.tsx';
import { H, useStage, W } from './ui/useStage.ts';
import { RENDER } from './game/stage.ts';
import { WorldButtons } from './ui/WorldButtons.tsx';
import { devMode } from './core/unlocks.ts';
import { DevPanel } from './dev/DevPanel.tsx';
import { MapEditor } from './dev/MapEditor.tsx';
import { BOSS_DEMO, BossDemo } from './dev/BossDemo.tsx';

// Multiplayer is only built when VITE_MP_URL is set (a build-time constant): without it these are
// null, the code is dropped from the bundle, and the game makes no requests.
const OnlineLayer = import.meta.env.VITE_MP_URL ? lazy(() => import('./ui/OnlineLayer.tsx')) : null;
if (import.meta.env.VITE_MP_URL) void import('./net/session.ts').then((m) => m.startMultiplayer());

// import.meta.env.DEV is false in the production build, so the dev tools are dropped from it entirely.
const DEV = import.meta.env.DEV && devMode();

/** Phaser draws the 640×360 stage on a canvas RENDER× that size (smooth art); React draws all text and buttons on top in real CSS pixels. */
export function App() {
  const host = useRef<HTMLDivElement>(null);
  const stage = useStage();
  const screen = useSession((s) => s.screen);
  const kind = useSession((s) => s.scene?.kind);
  const [newSlot, setNewSlot] = useState<number | null>(null);

  useEffect(() => {
    if (screen === 'play') setNewSlot(null);
  }, [screen]);

  // A #/redeem/<code> link: remember the code, and open the redeem panel once a save is being played.
  useEffect(() => {
    const read = () => {
      const c = codeFromHash(location.hash);
      if (!c) return;
      useSession.getState().setRedeemCode(c);
      history.replaceState(null, '', location.pathname + location.search);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const redeemCode = useSession((s) => s.redeemCode);
  useEffect(() => {
    if (redeemCode && screen === 'play' && kind === 'room') useSession.getState().setPanel('redeem');
  }, [redeemCode, screen, kind]);

  useEffect(() => {
    if (!host.current) return;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: host.current,
      width: W * RENDER,
      height: H * RENDER,
      pixelArt: false,
      antialias: true,
      roundPixels: false,
      backgroundColor: '#1b1410',
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [BootScene, RoomScene, WorldScene, BattleScene],
    });
    const off = connectDirector(game);
    installTestHooks(game);
    return () => {
      off();
      game.destroy(true);
    };
  }, []);

  return (
    <div className="mq-game relative h-full w-full overflow-hidden">
      <div ref={host} className="absolute" style={{ left: stage.left, top: stage.top, width: stage.width, height: stage.height }} />
      <div className="pointer-events-none absolute" style={{ left: stage.left, top: stage.top, width: stage.width, bottom: 0 }}>
        {/* Upright (iPad, or a phone played upright) the menus use the whole screen, the game on top. */}
        <div className="absolute inset-x-0 top-0" style={{ height: stage.portrait ? '100%' : stage.height }}>
          {screen === 'boot' && <p className="title-text absolute inset-x-0 top-[58%] text-center text-3xl">Loading…</p>}
          {/* Classmates' name tags and bubbles sit under the HUD, Settings, dialogue and panels. */}
          {OnlineLayer && screen === 'play' && kind === 'room' && (
            <Suspense fallback={null}>
              <OnlineLayer stage={stage} />
            </Suspense>
          )}
          {DEV && screen === 'play' && kind === 'room' && <MapEditor stage={stage} />}
          {/* Menus: on a phone on its side they're drawn smaller (CSS zoom) so they fit. */}
          <div className="absolute left-0 top-0" style={stage.ui < 1 ? { width: stage.width / stage.ui, height: stage.height / stage.ui, transform: `scale(${stage.ui})`, transformOrigin: '0 0' } : { width: '100%', height: '100%' }}>
          {BOSS_DEMO && (screen === 'title' || (screen === 'play' && kind === 'room')) && <BossDemo />}
          {!BOSS_DEMO && screen === 'title' && newSlot === null && (
            <div className="pointer-events-auto h-full">
              <Title onNew={(i) => (useSession.getState().setScreen('onboarding'), setNewSlot(i))} />
            </div>
          )}
          {screen === 'onboarding' && newSlot !== null && (
            <div className="pointer-events-auto h-full">
              <Onboarding slotIndex={newSlot} onCancel={() => (useSession.getState().setScreen('title'), setNewSlot(null))} />
            </div>
          )}
          {screen === 'play' && kind === 'room' && (
            <>
              <Hud />
              <Prompt />
              {DEV && <DevPanel />}
            </>
          )}
          {screen === 'play' && kind === 'world' && <WorldButtons />}
          <Dialogue />
          {screen === 'play' && <Panels />}
          {screen === 'play' && kind === 'battle' && !stage.portrait && <BattleUI stage={stage} />}
          </div>
          {/* The arrows stay full size on phones: they're for thumbs. */}
          {screen === 'play' && kind === 'room' && <DPad />}
        </div>
        <Floats stage={stage} />
        {screen === 'play' && kind === 'battle' && stage.portrait && <BattleUI stage={stage} />}
      </div>
      {stage.rotate && <RotatePrompt />}
    </div>
  );
}
