import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('HUD 更新、告警可读与拒绝事件可见', async ({ page }) => {
  const capture = await gotoApp(page);
  const hud = page.getByTestId('hud');
  await expect(hud).toBeVisible();
  await expect(page.getByTestId('hud-tick')).toHaveText(/\d+/);
  await expect(page.getByTestId('hud-alerts')).toContainText('当前没有告警');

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
  await expect(page.getByTestId('hud-alerts')).toContainText('当前没有告警');
  await page.getByTestId('speed-2').click();
  await expect(page.getByTestId('hud-alert')).toHaveAttribute('data-severity', 'error');
  await expect(page.getByTestId('hud-alert')).toContainText('命令被权威模拟拒绝');
  await expect(page.getByTestId('hud-alert')).toContainText('错误');

  await page.getByTestId('hud-save').click();
  await expect(page.getByTestId('hud-save-status')).toContainText('已保存');
  await page.getByTestId('hud-load').click();
  await expect(page.getByTestId('hud-save-status')).toContainText('已读取');

  await expect(capture.errors).toEqual([]);
});
