import { expect, test } from '@playwright/test';

test('start page shows the heading', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Slide viewer', level: 1 })).toBeVisible();
});
