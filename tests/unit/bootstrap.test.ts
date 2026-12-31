import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createBootstrap, MAX_CATCH_UP_TICKS } from '../../src/app/bootstrap.ts';
import { createMemoryStorageAdapter } from '../../src/app/storage.ts';

describe('应用组合根', () => {
  it('提交命令只入队，拒绝告警由时钟驱动的 tick 产生', () => {
    const app = createBootstrap({ storage: createMemoryStorageAdapter() });
    expect(app.snapshot().alerts).toEqual([]);
    app.applyCheatStock('base:wood', 99);
    // Paused clock: command stays pending, no tick advances.
    expect(app.snapshot().alerts).toEqual([]);
    app.advance(50);
    expect(app.snapshot().alerts).toHaveLength(1);
    expect(app.snapshot().alerts[0]?.messageKey).toBe('alert.command_rejected');
    expect(app.snapshot().alerts[0]?.severity).toBe('error');
    app.dispose();
  });

  it('暂停时连续下命令不推进世界，启用开关后可修改库存并存档往返恢复', () => {
    const storage = createMemoryStorageAdapter();
    const app = createBootstrap({ storage });
    const startTick = app.snapshot().tick;
    app.toggleCheatMode(true);
    app.applyCheatStock('base:wood', 42);
    expect(app.snapshot().tick).toBe(startTick);
    app.advance(50);
    expect(app.snapshot().cheatModeEnabled).toBe(true);
    expect(
      app
        .snapshot()
        .stock.find(
          (entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood',
        )?.quantity,
    ).toBe(42);
    app.save();
    app.applyCheatStock('base:wood', 7);
    app.advance(50);
    app.load();
    expect(
      app
        .snapshot()
        .stock.find(
          (entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood',
        )?.quantity,
    ).toBe(42);
    expect(app.snapshot().cheatModeEnabled).toBe(true);
    expect(app.snapshot().hands.some((hand) => hand.id === LOCAL_PLAYER_HAND_ID)).toBe(true);
    app.dispose();
  });

  it('从内容包加载地图开局库存，追帧有单帧上限且损坏存档不中断', () => {
    const storage = createMemoryStorageAdapter();
    const app = createBootstrap({ storage });
    expect(app.map().mapId).toBe('versus-01');
    const expectedStock = [...app.map().startingStock]
      .map((entry) => ({
        handId: entry.handId,
        goodId: entry.goodId,
        quantity: entry.quantity,
      }))
      .sort((left, right) =>
        left.handId !== right.handId
          ? left.handId < right.handId
            ? -1
            : 1
          : left.goodId < right.goodId
            ? -1
            : left.goodId > right.goodId
              ? 1
              : 0,
      );
    expect(app.snapshot().stock).toEqual(expectedStock);
    app.advance(60_000);
    expect(app.snapshot().tick).toBe(MAX_CATCH_UP_TICKS);
    storage.save({ bad: true } as never);
    const tickBefore = app.snapshot().tick;
    app.load();
    expect(app.snapshot().tick).toBe(tickBefore);
    expect(app.saveStatus()).toBe('ui.hud.save_status_invalid');
    app.dispose();
  });
});
describe('第二轮复审修复（N1/N2/N5）', () => {
  it('暂停时下命令给出排队反馈，取消选择不写 NOOP', () => {
    const app = createBootstrap({ storage: createMemoryStorageAdapter() });
    app.setSpeed(0);
    app.cancelSelection();
    expect(app.snapshot().pendingCommands).toBe(0);
    app.toggleCheatMode(true);
    app.applyCheatStock('base:wood', 33);
    expect(app.snapshot().pendingCommands).toBe(2);
    app.advance(50);
    expect(app.snapshot().pendingCommands).toBe(2);
    app.setSpeed(1);
    app.advance(50);
    expect(app.snapshot().pendingCommands).toBe(0);
    expect(
      app
        .snapshot()
        .stock.find(
          (entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood',
        )?.quantity,
    ).toBe(33);
    app.dispose();
  });

  it('读档后仍以内容注册表校验货物：未知货物被拒且与不中断运行哈希一致', () => {
    const storage = createMemoryStorageAdapter();
    const app = createBootstrap({ storage });
    const badGood = {
      commandId: 99,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK' as const,
      payload: {
        targetHandId: LOCAL_PLAYER_HAND_ID,
        goodId: 'base:no_such_good' as const,
        quantity: 5,
      },
    };
    app.setSpeed(0);
    app.toggleCheatMode(true);
    app.submit(badGood);
    app.setSpeed(1);
    for (let tick = 0; tick < 3; tick += 1) app.advance(50);
    expect(app.snapshot().alerts).toHaveLength(1);
    expect(app.snapshot().stock.some((entry) => entry.goodId === 'base:no_such_good')).toBe(false);
    const hashBefore = app.snapshot().stateHash;
    app.save();
    app.load();
    expect(app.saveStatus()).toBe('ui.hud.save_status_loaded');
    expect(app.snapshot().stateHash).toBe(hashBefore);
    app.submit(badGood);
    for (let tick = 0; tick < 3; tick += 1) app.advance(50);
    expect(app.snapshot().stock.some((entry) => entry.goodId === 'base:no_such_good')).toBe(false);
    expect(app.snapshot().alerts.length).toBeGreaterThanOrEqual(1);
    app.dispose();
  });
});
