// Background music (Sathvik's songs, made with Suno): "Adventure Awaits" loops while you explore and
// on the title screen, the fight song loops in every monster and boss battle, and the victory song
// plays once when you win. Songs crossfade, load only when first needed (not in the first download),
// start after the first tap or key press (browsers block sound before that), duck while a question
// is read aloud, pause when the tab is hidden, and follow the Music switch (kept on this device).
import { useSession } from './state/session.ts';

type Track = 'world' | 'battle' | 'victory';
const FILES: Record<Track, { file: string; loop: boolean; volume: number }> = {
  world: { file: 'music/adventure-awaits.m4a', loop: true, volume: 0.45 },
  battle: { file: 'music/fight.m4a', loop: true, volume: 0.5 },
  victory: { file: 'music/victory.m4a', loop: false, volume: 0.6 },
};
const FADE_MS = 700;
const KEY = 'mq-music';

const players = new Map<Track, HTMLAudioElement>();
let current: Track | null = null;
let unlocked = false;
let duck = 1;
const listeners = new Set<() => void>();

export function musicOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}
export function setMusicOn(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* private mode: this visit only */
  }
  listeners.forEach((f) => f());
  sync();
}
/** For React: re-render when the switch changes. */
export const onMusicChange = (f: () => void) => (listeners.add(f), () => void listeners.delete(f));

function player(t: Track): HTMLAudioElement {
  let a = players.get(t);
  if (!a) {
    a = new Audio(`${import.meta.env.BASE_URL}${FILES[t].file}`);
    a.loop = FILES[t].loop;
    a.preload = 'auto';
    a.volume = 0;
    players.set(t, a);
  }
  return a;
}

/** Fade an element's volume to `to` (iPad ignores volume, so there it just plays or pauses). */
function fade(a: HTMLAudioElement, to: number, then?: () => void): void {
  const from = a.volume, start = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - start) / FADE_MS);
    a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k < 1) requestAnimationFrame(step);
    else then?.();
  };
  requestAnimationFrame(step);
}

function want(): Track | null {
  if (!musicOn() || document.hidden) return null;
  const s = useSession.getState();
  if (s.scene?.kind === 'battle' && s.battle) return s.battle.phase === 'won' ? 'victory' : s.battle.phase === 'lost' ? null : 'battle';
  return 'world';
}

function sync(): void {
  if (!unlocked) return;
  const next = want();
  if (next === current) return;
  if (current) {
    const old = player(current);
    fade(old, 0, () => old.pause());
  }
  current = next;
  if (!next) return;
  const a = player(next);
  if (next === 'victory' || a.ended) a.currentTime = 0;
  a.volume = 0;
  void a.play().then(() => fade(a, FILES[next].volume * duck)).catch(() => {});
}

export function startMusic(): void {
  // For the e2e test: which song is playing (headless browsers play sound silently).
  if (new URLSearchParams(location.search).has('e2e')) (window as unknown as { __mqMusic: () => Track | null }).__mqMusic = () => current;
  const unlock = () => {
    if (unlocked) return;
    unlocked = true;
    sync();
  };
  for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) window.addEventListener(ev, unlock, { once: false, passive: true });
  useSession.subscribe(sync);
  document.addEventListener('visibilitychange', sync);
  // While a question or explanation is read aloud, the music drops to a quarter.
  setInterval(() => {
    const d = typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking ? 0.25 : 1;
    if (d === duck) return;
    duck = d;
    if (current) fade(player(current), FILES[current].volume * duck);
  }, 300);
}
