import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  addGoods,
  removeGoods,
  totalStock,
  transferGoods,
} from '../../src/core/inventory/inventory.ts';
import { createTestSimulation } from '../helpers/game.ts';

describe('M3-05 库存守恒不变量', () => {
  it('任意增删序列后总量等于初始量 + 入仓 - 出仓，且无负库存', () => {
    let world = createTestSimulation().world;
    const initial = totalStock(world, LOCAL_PLAYER_HAND_ID);
    const aiInitial = totalStock(world, AI_HAND_ID);
    let deposited = 0;
    let withdrawn = 0;

    const operations = [
      { add: 12, remove: 0 },
      { add: 0, remove: 15 },
      { add: 30, remove: 0 },
      { add: 0, remove: 40 },
    ];
    for (const operation of operations) {
      if (operation.add > 0) {
        const result = addGoods(world, LOCAL_PLAYER_HAND_ID, 'base:wood', operation.add, 500);
        if (result.reason === null) {
          world = result.world;
          deposited += operation.add;
        }
      }
      if (operation.remove > 0) {
        const result = removeGoods(world, LOCAL_PLAYER_HAND_ID, 'base:wood', operation.remove);
        if (result.reason === null) {
          world = result.world;
          withdrawn += operation.remove;
        }
      }
      for (const entry of world.stock) {
        expect(entry.quantity).toBeGreaterThanOrEqual(0);
        expect(Number.isSafeInteger(entry.quantity)).toBe(true);
      }
      expect(totalStock(world, LOCAL_PLAYER_HAND_ID)).toBe(initial + deposited - withdrawn);
      expect(totalStock(world, AI_HAND_ID)).toBe(aiInitial);
    }

    const transfer = transferGoods(
      world,
      LOCAL_PLAYER_HAND_ID,
      [{ goodId: 'base:plank', quantity: 5 }],
      500,
    );
    expect(transfer.reason).toBeNull();
    expect(totalStock(transfer.world, LOCAL_PLAYER_HAND_ID)).toBe(
      initial + deposited - withdrawn - 5,
    );
  });
});
