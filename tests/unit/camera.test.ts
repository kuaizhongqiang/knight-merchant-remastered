import { describe, expect, it } from 'vitest';
import {
  createCamera,
  MAX_ZOOM,
  MIN_ZOOM,
  pan,
  resetZoom,
  resizeCamera,
  visibleBounds,
  zoomAt,
} from '../../src/render/camera.ts';

describe('相机', () => {
  it('平移只改变偏移，不改变缩放', () => {
    const camera = pan(createCamera(), 40, -20);
    expect(camera).toEqual({ x: 40, y: -20, zoom: 1 });
  });

  it('缩放边界钳制在 0.75×–2×', () => {
    const zoomedIn = zoomAt(createCamera(), 10, 0, 0);
    expect(zoomedIn.zoom).toBe(MAX_ZOOM);
    const zoomedOut = zoomAt(createCamera(), 0.01, 0, 0);
    expect(zoomedOut.zoom).toBe(MIN_ZOOM);
    expect(resetZoom(zoomedIn).zoom).toBe(1);
  });

  it('以锚点缩放保持锚点世界坐标不变', () => {
    const camera = pan(createCamera(), 30, 15);
    const anchor = { x: 400, y: 300 };
    const before = {
      x: (anchor.x - camera.x) / camera.zoom,
      y: (anchor.y - camera.y) / camera.zoom,
    };
    const afterCamera = zoomAt(camera, 1.5, anchor.x, anchor.y);
    const after = {
      x: (anchor.x - afterCamera.x) / afterCamera.zoom,
      y: (anchor.y - afterCamera.y) / afterCamera.zoom,
    };
    expect(after.x).toBeCloseTo(before.x, 8);
    expect(after.y).toBeCloseTo(before.y, 8);
  });

  it('视口尺寸变化保留平移与缩放（N5）', () => {
    const camera = { ...pan(createCamera(), 60, -30), zoom: 1.5 };
    const resized = resizeCamera(camera, 880, 495, 960, 540);
    expect(resized).toEqual({ x: 100, y: -7.5, zoom: 1.5 });
  });

  it('可见边界随视口与缩放变化', () => {
    const bounds = visibleBounds(createCamera(), 1920, 1080);
    expect(bounds.maxX).toBeGreaterThan(bounds.minX);
    expect(bounds.maxY).toBeGreaterThan(bounds.minY);
    const zoomed = visibleBounds(zoomAt(createCamera(), 2, 0, 0), 1920, 1080);
    expect(zoomed.maxX - zoomed.minX).toBeLessThan(bounds.maxX - bounds.minX);
  });
});
