import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('1080p 统一 PixiJS 视口平移缩放、精确点选与取消选择', async ({ page }) => {
  const capture = await gotoApp(page);
  const canvas = page.getByTestId('world-view');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('data-renderer', 'pixi');
  await expect(canvas).toHaveAttribute('data-zoom', '1');
  await expect(canvas).toHaveAttribute('data-map-id', 'versus-01');

  await canvas.hover({ position: { x: 480, y: 270 } });
  await page.mouse.wheel(0, -120);
  await expect(canvas).toHaveAttribute('data-zoom', '1.2');

  const cameraXBeforePan = Number(await canvas.getAttribute('data-camera-x'));
  await page.keyboard.press('ArrowRight');
  await expect(canvas).toHaveAttribute('data-camera-x', String(cameraXBeforePan - 48));

  const cameraX = Number(await canvas.getAttribute('data-camera-x'));
  const cameraY = Number(await canvas.getAttribute('data-camera-y'));
  const zoom = Number(await canvas.getAttribute('data-zoom'));
  // Tile (3,3) projects to ((3-3)*32, (3+3)*16); off-center samples must still pick (3,3).
  const centerX = cameraX + (3 - 3) * 32 * zoom;
  const centerY = cameraY + (3 + 3) * 16 * zoom;
  await canvas.click({ position: { x: centerX + 8, y: centerY + 3 } });
  await expect(canvas).toHaveAttribute('data-selected-tile', '3,3');
  await canvas.click({ position: { x: centerX - 8, y: centerY - 3 } });
  await expect(canvas).toHaveAttribute('data-selected-tile', '3,3');

  await page.keyboard.press('Escape');
  await expect(canvas).toHaveAttribute('data-selected-tile', '');
  await canvas.click({ position: { x: centerX, y: centerY } });
  await expect(canvas).toHaveAttribute('data-selected-tile', '3,3');
  await canvas.click({ position: { x: centerX, y: centerY }, button: 'right' });
  await expect(canvas).toHaveAttribute('data-selected-tile', '');

  // Out-of-map tiles (N5) must not become selected.
  await canvas.click({ position: { x: centerX, y: centerY } });
  await expect(canvas).toHaveAttribute('data-selected-tile', '3,3');
  const outsideX = cameraX + (-1 - 5) * 32 * zoom;
  const outsideY = cameraY + (-1 + 5) * 16 * zoom;
  await canvas.click({ position: { x: outsideX, y: outsideY } });
  await expect(canvas).toHaveAttribute('data-selected-tile', '');

  await page.keyboard.press('Home');
  await expect(canvas).toHaveAttribute('data-zoom', '1');
  await expect(capture.errors).toEqual([]);
});
