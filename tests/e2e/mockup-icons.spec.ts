import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('Mockup 组件样张展示新增货物/建筑/停工原因图标且无控制台错误', async ({ page }) => {
  const capture = await gotoApp(page);
  const response = await page.goto('/mockups/styleguide/index.html');
  expect(response?.status()).toBeLessThan(400);
  await expect(page.getByText('status-no-recruit (缺新兵)')).toBeVisible();
  await expect(page.getByText('fisherman-hut (渔夫小屋)')).toBeVisible();
  await expect(page.getByText('gold-ore (金矿石)')).toBeVisible();
  const missingUses = await page.evaluate(() =>
    [...document.querySelectorAll('svg use')]
      .map((use) => use.getAttribute('href') ?? '')
      .filter((href) => href.startsWith('/mockups/shared/icons.svg#')),
  );
  expect(missingUses.length).toBeGreaterThan(20);
  expect(capture.errors).toEqual([]);
});
