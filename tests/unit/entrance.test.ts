import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { entrancePoint, isEntranceConnected } from '../../src/core/buildings/entrance.ts';
import { updateConnectivity } from '../../src/core/roads/connectivity.ts';
import {
  createSettlementWorld,
  createTestDomain,
  createTestGameData,
  createTestSimulation,
} from '../helpers/game.ts';

const data = createTestGameData();

describe('M3-03 建筑入口与道路邻接', () => {
  it('入口未接路或断路时阻断', () => {
    const world = createTestSimulation({ domain: createTestDomain() }).world;
    const isolated = { x: 4, y: 4, entrance: { x: 4, y: 4 }, handId: LOCAL_PLAYER_HAND_ID };
    expect(entrancePoint(isolated)).toEqual({ x: 4, y: 4 });
    expect(isEntranceConnected(world, isolated, data)).toBe(false);
  });

  it('入口接入仓库同一路网时通过，拆断后阻断', () => {
    const settlement = createSettlementWorld();
    const candidate = { entrance: { x: 5, y: 4 }, handId: LOCAL_PLAYER_HAND_ID };
    expect(isEntranceConnected(settlement, candidate, data)).toBe(true);
    const isolatedRoad = { entrance: { x: 9, y: 4 }, handId: LOCAL_PLAYER_HAND_ID };
    expect(isEntranceConnected(settlement, isolatedRoad, data)).toBe(false);

    const brokenCells = settlement.domain!.roads.cells.filter(
      (cell) => !(cell.x === 3 && cell.y === 4),
    );
    const broken = {
      ...settlement,
      domain: {
        ...settlement.domain!,
        roads: updateConnectivity(
          { ...settlement.domain!.roads, cells: brokenCells },
          settlement.domain!.map.width,
          settlement.domain!.map.height,
          [{ x: 3, y: 4 }],
        ),
      },
    };
    expect(isEntranceConnected(broken, candidate, data)).toBe(false);
  });
});
