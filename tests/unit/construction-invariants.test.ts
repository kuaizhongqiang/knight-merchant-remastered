import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { placeBuilding } from '../../src/core/buildings/building-system.ts';
import { createConstructionSystem } from '../../src/core/construction/construction-system.ts';
import {
  deliverMaterials,
  reserveConstructionMaterials,
  releaseConstructionReservations,
  requiredMaterials,
} from '../../src/core/construction/material-reservation.ts';
import { totalStock } from '../../src/core/inventory/inventory.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import { createSettlementWorld, createTestGameData } from '../helpers/game.ts';

const data = createTestGameData();

function siteMaterials(world: ReturnType<typeof createSettlementWorld>): number {
  return world.domain!.buildings.reduce(
    (sum, building) => sum + building.delivered.reduce((acc, item) => acc + item.quantity, 0),
    0,
  );
}

describe('M3-04 施工材料守恒不变量', () => {
  it('仓库 + 工地待料 + 在途/预留守恒，无负库存与重复预留', () => {
    let world = createSettlementWorld();
    const initialTotal = totalStock(world, LOCAL_PLAYER_HAND_ID);
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const id = placed.buildingId!;
    const building = world.domain!.buildings.find((b) => b.id === id)!;
    const reserve = reserveConstructionMaterials(world, building, 'base:plank', 4, 'res:1', data);
    expect(reserve.reason).toBeNull();
    expect(
      reserveConstructionMaterials(reserve.world, building, 'base:plank', 1, 'res:2', data).reason,
    ).toBe('no_materials');
    world = releaseConstructionReservations(reserve.world, id);

    expect(totalStock(world, LOCAL_PLAYER_HAND_ID) + siteMaterials(world)).toBe(initialTotal);
    const cost = requiredMaterials(building, data).reduce((sum, item) => sum + item.quantity, 0);
    world = deliverMaterials(world, id, 'base:plank', 4, data).world;
    world = deliverMaterials(world, id, 'base:stone', 3, data).world;
    expect(totalStock(world, LOCAL_PLAYER_HAND_ID) + siteMaterials(world)).toBe(initialTotal);
    expect(siteMaterials(world)).toBe(cost);

    const system = createConstructionSystem(data);
    for (let tick = 1; tick <= data.buildings.get('base:sawmill')!.buildTicks; tick += 1) {
      const context: SystemContext = {
        tick,
        events: [],
        acceptedCommands: [],
        rejections: [],
        drawRandom: () => 0,
      };
      world = system.handleTick(world, context);
      const completed = world.domain!.buildings.find((b) => b.id === id)?.status === 'complete';
      expect(
        totalStock(world, LOCAL_PLAYER_HAND_ID) + siteMaterials(world) + (completed ? cost : 0),
      ).toBe(initialTotal);
      for (const entry of world.stock) expect(entry.quantity).toBeGreaterThanOrEqual(0);
    }
    expect(siteMaterials(world)).toBe(0);
    expect(totalStock(world, LOCAL_PLAYER_HAND_ID)).toBe(initialTotal - cost);
  });
});
