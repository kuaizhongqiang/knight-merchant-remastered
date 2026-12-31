import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('对战模式开局、操作、结束与重开', async ({ page }) => {
  const capture = await gotoApp(page);
  await expect(page.getByTestId('mode-versus')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('match-result')).toHaveAttribute('data-finished', 'false');
  await expect(page.getByTestId('objectives-panel')).toHaveCount(0);

  // HUD 库存只展示本地玩家阵营，不出现 AI 库存与无标识重名条目。
  const stock = page.getByTestId('hud-stock');
  await expect(stock.locator('li')).toHaveCount(6);
  await expect(page.getByTestId('hud-stock-base:plank')).toContainText('30');
  await expect(page.getByTestId('hud-stock-base:bread')).toContainText('10');
  await expect(stock).not.toContainText('金矿石');
  await expect(stock).not.toContainText('铁矿石');

  await page.getByTestId('speed-4').click();
  await expect
    .poll(async () => Number(await page.getByTestId('hud-tick').textContent()), { timeout: 3000 })
    .toBeGreaterThan(0);

  await page.keyboard.press('F10');
  await page.getByTestId('cheat-toggle').click();
  await expect(page.getByTestId('cheat-enabled-state')).toHaveAttribute('data-enabled', 'true');
  const before = Number(await page.getByTestId('cheat-qty-base:wood').textContent());
  await page.getByTestId('cheat-inc-base:wood').click();
  await expect(page.getByTestId('cheat-qty-base:wood')).toHaveText(String(before + 1));

  await page.getByTestId('mode-resign').click();
  await expect(page.getByTestId('match-result')).toHaveAttribute('data-finished', 'true');
  await expect(page.getByTestId('match-result')).toHaveAttribute('data-outcome', 'victory');
  await expect(page.getByTestId('match-result')).toContainText('失败');
  await expect(page.getByTestId('cheat-finished')).toBeVisible();
  await expect(page.getByTestId('cheat-inc-base:wood')).toBeDisabled();
  await expect(page.getByTestId('cheat-apply')).toBeDisabled();

  await page.getByTestId('mode-restart').click();
  await expect(page.getByTestId('match-result')).toHaveAttribute('data-finished', 'false');
  await expect(page.getByTestId('hud-cheat-state')).toContainText('已关闭');

  await page.getByTestId('mode-mission').click();
  await expect(page.getByTestId('objectives-panel')).toBeVisible();
  await expect(page.getByTestId('mode-mission')).toHaveAttribute('aria-pressed', 'true');
  await expect(stock.locator('li')).toHaveCount(6);
  await expect(stock).not.toContainText('金矿石');
  await page.getByTestId('mode-versus').click();
  await expect(page.getByTestId('mode-versus')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('objectives-panel')).toHaveCount(0);
  await expect(capture.errors).toEqual([]);
});
