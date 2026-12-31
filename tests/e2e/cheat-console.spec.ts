import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('F10 官方修改器面板：启用、增减、锁定、1 tick 完成与关闭后默认拒绝', async ({ page }) => {
  const capture = await gotoApp(page);
  await expect(page.getByTestId('hud')).toBeVisible();
  await page.getByTestId('hud').click();
  await page.keyboard.press('F10');
  const panel = page.getByTestId('cheat-panel');
  await expect(panel).toBeVisible();
  await expect(page.getByTestId('cheat-enabled-state')).toHaveAttribute('data-enabled', 'false');

  await page.getByTestId('cheat-toggle').click();
  await expect(page.getByTestId('cheat-enabled-state')).toHaveAttribute('data-enabled', 'true');
  await expect(page.getByTestId('hud-cheat-state')).toContainText('已开启');

  const quantity = page.getByTestId('cheat-qty-base:wood');
  const before = Number(await quantity.textContent());
  await page.getByTestId('cheat-inc-base:wood').click();
  await expect(quantity).toHaveText(String(before + 1));
  await page.getByTestId('cheat-dec-base:wood').click();
  await expect(quantity).toHaveText(String(before));

  await page.getByTestId('cheat-lock-base:wood').click();
  await expect(page.getByTestId('cheat-locked-base:wood')).toBeVisible();
  await page.getByTestId('cheat-lock-base:wood').click();
  await expect(page.getByTestId('cheat-locked-base:wood')).toHaveCount(0);

  await page.getByTestId('cheat-complete-tick').click();
  await expect(page.locator('[data-testid="hud-alert"][data-severity="error"]')).toHaveCount(0);

  await page.getByTestId('cheat-toggle').click();
  await expect(page.getByTestId('cheat-enabled-state')).toHaveAttribute('data-enabled', 'false');
  await page.getByTestId('cheat-apply').click();
  await expect(
    page.locator('[data-testid="hud-alert"][data-severity="error"]').first(),
  ).toContainText('命令被权威模拟拒绝');

  await page.getByTestId('cheat-close').click();
  await expect(panel).toBeHidden();
  await expect(capture.errors).toEqual([]);
});
