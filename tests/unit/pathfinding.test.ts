import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  createPathCache,
  findRoadPath,
  findRoadPathAvoiding,
} from '../../src/core/units/pathfinding.ts';
import { withCompleteRoads } from '../../src/core/roads/road-system.ts';
import { createTestDomain, createTestGameData, createTestSimulation } from '../helpers/game.ts';

const data = createTestGameData();

describe('M4-04 寻路与缓存失效', () => {
  it('可达/不可达路径与版本化缓存失效', () => {
    const world = withCompleteRoads(
      createTestSimulation({ domain: createTestDomain() }).world,
      [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
        { x: 3, y: 2 },
        { x: 3, y: 3 },
      ],
      LOCAL_PLAYER_HAND_ID,
      data,
    );
    const cache = createPathCache();
    const path = findRoadPath(world.domain!.roads, { x: 1, y: 1 }, { x: 3, y: 3 }, cache);
    expect(path).not.toBeNull();
    expect(findRoadPath(world.domain!.roads, { x: 1, y: 1 }, { x: 5, y: 5 }, cache)).toBeNull();
    const longer = findRoadPathAvoiding(
      world.domain!.roads,
      { x: 1, y: 1 },
      { x: 3, y: 3 },
      new Set(['2:1']),
    );
    expect(longer).toBeNull();
    const intact = findRoadPathAvoiding(
      world.domain!.roads,
      { x: 1, y: 1 },
      { x: 3, y: 3 },
      new Set(['9:9']),
    );
    expect(intact?.length).toBe(path?.length);

    const broken = {
      ...world.domain!.roads,
      cells: world.domain!.roads.cells.filter((cell) => !(cell.x === 2 && cell.y === 1)),
      version: world.domain!.roads.version + 1,
    };
    expect(findRoadPath(broken, { x: 1, y: 1 }, { x: 3, y: 3 }, cache)).toBeNull();
  });
});
