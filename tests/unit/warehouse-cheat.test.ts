import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  buildSnapshot,
  createSimulation,
  getStockQuantity,
  lockedFloor,
  MAX_STOCK_QUANTITY,
  removeGoods,
  addGoods,
  setStockLocked,
  setStockQuantity,
  adjustStockQuantity,
} from '../../src/core/index.ts';

const baseWorld = () =>
  createSimulation({
    seed: 3,
    initialStock: [
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 10, locked: false },
      { handId: AI_HAND_ID, goodId: 'base:wood', quantity: 4, locked: false },
    ],
  }).world;

const cheat = (commandId: number, enabled: boolean): Command => ({
  commandId,
  handId: LOCAL_PLAYER_HAND_ID,
  type: 'SYSTEM_SET_CHEAT_MODE',
  payload: { enabled },
});

const lock = (commandId: number, locked: boolean): Command => ({
  commandId,
  handId: LOCAL_PLAYER_HAND_ID,
  type: 'CHEAT_LOCK_STOCK',
  payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', locked },
});

describe('M6-02 仓库数量增减与锁定（Q-17b=A：锁定=下限）', () => {
  it('直接设置/增减并拒绝负数、非整数与超上限数量', () => {
    const world = baseWorld();
    const set = setStockQuantity(world, LOCAL_PLAYER_HAND_ID, 'base:wood', 25);
    expect(set.reason).toBeNull();
    expect(getStockQuantity(set.world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(25);

    const raised = adjustStockQuantity(set.world, LOCAL_PLAYER_HAND_ID, 'base:wood', 5);
    expect(raised.reason).toBeNull();
    expect(getStockQuantity(raised.world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(30);

    const lowered = adjustStockQuantity(raised.world, LOCAL_PLAYER_HAND_ID, 'base:wood', -10);
    expect(getStockQuantity(lowered.world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(20);

    for (const bad of [-1, 1.5, MAX_STOCK_QUANTITY + 1]) {
      expect(setStockQuantity(world, LOCAL_PLAYER_HAND_ID, 'base:wood', bad).reason).toBe(
        'invalid_quantity',
      );
    }
    expect(adjustStockQuantity(world, LOCAL_PLAYER_HAND_ID, 'base:wood', -11).reason).toBe(
      'invalid_quantity',
    );
    expect(adjustStockQuantity(world, LOCAL_PLAYER_HAND_ID, 'base:wood', 1e12).reason).toBe(
      'invalid_quantity',
    );
  });

  it('锁定=下限：正常消耗不得低于锁定值，入仓可增加，解锁恢复', () => {
    let world = baseWorld();
    world = setStockLocked(world, LOCAL_PLAYER_HAND_ID, 'base:wood', true).world;
    expect(lockedFloor(world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(10);

    const blocked = removeGoods(world, LOCAL_PLAYER_HAND_ID, 'base:wood', 1);
    expect(blocked.reason).toBe('stock_locked');
    expect(getStockQuantity(blocked.world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(10);

    const added = addGoods(world, LOCAL_PLAYER_HAND_ID, 'base:wood', 5, 500);
    expect(added.reason).toBeNull();
    expect(getStockQuantity(added.world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(15);
    expect(lockedFloor(added.world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(10);

    const consumed = removeGoods(added.world, LOCAL_PLAYER_HAND_ID, 'base:wood', 5);
    expect(consumed.reason).toBeNull();
    expect(getStockQuantity(consumed.world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(10);
    expect(removeGoods(consumed.world, LOCAL_PLAYER_HAND_ID, 'base:wood', 1).reason).toBe(
      'stock_locked',
    );

    const unlocked = setStockLocked(consumed.world, LOCAL_PLAYER_HAND_ID, 'base:wood', false).world;
    expect(lockedFloor(unlocked, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(0);
    const afterUnlock = removeGoods(unlocked, LOCAL_PLAYER_HAND_ID, 'base:wood', 10);
    expect(afterUnlock.reason).toBeNull();
    expect(getStockQuantity(afterUnlock.world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(0);
  });

  it('修改器命令可直接改锁定数量并同步下限，且按阵营隔离', () => {
    let world = baseWorld();
    world = setStockLocked(world, LOCAL_PLAYER_HAND_ID, 'base:wood', true).world;
    const changed = setStockQuantity(world, LOCAL_PLAYER_HAND_ID, 'base:wood', 3);
    expect(changed.reason).toBeNull();
    expect(getStockQuantity(changed.world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(3);
    expect(lockedFloor(changed.world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(3);
    expect(removeGoods(changed.world, LOCAL_PLAYER_HAND_ID, 'base:wood', 1).reason).toBe(
      'stock_locked',
    );
    // 其他阵营不受影响
    expect(getStockQuantity(changed.world, AI_HAND_ID, 'base:wood')).toBe(4);
    expect(lockedFloor(changed.world, AI_HAND_ID, 'base:wood')).toBe(0);
  });

  it('锁定状态通过快照暴露，命令经队列在 tick 边界生效', () => {
    let simulation = createSimulation({
      seed: 5,
      knownGoods: ['base:wood'],
      initialStock: [
        { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 10, locked: false },
      ],
    })
      .submit(cheat(1, true))
      .submit({
        commandId: 2,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'CHEAT_SET_STOCK',
        payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 8 },
      })
      .submit(lock(3, true));
    expect(buildSnapshot(simulation).stock[0]).not.toHaveProperty('locked');
    simulation = simulation.step();
    const snapshot = buildSnapshot(simulation);
    expect(snapshot.stock).toEqual([
      {
        handId: LOCAL_PLAYER_HAND_ID,
        goodId: 'base:wood',
        quantity: 8,
        locked: true,
        lockedQuantity: 8,
      },
    ]);
    expect(simulation.world.stock[0]).toMatchObject({ locked: true, lockedQuantity: 8 });
  });
});
