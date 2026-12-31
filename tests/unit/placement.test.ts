import { describe, expect, it } from 'vitest';
import type { ContentId } from '../../src/contracts/ids.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { overlaps, validatePlacement } from '../../src/core/buildings/placement.ts';
import { createTestDomain, createTestGameData, createTestSimulation } from '../helpers/game.ts';

const data = createTestGameData();

describe('M3-03 建筑占地校验', () => {
  it('占地重叠与越界均被拒绝', () => {
    const world = createTestSimulation({ domain: createTestDomain() }).world;
    const placed = { x: 2, y: 2, width: 2, height: 2 };
    expect(overlaps(placed, { x: 3, y: 3, width: 1, height: 1 })).toBe(true);
    expect(overlaps(placed, { x: 4, y: 2, width: 1, height: 1 })).toBe(false);
    expect(validatePlacement(world, 'base:warehouse', 9, 9, data)).toBe('out_of_bounds');
    expect(validatePlacement(world, 'base:unknown', 2, 2, data)).toBe('unknown_building');
    expect(validatePlacement(world, 'base:warehouse', 2, 2, data)).toBeNull();
  });

  it('已完工道路与已有建筑占地冲突被拒绝', () => {
    const world = createTestSimulation({ domain: createTestDomain() }).world;
    const withBuilding = {
      ...world,
      domain: {
        ...world.domain!,
        buildings: [
          {
            id: 1,
            buildingId: 'base:warehouse' as ContentId,
            handId: LOCAL_PLAYER_HAND_ID,
            x: 2,
            y: 2,
            width: 2,
            height: 2,
            entrance: { x: 2, y: 4 },
            status: 'complete' as const,
            requiredTicks: 0,
            progress: 0,
            delivered: [],
            stallReason: null,
            productionProgress: 0,
            inputStock: [],
            outputStock: [],
            foodStock: 0,
            foodCapacity: 0,
          },
        ],
      },
    };
    expect(validatePlacement(withBuilding, 'base:warehouse', 3, 3, data)).toBe(
      'occupancy_conflict',
    );
    expect(validatePlacement(withBuilding, 'base:warehouse', 5, 5, data)).toBeNull();
  });
});
