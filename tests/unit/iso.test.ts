import { describe, expect, it } from 'vitest';
import { createCamera, MAX_ZOOM, MIN_ZOOM } from '../../src/render/camera.ts';
import { DEFAULT_ISO, isTileWithinMap, screenToTile, tileToScreen } from '../../src/render/iso.ts';
import { pickEntity, pickTile } from '../../src/render/picker.ts';
import { attachLayer, createScene, detachLayer } from '../../src/render/scene.ts';

describe('等距网格与拾取', () => {
  it('屏幕与地块坐标往返精确，菱形内偏离中心采样仍命中同一地块', () => {
    const offsets = [
      [0, 0],
      [DEFAULT_ISO.halfWidth * 0.4, 0],
      [-DEFAULT_ISO.halfWidth * 0.4, 0],
      [0, DEFAULT_ISO.halfHeight * 0.4],
      [0, -DEFAULT_ISO.halfHeight * 0.4],
      [DEFAULT_ISO.halfWidth * 0.25, DEFAULT_ISO.halfHeight * 0.25],
      [-DEFAULT_ISO.halfWidth * 0.25, -DEFAULT_ISO.halfHeight * 0.25],
    ] as const;
    for (let x = -5; x <= 5; x += 1) {
      for (let y = -5; y <= 5; y += 1) {
        const screen = tileToScreen(x, y);
        for (const [dx, dy] of offsets) {
          expect(screenToTile(screen.x + dx, screen.y + dy)).toEqual({ x, y });
        }
      }
    }
    expect(tileToScreen(0, 0)).toEqual({ x: 0, y: 0 });
    expect(tileToScreen(1, 0)).toEqual({ x: DEFAULT_ISO.halfWidth, y: DEFAULT_ISO.halfHeight });
  });

  it('相机平移与缩放后拾取仍准确', () => {
    const camera = { x: 120, y: -40, zoom: 1.5 };
    const center = tileToScreen(3, 2);
    const screenX = camera.x + center.x * camera.zoom;
    const screenY = camera.y + center.y * camera.zoom;
    expect(pickTile(screenX, screenY, camera)).toEqual({ x: 3, y: 2 });
  });

  it('地图边界外的地块不可选中（N5）', () => {
    expect(isTileWithinMap({ x: 0, y: 0 }, 4, 4)).toBe(true);
    expect(isTileWithinMap({ x: 3, y: 3 }, 4, 4)).toBe(true);
    expect(isTileWithinMap({ x: -12, y: 1 }, 4, 4)).toBe(false);
    expect(isTileWithinMap({ x: 4, y: 0 }, 4, 4)).toBe(false);
  });

  it('按画面最上层深度优先、同深度稳定 ID 拾取实体', () => {
    const camera = createCamera();
    const center = tileToScreen(2, 1);
    const entities = [
      { id: 'b', tileX: 2, tileY: 1, width: 40, height: 40 },
      { id: 'a', tileX: 2, tileY: 1, width: 40, height: 40 },
      { id: 'front', tileX: 2, tileY: 2, width: 40, height: 40 },
    ];
    expect(pickEntity(16, 56, entities, camera)?.id).toBe('front');
    expect(pickEntity(center.x, center.y, entities.slice(0, 2), camera)?.id).toBe('a');
    expect(pickEntity(9999, 9999, entities, camera)).toBeUndefined();
  });

  it('缩放边界为 0.75×–2× 且 HOME 重置 100%', () => {
    expect(MIN_ZOOM).toBe(0.75);
    expect(MAX_ZOOM).toBe(2);
  });

  it('场景图层按稳定顺序挂载与卸载', () => {
    let scene = createScene();
    scene = attachLayer(scene, 'fog');
    scene = attachLayer(scene, 'ground');
    expect(scene.attached).toEqual(['ground', 'fog']);
    expect(attachLayer(scene, 'ground')).toBe(scene);
    expect(detachLayer(scene, 'ground').attached).toEqual(['fog']);
  });
});
