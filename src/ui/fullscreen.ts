// Full screen, and on phones lock the screen sideways while it lasts (Android Chrome supports the
// lock; other browsers just ignore it).
export async function goFullscreen(): Promise<void> {
  try {
    await document.documentElement.requestFullscreen();
    const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    if (matchMedia('(pointer: coarse)').matches) await o.lock?.('landscape').catch(() => {});
  } catch {
    /* not allowed here */
  }
}
