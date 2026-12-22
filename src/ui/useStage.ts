import { useEffect, useState } from 'react';

export const W = 640;
export const H = 360;

export interface Stage {
  left: number; top: number; width: number; height: number; zoom: number; portrait: boolean;
  /** Phones on their side: the menus are drawn smaller (CSS zoom) so they fit a short screen. */
  ui: number;
  /** A phone held upright: too narrow to play well, so the game asks to turn it sideways. */
  rotate: boolean;
}

/**
 * Where the 640×360 canvas sits: as big as the browser window allows (16:9 kept, centred, thin bars
 * only on the longer side). The canvas itself is drawn at twice that size and scaled smoothly.
 * In portrait (iPad upright) the canvas goes to the top so menus can sit below it.
 */
export function measure(winW: number, winH: number): Stage {
  const portrait = winW / winH < 1.2;
  const room = portrait ? Math.min(winH * 0.55, (winW * H) / W) : winH; // leave space below in portrait
  const fit = Math.min(winW / W, room / H);
  const zoom = fit;
  const width = Math.round(W * zoom), height = Math.round(H * zoom);
  const ui = portrait ? 1 : Math.max(0.62, Math.min(1, height / 560));
  return { left: Math.round((winW - width) / 2), top: portrait ? 0 : Math.round((winH - height) / 2), width, height, zoom, portrait, ui, rotate: portrait && winW < 600 };
}

export function useStage(): Stage {
  const [s, setS] = useState(() => measure(window.innerWidth, window.innerHeight));
  useEffect(() => {
    const on = () => setS(measure(window.innerWidth, window.innerHeight));
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on); // some phones report the new size a moment later
    return () => (window.removeEventListener('resize', on), window.removeEventListener('orientationchange', on));
  }, []);
  return s;
}
