import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('最小页面冒烟：标题可见且无控制台错误', async ({ page }) => {
  const capture = await gotoApp(page);
  await expect(page.locator('#page-title')).toBeVisible();
  await expect(capture.errors).toEqual([]);
});
