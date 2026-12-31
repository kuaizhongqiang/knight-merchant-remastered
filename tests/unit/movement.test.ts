import { describe, expect, it } from 'vitest';
import { createTestDomain, createTestGameData, createTestSimulation } from '../helpers/game.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { withCompleteRoads } from '../../src/core/roads/road-system.ts';
import { findRoadPath, createPathCache } from '../../src/core/units/pathfinding.ts';
import { isNarrowRoad, movementTicksForTile, stepMovement } from '../../src/core/units/movement.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';

const data = createTestGameData();

describe('M3-06 移动、寻路与窄路效率（S4a）', () => {
  it('4 向寻路可达性与缓存失效', () => {
    const world = withCompleteRoads(
      createTestSimulation({ domain: createTestDomain() }).world,
      [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
        { x: 4, y: 1 },
      ],
      LOCAL_PLAYER_HAND_ID,
      data,
    );
    const cache = createPathCache();
    const path = findRoadPath(world.domain!.roads, { x: 1, y: 1 }, { x: 4, y: 1 }, cache);
    expect(path?.map((point) => `${point.x}:${point.y}`)).toEqual(['1:1', '2:1', '3:1', '4:1']);
    expect(findRoadPath(world.domain!.roads, { x: 1, y: 1 }, { x: 4, y: 1 }, cache)).toBe(path);
    expect(findRoadPath(world.domain!.roads, { x: 1, y: 1 }, { x: 9, y: 9 })).toBeNull();

    const broken = {
      ...world.domain!.roads,
      cells: world.domain!.roads.cells.filter((cell) => !(cell.x === 2 && cell.y === 1)),
      version: world.domain!.roads.version + 1,
    };
    expect(findRoadPath(broken, { x: 1, y: 1 }, { x: 4, y: 1 }, cache)).toBeNull();
  });

  it('窄路降低移动效率：单列道路比双列并行道路耗时更多', () => {
    const narrowWorld = withCompleteRoads(
      createTestSimulation({ domain: createTestDomain() }).world,
      [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
      ],
      LOCAL_PLAYER_HAND_ID,
      data,
    );
    const wideWorld = withCompleteRoads(
      createTestSimulation({ domain: createTestDomain() }).world,
      [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
        { x: 1, y: 2 },
        { x: 2, y: 2 },
        { x: 3, y: 2 },
      ],
      LOCAL_PLAYER_HAND_ID,
      data,
    );
    const unit = createUnit(1, 'base:carrier', LOCAL_PLAYER_HAND_ID, 1, 1);
    expect(isNarrowRoad(narrowWorld.domain!.roads, 2, 1)).toBe(true);
    expect(isNarrowRoad(wideWorld.domain!.roads, 2, 1)).toBe(false);
    expect(movementTicksForTile(unit, narrowWorld.domain!.roads, { x: 2, y: 1 }, data)).toBe(3);
    expect(movementTicksForTile(unit, wideWorld.domain!.roads, { x: 2, y: 1 }, data)).toBe(2);

    let moved: { unit: typeof unit; moved: boolean; arrived: boolean } = {
      unit: { ...unit, path: [{ x: 2, y: 1 }], pathIndex: 0, waitTicks: 0 },
      moved: false,
      arrived: false,
    };
    let ticks = 0;
    while (!moved.moved) {
      moved = stepMovement(moved.unit, narrowWorld.domain!.roads, data);
      ticks += 1;
    }
    expect(ticks).toBe(3);
    expect(moved.unit.x).toBe(2);
    expect(moved.unit.y).toBe(1);
  });
});
