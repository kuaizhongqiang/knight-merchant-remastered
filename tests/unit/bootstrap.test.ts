import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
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

describe('M6/M7 评审修复：修改器连点累积与终局冻结（Issue #155/#158）', () => {
  it('暂停与快速连点下增减累积生效、不越界，锁定切换基于排队后的目标状态', () => {
    const app = createBootstrap({
      storage: null,
      throttleMs: 0,
      mode: 'mission',
      aiEnabled: false,
    });
    const wood = () =>
      app
        .snapshot()
        .stock.find(
          (entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood',
        );
    expect(wood()?.quantity).toBe(12);
    app.toggleCheatMode(true);
    app.advance(100);
    expect(app.snapshot().cheatModeEnabled).toBe(true);

    app.adjustCheatStock('base:wood', 1);
    app.adjustCheatStock('base:wood', 1);
    app.adjustCheatStock('base:wood', 1);
    app.advance(100);
    expect(wood()?.quantity).toBe(15);

    app.setSpeed(0);
    for (let index = 0; index < 5; index += 1) app.adjustCheatStock('base:wood', 1);
    // 暂停时连续切换两次应回到未锁定状态（第二次读取第一次排队后的目标状态）。
    app.toggleCheatStockLock('base:wood');
    app.toggleCheatStockLock('base:wood');
    app.setSpeed(1);
    app.advance(100);
    expect(wood()?.quantity).toBe(20);
    expect(wood()?.locked).not.toBe(true);

    app.toggleCheatStockLock('base:wood');
    app.advance(100);
    expect(wood()?.locked).toBe(true);
    expect(wood()?.lockedQuantity).toBe(20);

    app.adjustCheatStock('base:wood', -1000);
    app.advance(100);
    expect(wood()?.quantity).toBe(0);
    app.dispose();
  });

  it('对局结束后 advance 不再推进 tick，修改器与普通命令均按 MATCH_FINISHED 被拒且状态不变', () => {
    const app = createBootstrap({
      storage: null,
      throttleMs: 0,
      mode: 'versus',
      aiEnabled: false,
    });
    app.toggleCheatMode(true);
    app.advance(100);
    expect(app.snapshot().cheatModeEnabled).toBe(true);
    app.resign();
    app.advance(100);
    expect(app.snapshot().mode?.victory.finished).toBe(true);
    const frozenTick = app.snapshot().tick;
    const frozenHash = app.snapshot().stateHash;
    const frozenWood = app
      .snapshot()
      .stock.find(
        (entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood',
      )?.quantity;

    app.applyCheatStock('base:wood', 777);
    app.placeRoad(2, 5);
    app.advance(200);
    expect(app.snapshot().tick).toBe(frozenTick);
    expect(app.snapshot().stateHash).toBe(frozenHash);
    expect(
      app
        .snapshot()
        .stock.find(
          (entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood',
        )?.quantity,
    ).toBe(frozenWood);
    const rejections = app.snapshot().events.filter((event) => event.type === 'command_rejected');
    expect(
      rejections.some(
        (event) =>
          event.type === 'command_rejected' &&
          event.rejection.type === 'CHEAT_SET_STOCK' &&
          event.rejection.reason === 'MATCH_FINISHED',
      ),
    ).toBe(true);
    expect(
      rejections.some(
        (event) =>
          event.type === 'command_rejected' &&
          event.rejection.type === 'PLACE_ROAD' &&
          event.rejection.reason === 'MATCH_FINISHED',
      ),
    ).toBe(true);

    app.restart();
    expect(app.snapshot().mode?.victory.finished).toBe(false);
    expect(app.snapshot().tick).toBe(0);
    app.dispose();
  });
});

describe('M7 评审修复：任务模式控制器认输（Issue #157）', () => {
  it('任务模式下 resign() 经权威队列拒绝并给出拒绝事件，任务状态不变', () => {
    const app = createBootstrap({
      storage: null,
      throttleMs: 0,
      mode: 'mission',
      aiEnabled: false,
    });
    app.resign();
    app.advance(100);
    expect(app.snapshot().mode?.victory.finished).toBe(false);
    expect(app.snapshot().mode?.victory.outcome).toBe('playing');
    expect(
      app
        .snapshot()
        .events.some(
          (event) =>
            event.type === 'command_rejected' &&
            event.rejection.type === 'RESIGN' &&
            event.rejection.reason === 'RESIGN_NOT_ALLOWED',
        ),
    ).toBe(true);
    expect(app.snapshot().alerts.some((alert) => alert.severity === 'error')).toBe(true);
    app.dispose();
  });
});

describe('M6/M7 最终复审修复：AI 指挥官记忆存读档（Issue #159）', () => {
  it('bootstrap 存档携带 AI 记忆，load 恢复后与不中断运行的哈希和通知计数一致', () => {
    const storageA = createMemoryStorageAdapter();
    const appA = createBootstrap({ storage: storageA, throttleMs: 0, mode: 'versus' });
    // 玩家在 AI 不可见的迷雾内放置两条未连通道路：占据 AI 前两个首选工地但不进入其观察。
    appA.placeRoad(11, 1);
    appA.placeRoad(12, 1);
    for (let index = 0; index < 20; index += 1) appA.advance(50);
    expect(appA.snapshot().tick).toBe(20);
    appA.save();
    const saved = storageA.load();
    expect(saved?.ai?.handId).toBe(AI_HAND_ID);
    expect(saved?.ai?.blockedSites).toEqual(['11:1']);
    expect(saved?.ai?.pendingPlacement).not.toBeNull();

    const appB = createBootstrap({ storage: null, throttleMs: 0, mode: 'versus' });
    appB.placeRoad(11, 1);
    appB.placeRoad(12, 1);
    for (let index = 0; index < 20; index += 1) appB.advance(50);

    appA.load();
    expect(appA.saveStatus()).toBe('ui.hud.save_status_loaded');
    for (let index = 0; index < 20; index += 1) {
      appA.advance(50);
      appB.advance(50);
    }
    expect(appA.snapshot().tick).toBe(40);
    expect(appA.snapshot().stateHash).toBe(appB.snapshot().stateHash);
    const occupancyConflicts = (app: ReturnType<typeof createBootstrap>): ReadonlyArray<unknown> =>
      app
        .snapshot()
        .events.filter(
          (event) =>
            event.type === 'world_notice' &&
            event.code === 'occupancy_conflict' &&
            event.handId === AI_HAND_ID,
        );
    expect(occupancyConflicts(appA)).toHaveLength(occupancyConflicts(appB).length);
    expect(occupancyConflicts(appA)).toHaveLength(2);
    expect(appA.snapshot().alerts.map((alert) => alert.messageKey)).toEqual(
      appB.snapshot().alerts.map((alert) => alert.messageKey),
    );
    appA.dispose();
    appB.dispose();
  });
});
