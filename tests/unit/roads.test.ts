import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  computeAllRoadMasks,
  computeRoadMask,
  ROAD_E,
  ROAD_N,
  ROAD_S,
  ROAD_W,
} from '../../src/core/roads/autotile.ts';
import { areRoadsConnected, getComponentAt } from '../../src/core/roads/connectivity.ts';
import { getRoadCell, roadNeighbors } from '../../src/core/roads/road-graph.ts';
import {
  advanceRoadConstruction,
  completeRoad,
  planRoad,
  removeRoad,
  startRoadConstruction,
  withCompleteRoads,
} from '../../src/core/roads/road-system.ts';
import {
  createTestDomain,
  createTestGameData,
  createTestSimulation,
  quantityOfWorld,
} from '../helpers/game.ts';

const data = createTestGameData();

describe('M3-02 道路图、4 向自动拼接与规划施工', () => {
  it('只有 4 向连接，斜向不直连', () => {
    const domain = createTestDomain();
    const world = withCompleteRoads(
      createTestSimulation({ domain }).world,
      [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 2, y: 2 },
        { x: 3, y: 2 },
      ],
      LOCAL_PLAYER_HAND_ID,
      data,
    );
    const roads = world.domain!.roads;
    expect(roadNeighbors(roads, 1, 1).map((cell) => `${cell.x}:${cell.y}`)).toEqual(['2:1']);
    expect(roadNeighbors(roads, 2, 1).map((cell) => `${cell.x}:${cell.y}`)).toEqual(['1:1', '2:2']);
    expect(computeRoadMask(2, 1, roads.cells)).toBe(ROAD_W | ROAD_S);
    expect(computeRoadMask(2, 2, roads.cells)).toBe(ROAD_N | ROAD_E);
    expect(computeRoadMask(0, 0, roads.cells)).toBe(0);
    expect(getComponentAt(roads, domain.map.width, 1, 1)).toBe(
      getComponentAt(roads, domain.map.width, 3, 2),
    );
    expect(computeAllRoadMasks(domain.map, roads.cells)).toHaveLength(100);
  });

  it('Q-23=A 规划→施工中→完工，完工前不可通行且不并入连通分量', () => {
    const domain = createTestDomain();
    let world = createTestSimulation({ domain }).world;
    const stoneBefore = quantityOfWorld(world, 'base:stone');
    const planned = planRoad(world, 2, 2, LOCAL_PLAYER_HAND_ID, data);
    expect(planned.reason).toBeNull();
    world = planned.world;
    expect(quantityOfWorld(world, 'base:stone')).toBe(stoneBefore - 1);
    expect(getRoadCell(world.domain!.roads, 2, 2)?.status).toBe('planned');
    expect(getRoadCell(world.domain!.roads, 2, 2)?.materials).toEqual([
      { goodId: 'base:stone', quantity: 1 },
    ]);
    expect(areRoadsConnected(world.domain!.roads, 10, { x: 2, y: 2 }, { x: 2, y: 2 })).toBe(false);

    world = startRoadConstruction(world, 2, 2);
    expect(getRoadCell(world.domain!.roads, 2, 2)?.status).toBe('under_construction');
    world = advanceRoadConstruction(world, 2, 2, 1);
    expect(getRoadCell(world.domain!.roads, 2, 2)?.progress).toBe(1);
    expect(getComponentAt(world.domain!.roads, 10, 2, 2)).toBe(-1);

    world = advanceRoadConstruction(world, 2, 2, data.roadTicks);
    expect(getRoadCell(world.domain!.roads, 2, 2)?.status).toBe('complete');
    expect(getRoadCell(world.domain!.roads, 2, 2)?.materials).toEqual([]);
    expect(getComponentAt(world.domain!.roads, 10, 2, 2)).toBe(0);

    const removed = removeRoad(world, 2, 2);
    expect(removed.reason).toBeNull();
    expect(getComponentAt(removed.world.domain!.roads, 10, 2, 2)).toBe(-1);
    expect(quantityOfWorld(removed.world, 'base:stone')).toBe(stoneBefore - 1);
  });

  it('取消未完工道路原样返还材料，重复规划与越界被拒绝', () => {
    const world = createTestSimulation({ domain: createTestDomain() }).world;
    const planned = planRoad(world, 3, 3, LOCAL_PLAYER_HAND_ID, data);
    expect(planRoad(planned.world, 3, 3, LOCAL_PLAYER_HAND_ID, data).reason).toBe('already_exists');
    expect(planRoad(world, -1, 3, LOCAL_PLAYER_HAND_ID, data).reason).toBe('out_of_bounds');
    const cancelled = removeRoad(planned.world, 3, 3);
    expect(cancelled.world.domain!.roads.cells).toEqual([]);
    expect(quantityOfWorld(cancelled.world, 'base:stone')).toBe(
      quantityOfWorld(world, 'base:stone'),
    );
    expect(completeRoad(cancelled.world, 3, 3).domain!.roads.cells).toEqual([]);
  });
});
