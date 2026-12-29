import { expect, test, type Page } from '@playwright/test';
import type { Game } from '../../src/game/game';

declare global {
  interface Window {
    neonHockey: Game;
  }
}

let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto('/?debug');
  await page.waitForFunction(() => 'neonHockey' in window);
});

test.afterEach(() => expect(errors).toEqual([]));

async function startMatch(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Graj' }).tap();
  await page.waitForFunction(() => window.neonHockey.phase === 'playing');
}

const paddles = (page: Page) =>
  page.evaluate(() => {
    const { left, right } = window.neonHockey.world.players;
    return [left.paddle.position, right.paddle.position].map(({ x, y }) => [Math.round(x), Math.round(y)]);
  });

test('dwa palce naraz poruszają dwiema paletkami', async ({ page }) => {
  await startMatch(page);
  const touch = await page.context().newCDPSession(page);
  // Przy ekranie 1280×800 skala wynosi 0,8: piksel (320, 160) to (400, 200) na boisku.
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [
      { x: 160, y: 400, id: 1 },
      { x: 1120, y: 400, id: 2 },
    ],
  });
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [
      { x: 320, y: 160, id: 1 },
      { x: 960, y: 640, id: 2 },
    ],
  });
  await expect.poll(() => paddles(page)).toEqual([[400, 200], [1200, 800]]);

  // Drugi palec na tej samej połowie nie przejmuje paletki.
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [
      { x: 320, y: 160, id: 1 },
      { x: 960, y: 640, id: 2 },
      { x: 100, y: 700, id: 3 },
    ],
  });
  await page.waitForTimeout(150);
  expect(await paddles(page)).toEqual([[400, 200], [1200, 800]]);
});

test('klawiatura porusza obiema paletkami', async ({ page }) => {
  await startMatch(page);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ArrowDown');
  await expect.poll(() => paddles(page)).toEqual([[250, 68], [1350, 932]]);
});

test('pauza, wznowienie i powrót do menu', async ({ page }) => {
  await startMatch(page);
  await page.getByRole('button', { name: 'Pauza' }).tap();
  await expect(page.getByRole('heading', { name: 'Pauza' })).toBeVisible();
  await page.getByRole('button', { name: 'Wznów' }).tap();
  await page.waitForFunction(() => window.neonHockey.phase === 'countdown');
  await page.getByRole('button', { name: 'Pauza' }).tap();
  await page.getByRole('button', { name: 'Menu' }).tap();
  await expect(page.getByRole('button', { name: 'Graj' })).toBeVisible();
});

test('zwycięski gol kończy mecz, a rewanż zaczyna od zera', async ({ page }) => {
  await startMatch(page);
  await page.evaluate(() => {
    const { world } = window.neonHockey;
    world.players.left.score = 6;
    world.players.right.paddle.position = { x: 1500, y: 900 };
    world.puck.position = { x: 1400, y: 500 };
    world.puck.velocity = { x: 2000, y: 0 };
  });
  await expect(page.locator('#result .for-left')).toHaveText('Wygrana!7:0');
  await expect(page.locator('#result .for-right')).toHaveText('Przegrana0:7');
  await page.getByRole('button', { name: 'Rewanż' }).tap();
  await page.waitForFunction(() => window.neonHockey.phase === 'countdown');
  expect(await page.evaluate(() => window.neonHockey.world.players.left.score)).toBe(0);
});

test('wyciszenie jest zapamiętane', async ({ page }) => {
  await page.locator('#menu [data-action="mute"]').tap();
  await page.reload();
  await expect(page.locator('#menu [data-action="mute"]')).toHaveText('Dźwięk: wyłączony');
});

test('gra uruchamia się bez internetu', async ({ page, context }) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => 'neonHockey' in window);
  await startMatch(page);
});
