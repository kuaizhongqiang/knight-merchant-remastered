import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('HUD 更新、告警可读与拒绝事件可见', async ({ page }) => {
  const capture = await gotoApp(page);
  const hud = page.getByTestId('hud');
  await expect(hud).toBeVisible();
  await expect(page.getByTestId('hud-tick')).toHaveText(/\d+/);
  await expect(page.locator('[data-testid="hud-alert"][data-severity="error"]')).toHaveCount(0);

  await page.getByTestId('speed-0').click();
  await expect(page.getByTestId('speed-0')).toHaveAttribute('aria-pressed', 'true');
  const pausedTick = await page.getByTestId('hud-tick').textContent();
  await page.waitForTimeout(180);
  await expect(page.getByTestId('hud-tick')).toHaveText(pausedTick ?? '');

  await page.getByTestId('speed-2').click();
  await expect(page.getByTestId('speed-2')).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(async () => Number(await page.getByTestId('hud-tick').textContent()), {
      timeout: 3000,
    })
    .toBeGreaterThan(Number(pausedTick));

  await page.keyboard.press('F10');
  await expect(page.getByTestId('cheat-panel')).toBeVisible();
  await page.getByTestId('speed-0').click();
  const tickBeforeSubmit = await page.getByTestId('hud-tick').textContent();
  // Enqueueing while paused must not advance the world (ADR-0004 #1/#2).
  await page.getByTestId('cheat-apply').click();
  await expect(page.getByTestId('hud-tick')).toHaveText(tickBeforeSubmit ?? '');
  await expect(page.locator('[data-testid="hud-alert"][data-severity="error"]')).toHaveCount(0);
  await page.getByTestId('speed-2').click();
  const errorAlert = page.locator('[data-testid="hud-alert"][data-severity="error"]').first();
  await expect(errorAlert).toHaveAttribute('data-severity', 'error');
  await expect(errorAlert).toContainText('命令被权威模拟拒绝');
  await expect(errorAlert).toContainText('错误');

  await page.getByTestId('hud-save').click();
  await expect(page.getByTestId('hud-save-status')).toContainText('已保存');
  await page.getByTestId('hud-load').click();
  await expect(page.getByTestId('hud-save-status')).toContainText('已读取');

  await expect(capture.errors).toEqual([]);
});
test('暂停命令有反馈，多条告警可关闭且不撑破 1080p 首屏', async ({ page }) => {
  const capture = await gotoApp(page);
  await page.getByTestId('speed-0').click();
  await page.keyboard.press('F10');
  await page.getByTestId('cheat-apply').click();
  await expect(page.getByTestId('hud-pending')).toContainText('命令已排队');
  await expect(page.locator('[data-testid="hud-alert"][data-severity="error"]')).toHaveCount(0);

  await page.getByTestId('speed-4').click();
  for (let index = 0; index < 10; index += 1) {
    await page.getByTestId('cheat-apply').click();
    await page.waitForTimeout(80);
  }
  await expect.poll(async () => page.getByTestId('hud-alert').count()).toBe(8);
  const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(scrollHeight).toBeLessThanOrEqual(1080);

  await page.getByTestId('hud-alert-dismiss').first().click();
  await expect(page.getByTestId('hud-alert')).toHaveCount(7);
  await expect(capture.errors).toEqual([]);
});
