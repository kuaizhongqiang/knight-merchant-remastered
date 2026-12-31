import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  areRoadsConnected,
  computeRoadConnectivity,
  updateConnectivity,
} from '../../src/core/roads/connectivity.ts';
import { withCompleteRoads } from '../../src/core/roads/road-system.ts';
import { createTestDomain, createTestGameData, createTestSimulation } from '../helpers/game.ts';

const data = createTestGameData();

describe('M3-02 连通分量与脏区域增量更新', () => {
  it('多连通分量与断路不可达', () => {
    const domain = createTestDomain();
    const world = withCompleteRoads(
      createTestSimulation({ domain }).world,
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 2, y: 0 },
        { x: 0, y: 5 },
        { x: 1, y: 5 },
      ],
      LOCAL_PLAYER_HAND_ID,
      data,
    );
    const roads = world.domain!.roads;
    expect(roads.componentCount).toBe(2);
    expect(areRoadsConnected(roads, 10, { x: 0, y: 0 }, { x: 2, y: 0 })).toBe(true);
    expect(areRoadsConnected(roads, 10, { x: 0, y: 0 }, { x: 0, y: 5 })).toBe(false);
    const stale = {
      ...roads,
      cells: roads.cells.filter((cell) => !(cell.x === 1 && cell.y === 0)),
    };
    const broken = updateConnectivity(stale, 10, 10, [{ x: 1, y: 0 }]);
    const withoutCenter = computeRoadConnectivity(
      10,
      10,
      roads.cells.filter((cell) => !(cell.x === 1 && cell.y === 0)),
    );
    expect(broken.componentCount).toBe(withoutCenter.componentCount);
    expect(broken.components).toEqual(withoutCenter.components);
    expect(areRoadsConnected(broken, 10, { x: 0, y: 0 }, { x: 2, y: 0 })).toBe(false);
  });

  it('拆路触发连通变化，增量结果与全量一致（含桥接合并）', () => {
    const domain = createTestDomain();
    const world = withCompleteRoads(
      createTestSimulation({ domain }).world,
      [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
        { x: 4, y: 4 },
        { x: 5, y: 4 },
      ],
      LOCAL_PLAYER_HAND_ID,
      data,
    );
    const roads = world.domain!.roads;
    const bridge = [
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 3, y: 3 },
      { x: 3, y: 4 },
    ];
    const withBridge = withCompleteRoads(world, bridge, LOCAL_PLAYER_HAND_ID, data);
    // 模拟「道路格已新增、连通缓存尚未刷新」的脏状态，再做增量更新。
    const stale = {
      ...withBridge.domain!.roads,
      components: roads.components,
      componentCount: roads.componentCount,
    };
    const merged = updateConnectivity(stale, 10, 10, bridge);
    expect(merged.components).toEqual(withBridge.domain!.roads.components);
    expect(areRoadsConnected(withBridge.domain!.roads, 10, { x: 1, y: 1 }, { x: 4, y: 4 })).toBe(
      true,
    );
  });
});
