import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('Mockup 组件样张展示新增货物/建筑/8 资源/停工原因图标且引用均存在', async ({ page }) => {
  const capture = await gotoApp(page);
  const response = await page.goto('/mockups/styleguide/index.html');
  expect(response?.status()).toBeLessThan(400);
  await expect(page.getByText('status-no-recruit (缺新兵)')).toBeVisible();
  await expect(page.getByText('fisherman-hut (渔夫小屋)')).toBeVisible();
  await expect(page.getByText('gold-ore (金矿石)')).toBeVisible();
  await expect(page.getByText('resource-grapes (葡萄资源)')).toBeVisible();
  await expect(page.getByText('resource-fish (渔场资源)')).toBeVisible();
  const referenced = await page.evaluate(() =>
    [...document.querySelectorAll('svg use')]
      .map((use) => use.getAttribute('href') ?? '')
      .filter((href) => href.startsWith('/mockups/shared/icons.svg#'))
      .map((href) => href.slice(href.indexOf('#') + 1)),
  );
  expect(referenced.length).toBeGreaterThan(20);
  const spriteIds = new Set(
    [
      ...readFileSync(join(process.cwd(), 'mockups/shared/icons.svg'), 'utf8').matchAll(
        /<symbol id="([^"]+)"/g,
      ),
    ].map((match) => match[1]!),
  );
  const missing = referenced.filter((id) => !spriteIds.has(id));
  expect(missing).toEqual([]);
  expect(capture.errors).toEqual([]);
});
