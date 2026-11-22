// Music: the adventure song after the first tap, the fight song in battle, the victory song on a win,
// and the Music switch turns it off. (Headless Chrome plays audio silently; this checks which song.)
import { expect, test } from '@playwright/test';
import { saveWith } from './mp.ts';

type W = { __mq: { session: () => { fight: (id: string, back: object) => void; battle: { phase: string } | null } } };
const playing = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (window as unknown as { __mqMusic?: () => string | null }).__mqMusic?.() ?? null);

test('the adventure song plays on the map and the fight song in battle; the Music switch turns it off', async ({ page }) => {
  await page.addInitScript((s) => localStorage.getItem('moneyquest-save') || localStorage.setItem('moneyquest-save', s), saveWith('Listener', null));
  await page.goto('./?e2e');
  await page.getByRole('button', { name: 'Play', exact: true }).click(); // the first tap starts the music
  await expect.poll(() => playing(page)).toBe('world');
  const d = page.getByRole('dialog', { name: /says/ });
  await d.waitFor({ timeout: 4000 }).catch(() => {});
  while (await d.isVisible()) await d.getByRole('button', { name: /Next|OK/ }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('checkbox', { name: 'Music' }).uncheck();
  await expect.poll(() => playing(page)).toBe(null);
  expect(await page.evaluate(() => localStorage.getItem('mq-music'))).toBe('off');
  await page.getByRole('checkbox', { name: 'Music' }).check();
  await expect.poll(() => playing(page)).toBe('world');
  await page.keyboard.press('Escape');
  await page.evaluate(() => (window as unknown as W).__mq.session().fight('mon_budget_breaker', { kind: 'room', zone: 'coinfall-docks', screen: '1-1', at: [320, 250] }));
  await expect.poll(() => playing(page)).toBe('battle');
});
