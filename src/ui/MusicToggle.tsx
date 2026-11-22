// The Music switch (kept on this device, for every save): in Settings and on the title screen.
import { useSyncExternalStore } from 'react';
import { musicOn, onMusicChange, setMusicOn } from '../music.ts';

export const useMusicOn = () => useSyncExternalStore(onMusicChange, musicOn);

export function MusicSwitch() {
  const on = useMusicOn();
  return (
    <label className="flex min-h-12 items-center gap-3 text-xl">
      <input type="checkbox" className="h-7 w-7" checked={on} onChange={(e) => setMusicOn(e.target.checked)} />
      Music
    </label>
  );
}

/** A round 🔊/🔇 button for the title screen. */
export function MusicButton() {
  const on = useMusicOn();
  return (
    <button className="btn btn-quiet pointer-events-auto absolute right-3 top-3 z-20 h-14 w-14 p-0 text-2xl" aria-pressed={on} aria-label={on ? 'Music on (turn off)' : 'Music off (turn on)'} onClick={() => setMusicOn(!on)}>
      {on ? '🔊' : '🔇'}
    </button>
  );
}
