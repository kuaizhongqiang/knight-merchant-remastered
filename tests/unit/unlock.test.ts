import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { placeBuilding } from '../../src/core/buildings/building-system.ts';
import { getAvailableBuildings, isBuildingUnlocked } from '../../src/core/buildings/unlock.ts';
import { completeRoad } from '../../src/core/roads/road-system.ts';
import { createSettlementWorld, createTestGameData } from '../helpers/game.ts';

const data = createTestGameData();

describe('M3-03 建筑解锁链（Q-08=B KMR 临时占位，按阵营独立）', () => {
  it('仓库已完工时解锁仓库与锯木厂，兵营仍需学堂', () => {
    const world = createSettlementWorld();
    expect(isBuildingUnlocked(world, 'base:warehouse', LOCAL_PLAYER_HAND_ID, data)).toBe(true);
    expect(isBuildingUnlocked(world, 'base:sawmill', LOCAL_PLAYER_HAND_ID, data)).toBe(true);
    expect(isBuildingUnlocked(world, 'base:barracks', LOCAL_PLAYER_HAND_ID, data)).toBe(false);
    expect(getAvailableBuildings(world, AI_HAND_ID, data)).toEqual(['base:warehouse']);
    expect(getAvailableBuildings(world, LOCAL_PLAYER_HAND_ID, data)).toContain('base:sawmill');
  });

  it('未解锁建筑与无路入口均被放置拒绝', () => {
    const world = createSettlementWorld();
    expect(placeBuilding(world, 'base:barracks', 5, 2, LOCAL_PLAYER_HAND_ID, data).reason).toBe(
      'locked',
    );
    expect(placeBuilding(world, 'base:sawmill', 8, 8, LOCAL_PLAYER_HAND_ID, data).reason).toBe(
      'no_road',
    );
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    expect(placed.reason).toBeNull();
    expect(placed.world.domain!.buildings.find((b) => b.id === placed.buildingId)?.status).toBe(
      'foundation',
    );
    expect(completeRoad(world, 3, 4).domain!.roads.cells).toHaveLength(6);
  });
});
