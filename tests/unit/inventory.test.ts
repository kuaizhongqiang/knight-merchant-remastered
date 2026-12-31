import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  addGoods,
  canAffordGoods,
  getStockQuantity,
  removeGoods,
  totalStock,
  transferGoods,
} from '../../src/core/inventory/inventory.ts';
import { canAcceptGoods, depositWithLimit } from '../../src/core/inventory/limits.ts';
import {
  warehouseCapacity,
  warehouseFree,
  warehouseUsed,
} from '../../src/core/inventory/warehouse.ts';
import { createTestSimulation } from '../helpers/game.ts';

describe('M3-05 仓库、库存与上限（Q-20=C 金币占 500 容量）', () => {
  it('按阵营隔离、拒绝负数与超容量整批入仓', () => {
    const world = createTestSimulation().world;
    expect(warehouseCapacity()).toBe(500);
    expect(warehouseUsed(world, LOCAL_PLAYER_HAND_ID)).toBe(340);
    expect(warehouseFree(world, LOCAL_PLAYER_HAND_ID)).toBe(160);
    expect(getStockQuantity(world, AI_HAND_ID, 'base:gold')).toBe(0);

    expect(addGoods(world, LOCAL_PLAYER_HAND_ID, 'base:wood', -1, 500).reason).toBe(
      'invalid_quantity',
    );
    expect(addGoods(world, LOCAL_PLAYER_HAND_ID, 'base:wood', 161, 500).reason).toBe(
      'warehouse_full',
    );
    const gold = addGoods(world, LOCAL_PLAYER_HAND_ID, 'base:gold', 160, 500);
    expect(gold.reason).toBeNull();
    expect(totalStock(gold.world, LOCAL_PLAYER_HAND_ID)).toBe(500);
    expect(
      canAcceptGoods(gold.world, LOCAL_PLAYER_HAND_ID, [{ goodId: 'base:gold', quantity: 1 }]),
    ).toBe(false);
    expect(depositWithLimit(gold.world, LOCAL_PLAYER_HAND_ID, 'base:gold', 1).reason).toBe(
      'warehouse_full',
    );
  });

  it('库存不足拒绝扣减，锁定下限保护正常消耗', () => {
    const world = createTestSimulation().world;
    expect(removeGoods(world, LOCAL_PLAYER_HAND_ID, 'base:gold', 21).reason).toBe('no_stock');
    expect(
      canAffordGoods(world, LOCAL_PLAYER_HAND_ID, [{ goodId: 'base:gold', quantity: 21 }]),
    ).toBe(false);
    const locked = {
      ...world,
      stock: world.stock.map((entry) =>
        entry.goodId === 'base:gold' ? { ...entry, locked: true, lockedQuantity: 15 } : entry,
      ),
    };
    expect(removeGoods(locked, LOCAL_PLAYER_HAND_ID, 'base:gold', 6).reason).toBe('stock_locked');
    const lowered = removeGoods(locked, LOCAL_PLAYER_HAND_ID, 'base:gold', 5);
    expect(lowered.reason).toBeNull();
    expect(getStockQuantity(lowered.world, LOCAL_PLAYER_HAND_ID, 'base:gold')).toBe(15);
    expect(removeGoods(lowered.world, LOCAL_PLAYER_HAND_ID, 'base:gold', 1).reason).toBe(
      'stock_locked',
    );
    expect(addGoods(locked, LOCAL_PLAYER_HAND_ID, 'base:gold', 10, 500).reason).toBeNull();
    expect(
      transferGoods(world, LOCAL_PLAYER_HAND_ID, [{ goodId: 'base:wood', quantity: 10 }], 500)
        .reason,
    ).toBeNull();
  });
});
