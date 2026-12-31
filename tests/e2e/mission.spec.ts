import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('任务模式：玩家按教学目标提示完成教学任务且无软锁', async ({ page }) => {
  const capture = await gotoApp(page);
  await page.getByTestId('mode-mission').click();
  await expect(page.getByTestId('objectives-panel')).toBeVisible();
  await expect(page.getByTestId('mode-mission')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('mission-briefing')).toBeVisible();
  await expect(page.getByTestId('mission-current-step')).toBeVisible();

  await page.keyboard.press('F10');
  await page.getByTestId('cheat-toggle').click();
  await expect(page.getByTestId('cheat-enabled-state')).toHaveAttribute('data-enabled', 'true');
  await page.getByTestId('speed-4').click();
  const x = page.getByTestId('cmd-x');
  const y = page.getByTestId('cmd-y');

  await x.fill('2');
  await y.fill('5');
  await page.getByTestId('cmd-place-road').click();
  await page.getByTestId('cheat-complete-tick').click();
  await expect(page.getByTestId('objective-build_road')).toHaveAttribute('data-completed', 'true', {
    timeout: 5000,
  });

  await page.getByTestId('cmd-building').selectOption('base:sawmill');
  await x.fill('3');
  await y.fill('1');
  await page.getByTestId('cmd-place-building').click();
  await page.getByTestId('cheat-complete-tick').click();
  await expect(page.getByTestId('objective-build_sawmill')).toHaveAttribute(
    'data-completed',
    'true',
    { timeout: 5000 },
  );
  await expect(page.getByTestId('objective-produce_plank')).toHaveAttribute(
    'data-completed',
    'true',
    { timeout: 20000 },
  );

  await page.getByTestId('cmd-building').selectOption('base:school');
  await x.fill('5');
  await y.fill('1');
  await page.getByTestId('cmd-place-building').click();
  await page.getByTestId('cheat-complete-tick').click();
  await expect(page.getByTestId('objective-build_school')).toHaveAttribute(
    'data-completed',
    'true',
    { timeout: 5000 },
  );

  await page.getByTestId('cmd-building').selectOption('base:canteen');
  await x.fill('7');
  await y.fill('1');
  await page.getByTestId('cmd-place-building').click();
  await page.getByTestId('cheat-complete-tick').click();
  await expect(page.getByTestId('objective-build_canteen')).toHaveAttribute(
    'data-completed',
    'true',
    { timeout: 5000 },
  );

  await page.getByTestId('cmd-unit').selectOption('base:recruit');
  await page.getByTestId('cmd-recruit').click();
  await expect(page.getByTestId('objective-recruit_worker')).toHaveAttribute(
    'data-completed',
    'true',
    { timeout: 10000 },
  );
  await expect(page.getByTestId('objective-feed_workers')).toHaveAttribute(
    'data-completed',
    'true',
    { timeout: 20000 },
  );
  await expect(page.getByTestId('match-result')).toHaveAttribute('data-finished', 'true');
  await expect(page.getByTestId('match-result')).toContainText('胜利');
  await expect(capture.errors).toEqual([]);
});
