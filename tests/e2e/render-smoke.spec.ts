import { expect, test } from '@playwright/test';
import { gotoApp } from './fixtures.ts';

test('PixiJS 渲染管线与迷雾层功能冒烟', async ({ page }, testInfo) => {
  const capture = await gotoApp(page);
  const canvas = page.getByTestId('world-view');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('data-renderer', 'pixi');
  await expect(canvas).toHaveAttribute('data-render-frame', '1');
  await expect(canvas).toHaveAttribute('data-fog-layer', 'fog');
  await expect(canvas).toHaveAttribute('data-asset-mode', 'development');

  const spriteCount = Number(await canvas.getAttribute('data-sprite-count'));
  expect(spriteCount).toBeGreaterThan(0);
  const visible = Number(await canvas.getAttribute('data-fog-visible'));
  const explored = Number(await canvas.getAttribute('data-fog-explored'));
  const unexplored = Number(await canvas.getAttribute('data-fog-unexplored'));
  expect(visible).toBeGreaterThan(0);
  expect(explored).toBeGreaterThan(0);
  expect(unexplored).toBeGreaterThan(0);
  // One warehouse from versus-01 map data; fog covers every rendered ground tile.
  expect(visible + explored + unexplored).toBe(spriteCount - 1);

  await expect(canvas).toHaveAttribute('data-scene-layers', 'ground,road,building,fog,overlay');
  await expect(canvas).toHaveAttribute(
    'data-atlas-ids',
    'placeholder-building,placeholder-fog,placeholder-ground-tile',
  );

  // 1080p first screen must fit without vertical scrolling.
  const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(scrollHeight).toBeLessThanOrEqual(1080);

  // Smoke artifact only; no pixel baseline comparison (Q-15b=A).
  const image = await canvas.screenshot({
    path: testInfo.outputPath('render-smoke.png'),
  });
  expect(image.length).toBeGreaterThan(100);
  await expect(capture.errors).toEqual([]);
});
