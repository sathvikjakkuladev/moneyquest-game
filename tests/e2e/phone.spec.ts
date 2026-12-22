// Phones: held upright the game asks to be turned sideways; on its side the menus fit the short screen,
// the arrows move the player, and the action button (bottom right, no "Space") talks to people.
import { devices, expect, test } from '@playwright/test';
import { saveWith } from './mp.ts';

type W = { __mq: { session: () => { go: (r: object) => void; dialogue: unknown }; where: () => { at: [number, number] | null } } };
const phone = { isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: devices['iPhone 13'].userAgent };

test.describe('phone upright', () => {
  test.use({ ...phone, viewport: { width: 390, height: 844 } });
  test('asks to turn the phone sideways, and can be dismissed', async ({ page }) => {
    await page.goto('./?e2e');
    await expect(page.getByRole('dialog', { name: 'Turn your phone sideways' })).toBeVisible();
    await page.getByRole('button', { name: 'Play upright anyway' }).click();
    await expect(page.getByRole('dialog', { name: 'Turn your phone sideways' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /New game/ }).first()).toBeVisible();
  });
});

test.describe('phone sideways', () => {
  test.use({ ...phone, viewport: { width: 844, height: 390 } });
  test('the title fits, the arrows move, and the action button talks', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((s) => localStorage.getItem('moneyquest-save') || localStorage.setItem('moneyquest-save', s), saveWith('Thumbs', null));
    await page.goto('./?e2e');
    await expect(page.getByRole('dialog', { name: 'Turn your phone sideways' })).toHaveCount(0);
    const play = page.getByRole('button', { name: 'Play', exact: true });
    await expect(play).toBeInViewport();
    await play.tap();
    const d = page.getByRole('dialog', { name: /says/ });
    await d.waitFor({ timeout: 4000 }).catch(() => {});
    while (await d.isVisible()) await d.getByRole('button', { name: /Next|OK/ }).tap();
    await page.evaluate(() => (window as unknown as W).__mq.session().go({ kind: 'room', zone: 'ledgerhold', screen: '1-1', at: [320, 300] }));
    await page.waitForTimeout(1500);
    const before = await page.evaluate(() => (window as unknown as W).__mq.where().at);
    const right = page.locator('button', { hasText: '▶' });
    const box = (await right.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(48); // full-size arrows for thumbs
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(600);
    await page.mouse.up();
    const after = await page.evaluate(() => (window as unknown as W).__mq.where().at);
    expect(after![0]).toBeGreaterThan(before![0] + 20);
    // Walk to the Headmaster and tap the action button.
    await page.evaluate(() => (window as unknown as W).__mq.session().go({ kind: 'room', zone: 'ledgerhold', screen: '1-1', at: [392, 262] }));
    const talk = page.getByRole('button', { name: /Talk to Headmaster/ });
    await expect(talk).toBeVisible({ timeout: 10_000 });
    await expect(talk).not.toContainText('Space');
    await talk.tap();
    await expect(d).toBeVisible();
    expect(errors).toEqual([]);
  });
});
