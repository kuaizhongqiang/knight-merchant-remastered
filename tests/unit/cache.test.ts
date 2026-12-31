import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { computeRoadConnectivity } from '../../src/core/roads/connectivity.ts';
import { withCompleteRoads } from '../../src/core/roads/road-system.ts';
import {
  createFlowCache,
  flowCacheStats,
  getCachedComponents,
  getCachedPath,
  invalidateFlowCache,
} from '../../src/core/roads/flow-cache.ts';
import { createTestDomain, createTestGameData, createTestSimulation } from '../helpers/game.ts';

const data = createTestGameData();

function makeWorld(points: readonly { x: number; y: number }[]) {
  return withCompleteRoads(
    createTestSimulation({ domain: createTestDomain() }).world,
    points,
    LOCAL_PLAYER_HAND_ID,
    data,
  );
}

describe('M4-05 增量结果与全量一致与流场缓存', () => {
  it('随机增删道路后缓存分量与全量重算一致，版本变更自动失效', () => {
    const cache = createFlowCache();
    let points: { x: number; y: number }[] = [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ];
    let world = makeWorld(points);
    const full = computeRoadConnectivity(10, 10, world.domain!.roads.cells);
    expect(getCachedComponents(world, cache)).toEqual(full.components);
    expect(flowCacheStats(cache).componentCount).toBe(full.componentCount);

    const firstPath = getCachedPath(world, cache, { x: 1, y: 1 }, { x: 3, y: 1 });
    expect(firstPath).not.toBeNull();
    expect(getCachedPath(world, cache, { x: 1, y: 1 }, { x: 3, y: 1 })).toBe(firstPath);
    expect(flowCacheStats(cache).hits).toBe(1);

    points = [...points, { x: 3, y: 2 }, { x: 4, y: 2 }];
    world = makeWorld(points);
    const changed = getCachedComponents(world, cache);
    expect(changed).toEqual(computeRoadConnectivity(10, 10, world.domain!.roads.cells).components);
    expect(getCachedPath(world, cache, { x: 1, y: 1 }, { x: 4, y: 2 })).not.toBeNull();

    invalidateFlowCache(cache);
    expect(flowCacheStats(cache).version).toBe(-1);
    expect(getCachedComponents(world, cache)).toEqual(
      computeRoadConnectivity(10, 10, world.domain!.roads.cells).components,
    );
  });
});
