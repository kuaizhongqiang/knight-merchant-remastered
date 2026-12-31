import { expect, test } from '@playwright/test';
import { versus01Map } from '../../src/content/maps/versus-01.ts';
import { gotoApp } from './fixtures.ts';

test('PixiJS 渲染管线与迷雾层功能冒烟', async ({ page }, testInfo) => {
  const capture = await gotoApp(page);
  const canvas = page.getByTestId('world-view');
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute('data-renderer', 'pixi');
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-render-frame')))
    .toBeGreaterThanOrEqual(1);
  await expect(canvas).toHaveAttribute('data-fog-layer', 'fog');
  await expect(canvas).toHaveAttribute('data-asset-mode', 'development');

  const spriteCount = Number(await canvas.getAttribute('data-sprite-count'));
  expect(spriteCount).toBeGreaterThan(0);
  const visible = Number(await canvas.getAttribute('data-fog-visible'));
  const explored = Number(await canvas.getAttribute('data-fog-explored'));
  const unexplored = Number(await canvas.getAttribute('data-fog-unexplored'));
  expect(visible).toBeGreaterThan(0);
  expect(explored).toBeGreaterThanOrEqual(0);
  expect(unexplored).toBeGreaterThan(0);
  // Fog covers every rendered viewport tile; visible map entities add to the sprite count.
  const fogTotal = visible + explored + unexplored;
  expect(fogTotal).toBeGreaterThanOrEqual(versus01Map.width * versus01Map.height);
  expect(spriteCount).toBeGreaterThan(fogTotal);

  await expect(canvas).toHaveAttribute('data-world-source', 'snapshot');
  await expect(canvas).toHaveAttribute('data-fog-source', 'core-visibility');
  await expect(canvas).toHaveAttribute(
    'data-scene-layers',
    'ground,road,building,unit,fog,overlay',
  );
  await expect(canvas).toHaveAttribute(
    'data-atlas-ids',
    'placeholder-building,placeholder-fog,placeholder-ground-tile',
  );
  expect(Number(await canvas.getAttribute('data-building-count'))).toBeGreaterThan(0);
  expect(await canvas.getAttribute('data-building-states')).toContain('complete');
  expect(Number(await canvas.getAttribute('data-road-count'))).toBeGreaterThan(0);
  expect(await canvas.getAttribute('data-road-statuses')).toContain('complete');
  expect(await canvas.getAttribute('data-road-masks')).not.toBe('');
  expect(Number(await canvas.getAttribute('data-unit-count'))).toBeGreaterThan(0);
  expect(await canvas.getAttribute('data-unit-actions')).not.toBe('');
  expect(Number(await canvas.getAttribute('data-resource-count'))).toBeGreaterThan(0);
  expect(await canvas.getAttribute('data-resource-stages')).toContain('full');
  expect(Number(await canvas.getAttribute('data-overlay-count'))).toBeGreaterThan(0);
  expect(await canvas.getAttribute('data-entity-kinds')).toContain('road');
  expect(await canvas.getAttribute('data-entity-kinds')).toContain('building');
  expect(await canvas.getAttribute('data-entity-kinds')).toContain('unit');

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
