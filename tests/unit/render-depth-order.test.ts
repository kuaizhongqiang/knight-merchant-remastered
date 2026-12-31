import { describe, expect, it } from 'vitest';
import {
  DRAW_LAYER_ORDER,
  orderVisibleEntities,
  partitionEntitiesForDraw,
  shouldRebuildEntitySprites,
  type RenderEntity,
} from '../../src/render/renderer.ts';
import type { FogState } from '../../src/render/fog.ts';

const fog: FogState = {
  width: 6,
  height: 6,
  cells: Array.from({ length: 36 }, (_, index) => (index === 35 ? 'unexplored' : 'visible')),
};

function entity(
  id: string,
  x: number,
  y: number,
  layer: NonNullable<RenderEntity['layer']>,
  layerOrder = 0,
): RenderEntity {
  return { id, tile: { x, y }, layer, layerOrder, atlasId: 'placeholder-building' };
}

describe('Issue #162 复审修复：跨层深度排序与迷雾层级', () => {
  it('绘制容器顺序为 ground→road→world→fog→overlay，fog 覆盖世界、overlay 仅 UI', () => {
    expect(DRAW_LAYER_ORDER).toEqual(['ground', 'road', 'world', 'fog', 'overlay']);
    expect(DRAW_LAYER_ORDER.indexOf('fog')).toBeGreaterThan(DRAW_LAYER_ORDER.indexOf('world'));
    expect(DRAW_LAYER_ORDER.indexOf('overlay')).toBeGreaterThan(DRAW_LAYER_ORDER.indexOf('fog'));
  });

  it('建筑/单位/世界内 overlay 按统一深度排序，跨层遮挡正确', () => {
    const buildingFar = entity('building:far', 2, 2, 'building', 1);
    const buildingNear = entity('building:near', 0, 0, 'building', 1);
    const unitNear = entity('unit:near', 0, 0, 'unit', 2);
    const unitFar = entity('unit:far', 2, 2, 'unit', 2);
    const overlayNear = entity('building:near:work', 0, 0, 'overlay', 2);
    const carriedFar = entity('unit:far:carry', 2, 2, 'overlay', 4);
    const { world, roads } = partitionEntitiesForDraw([
      unitFar,
      buildingFar,
      overlayNear,
      unitNear,
      carriedFar,
      buildingNear,
    ]);
    expect(roads).toEqual([]);
    // depth x+y 升序；同深度按 layerOrder 再按稳定 ID。
    expect(world.map((entry) => entry.id)).toEqual([
      'building:near',
      'building:near:work',
      'unit:near',
      'building:far',
      'unit:far',
      'unit:far:carry',
    ]);
    // 单位在北侧（较小深度）不会画在更靠南的建筑屋顶之上。
    expect(world.indexOf(unitNear)).toBeLessThan(world.indexOf(buildingFar));
    expect(world.indexOf(buildingNear)).toBeLessThan(world.indexOf(unitFar));
  });

  it('道路实体进入独立 road 容器（恒在 world 之下），visibleEntities 按深度顺序过滤迷雾/视口', () => {
    const road = entity('road:0,0', 0, 0, 'road', 0);
    const unit = entity('unit:0,0', 0, 0, 'unit', 2);
    const ordered = orderVisibleEntities([unit, road], fog, {
      minX: 0,
      maxX: 5,
      minY: 0,
      maxY: 5,
    });
    expect(ordered.map((entry) => entry.id)).toEqual(['road:0,0', 'unit:0,0']);
    const { roads, world } = partitionEntitiesForDraw(ordered);
    expect(roads.map((entry) => entry.id)).toEqual(['road:0,0']);
    expect(world.map((entry) => entry.id)).toEqual(['unit:0,0']);

    const hidden = entity('unit:hidden', 5, 5, 'unit', 2);
    expect(
      orderVisibleEntities([hidden, unit], fog, { minX: 0, maxX: 5, minY: 0, maxY: 5 }).map(
        (entry) => entry.id,
      ),
    ).toEqual(['unit:0,0']);
    expect(orderVisibleEntities([unit], fog, { minX: 4, maxX: 5, minY: 4, maxY: 5 })).toEqual([]);
  });

  it('fog-only 变化同样触发精灵重建（Issue #162 P2）', () => {
    const entities: RenderEntity[] = [entity('unit:0,0', 0, 0, 'unit', 2)];
    const cache = { entitiesForSprites: entities, lastEntitySource: 'entities' as const };
    expect(
      shouldRebuildEntitySprites(cache, {
        cameraChanged: false,
        fogChanged: false,
        entities,
      }),
    ).toBe(false);
    expect(
      shouldRebuildEntitySprites(cache, {
        cameraChanged: false,
        fogChanged: true,
        entities,
      }),
    ).toBe(true);
    expect(
      shouldRebuildEntitySprites(cache, {
        cameraChanged: false,
        fogChanged: false,
        entities: [...entities],
      }),
    ).toBe(true);
    expect(
      shouldRebuildEntitySprites(
        { entitiesForSprites: null, lastEntitySource: 'none' },
        { cameraChanged: false, fogChanged: false, entities },
      ),
    ).toBe(true);
  });
});
