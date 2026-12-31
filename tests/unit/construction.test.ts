import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { placeBuilding } from '../../src/core/buildings/building-system.ts';
import { transitionConstruction } from '../../src/core/construction/construction-state.ts';
import {
  createConstructionSystem,
  cancelConstruction,
} from '../../src/core/construction/construction-system.ts';
import {
  deliverMaterials,
  materialsComplete,
  remainingMaterials,
} from '../../src/core/construction/material-reservation.ts';
import { getStockQuantity, totalStock } from '../../src/core/inventory/inventory.ts';
import { removeRoad, withCompleteRoads } from '../../src/core/roads/road-system.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import { createSettlementWorld, createTestGameData, quantityOfWorld } from '../helpers/game.ts';

const data = createTestGameData();
const context = (tick = 1): SystemContext => ({
  tick,
  events: [],
  acceptedCommands: [],
  rejections: [],
  drawRandom: () => 0,
});

describe('M3-04 施工状态机、停工原因与取消返还', () => {
  it('地基→待料→施工→完成，不依赖搬运工/建筑工实体', () => {
    let world = createSettlementWorld();
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    expect(placed.reason).toBeNull();
    world = placed.world;
    const id = placed.buildingId!;
    const buildingAt = () => world.domain!.buildings.find((building) => building.id === id)!;

    const system = createConstructionSystem(data);
    const ctx = context();
    world = system.handleTick(world, ctx);
    expect(buildingAt().status).toBe('waiting_materials');
    expect(buildingAt().stallReason).toBe('no_materials');
    expect(
      ctx.events.some((event) => event.type === 'world_notice' && event.code === 'no_materials'),
    ).toBe(true);

    expect(remainingMaterials(buildingAt(), data)).toEqual([
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ]);
    const plank = deliverMaterials(world, id, 'base:plank', 4, data);
    expect(plank.reason).toBeNull();
    world = plank.world;
    expect(deliverMaterials(world, id, 'base:plank', 1, data).reason).toBe('invalid_quantity');
    const stone = deliverMaterials(world, id, 'base:stone', 3, data);
    expect(stone.reason).toBeNull();
    world = stone.world;
    expect(materialsComplete(buildingAt(), data)).toBe(true);

    for (let tick = 2; tick <= data.buildings.get('base:sawmill')!.buildTicks + 1; tick += 1) {
      world = system.handleTick(world, context(tick));
    }
    expect(buildingAt().status).toBe('complete');
    expect(buildingAt().progress).toBe(buildingAt().requiredTicks);
    expect(buildingAt().delivered).toEqual([]);
  });

  it('断路与缺工给出可读停工原因，恢复后继续推进', () => {
    let world = createSettlementWorld();
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const id = placed.buildingId!;
    const delivered = deliverMaterials(world, id, 'base:plank', 4, data);
    world = deliverMaterials(delivered.world, id, 'base:stone', 3, data).world;
    const system = createConstructionSystem(data);

    // 拆断入口道路 → no_road
    const removed = removeRoad(world, 3, 4);
    world = removed.world;
    world = system.handleTick(world, context(1));
    expect(world.domain!.buildings.find((b) => b.id === id)?.stallReason).toBe('no_road');

    // 恢复道路 → constructing
    world = withCompleteRoads(world, [{ x: 3, y: 4 }], LOCAL_PLAYER_HAND_ID, data);
    world = system.handleTick(world, context(2));
    expect(world.domain!.buildings.find((b) => b.id === id)?.status).toBe('constructing');

    const building = world.domain!.buildings.find((b) => b.id === id)!;
    expect(
      transitionConstruction(building, {
        materialsComplete: true,
        roadConnected: true,
        workerAvailable: false,
      }).stallReason,
    ).toBe('no_worker');
  });

  it('取消施工释放预留并返还已送达材料；完工后拒绝取消', () => {
    let world = createSettlementWorld();
    const stockBefore = totalStock(world, LOCAL_PLAYER_HAND_ID);
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const id = placed.buildingId!;
    world = deliverMaterials(world, id, 'base:plank', 4, data).world;
    expect(totalStock(world, LOCAL_PLAYER_HAND_ID)).toBe(stockBefore - 4);
    const cancelled = cancelConstruction(world, id, LOCAL_PLAYER_HAND_ID);
    expect(cancelled.reason).toBeNull();
    expect(cancelled.world.domain!.buildings.some((b) => b.id === id)).toBe(false);
    expect(totalStock(cancelled.world, LOCAL_PLAYER_HAND_ID)).toBe(stockBefore);
    expect(getStockQuantity(cancelled.world, LOCAL_PLAYER_HAND_ID, 'base:plank')).toBe(
      quantityOfWorld(world, 'base:plank') + 4,
    );
    expect(cancelConstruction(cancelled.world, id, LOCAL_PLAYER_HAND_ID).reason).toBe(
      'unknown_entity',
    );
  });
});

describe('M3-04 施工取消满仓原因与施工侧不停工（Issue #142）', () => {
  it('仓库满时取消施工返回独立 refund_warehouse_full 原因且不删除建筑', () => {
    let world = createSettlementWorld();
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const id = placed.buildingId!;
    world = deliverMaterials(world, id, 'base:plank', 4, data).world;
    const used = totalStock(world, LOCAL_PLAYER_HAND_ID);
    world = {
      ...world,
      stock: world.stock.map((entry) =>
        entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:stone'
          ? { ...entry, quantity: entry.quantity + (500 - used) }
          : entry,
      ),
    };
    const cancelled = cancelConstruction(world, id, LOCAL_PLAYER_HAND_ID);
    expect(cancelled.reason).toBe('refund_warehouse_full');
    expect(cancelled.world.domain!.buildings.some((b) => b.id === id)).toBe(true);
  });
});
