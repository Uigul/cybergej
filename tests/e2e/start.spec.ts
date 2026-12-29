import { expect, test } from '@playwright/test';

test('przycisk Graj chowa ekran startowy', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Neon Hockey' })).toBeVisible();
  await page.getByRole('button', { name: 'Graj' }).tap();
  await expect(page.locator('#start-screen')).toBeHidden();
});
