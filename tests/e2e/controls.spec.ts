import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/?debug');
  await page.getByRole('button', { name: 'Graj' }).tap();
});

test('paletka idzie za dotykiem', async ({ page }) => {
  const touch = await page.context().newCDPSession(page);
  // Przy ekranie 1280×800 skala wynosi 0,8, więc (320, 160) to (400, 200) na boisku.
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 100, y: 400 }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 320, y: 160 }] });
  await expect(page.locator('#debug')).toContainText('paletka 400,200');
});

test('WASD porusza paletką', async ({ page }) => {
  await page.keyboard.down('KeyW');
  await expect(page.locator('#debug')).toContainText('paletka 250,68');
});
