// Duels, against the local server (`npm run dev:all`, then
// MP_E2E=1 E2E_URL=http://localhost:5173 npx playwright test duel):
// A challenges B for 10 coins from B's menu, B accepts, both bets go in, they take turns, A always
// answers right and B always wrong, so A wins and gets both bets.
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { makeClass, player } from './mp.ts';

test.skip(!process.env.MP_E2E, 'needs the local multiplayer server (npm run dev:all) and MP_E2E=1');

type Hooks = { __mq: { duel: () => { phase: string; turn?: { mine: boolean; q: string }; hit?: object; hp: [number, number]; r?: number } | null; duelRight: () => number; save: () => { slots: { progress: { coins: number } }[]; active: number } } };
const duel = (p: Page) => p.evaluate(() => (window as unknown as Hooks).__mq.duel());
const coins = (p: Page) => p.evaluate(() => { const s = (window as unknown as Hooks).__mq.save(); return s.slots[s.active]!.progress.coins; });

test('challenge, accept, take turns, the winner gets both bets', async ({ browser }) => {
  test.setTimeout(120_000);
  const { members: [ma, mb] } = await makeClass(2);
  const A = await player(browser, 'AliceNick', ma!, 'plaza', [200, 250]);
  const B = await player(browser, 'BobNick', mb!, 'plaza', [450, 250]);
  await expect(A.page.getByRole('listitem').filter({ hasText: mb!.publicName })).toBeVisible({ timeout: 15_000 });

  // A opens B's menu and bets 10.
  await A.page.getByRole('button', { name: `${mb!.publicName}: open menu` }).click();
  await A.page.getByRole('button', { name: 'Bet 10 coins' }).click();
  await expect(A.page.getByText(/Waiting for .* to answer your challenge/)).toBeVisible();

  // B sees the challenge and accepts; both bets go in.
  const ask = B.page.getByRole('dialog', { name: /challenges you to a duel/ });
  await expect(ask).toBeVisible();
  await expect(ask).toContainText('10 coins each');
  await ask.getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => coins(A.page)).toBe(40);
  await expect.poll(() => coins(B.page)).toBe(40);

  // Take turns until it's over: A answers right, B answers wrong.
  const keyFor = (i: number) => String(i + 1);
  for (let n = 0; n < 12; n++) {
    await expect.poll(async () => { const d = await duel(A.page); return d?.phase === 'over' || (!!d?.turn && !d.hit); }, { timeout: 15_000 }).toBe(true);
    if ((await duel(A.page))!.phase === 'over') break;
    const aTurn = (await duel(A.page))!.turn!.mine;
    const P = aTurn ? A.page : B.page;
    await expect(P.getByText('Your turn!')).toBeVisible();
    const right = await P.evaluate(() => (window as unknown as Hooks).__mq.duelRight());
    await P.keyboard.press(keyFor(aTurn ? right : (right + 1) % 4));
    await expect.poll(async () => !!(await duel(P))?.hit || (await duel(P))?.phase === 'over').toBe(true);
  }
  await expect.poll(async () => (await duel(A.page))?.phase).toBe('over');
  expect((await duel(A.page))!.r).toBe(1);
  expect((await duel(B.page))!.r).toBe(0);
  await expect(A.page.getByText(/You won!.*\+20 coins/)).toBeVisible();
  await expect.poll(() => coins(A.page)).toBe(60);
  expect(await coins(B.page)).toBe(40);

  // Back to exploring; B saw the ⚔ over A while they dueled, and it's gone now.
  await A.page.getByRole('button', { name: 'Back to exploring' }).click();
  await expect(A.page.getByRole('dialog', { name: /Duel with/ })).toHaveCount(0);
  for (const p of [A, B]) expect(p.errors).toEqual([]);
});
