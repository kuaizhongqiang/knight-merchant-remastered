import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createBootstrap } from '../../src/app/bootstrap.ts';
import { createMemoryStorageAdapter } from '../../src/app/storage.ts';

describe('应用组合根', () => {
  it('提交作弊命令时同步产出拒绝告警，不依赖渲染帧', () => {
    const app = createBootstrap({ storage: createMemoryStorageAdapter() });
    expect(app.snapshot().alerts).toEqual([]);
    app.applyCheatStock('base:wood', 99);
    expect(app.snapshot().alerts).toHaveLength(1);
    expect(app.snapshot().alerts[0]?.messageKey).toBe('alert.command_rejected');
    expect(app.snapshot().alerts[0]?.severity).toBe('error');
    app.dispose();
  });

  it('启用开关后可修改库存，存档往返恢复状态', () => {
    const storage = createMemoryStorageAdapter();
    const app = createBootstrap({ storage });
    app.toggleCheatMode(true);
    expect(app.snapshot().cheatModeEnabled).toBe(true);
    app.applyCheatStock('base:wood', 42);
    expect(app.snapshot().stock.find((entry) => entry.goodId === 'base:wood')?.quantity).toBe(42);
    app.save();
    app.applyCheatStock('base:wood', 7);
    app.load();
    expect(app.snapshot().stock.find((entry) => entry.goodId === 'base:wood')?.quantity).toBe(42);
    expect(app.snapshot().cheatModeEnabled).toBe(true);
    expect(app.snapshot().hands.some((hand) => hand.id === LOCAL_PLAYER_HAND_ID)).toBe(true);
    app.dispose();
  });
});
