import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('1080p 平移缩放与地块点选', async ({ page }) => {
  const capture = await gotoApp(page);
  const canvas = page.getByTestId('iso-view');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('data-zoom', '1');
  await expect(canvas).toHaveAttribute('data-layers', 'ground');

  await canvas.hover({ position: { x: 480, y: 270 } });
  await page.mouse.wheel(0, -120);
  await expect(canvas).toHaveAttribute('data-zoom', '1.2');

  const cameraXBeforePan = Number(await canvas.getAttribute('data-camera-x'));
  await canvas.focus();
  await page.keyboard.press('ArrowRight');
  await expect(canvas).toHaveAttribute('data-camera-x', String(cameraXBeforePan - 48));

  await canvas.click({ position: { x: 480, y: 270 } });
  const selected = await canvas.getAttribute('data-selected-tile');
  expect(selected).toMatch(/^-?\d+,-?\d+$/);

  await page.keyboard.press('Home');
  await expect(canvas).toHaveAttribute('data-zoom', '1');
  await expect(capture.errors).toEqual([]);
});
