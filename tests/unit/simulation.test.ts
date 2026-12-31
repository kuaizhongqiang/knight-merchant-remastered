import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  createSimulation,
  createSlotRegistry,
  registerSystem,
  SYSTEM_SLOTS,
  type WorldState,
} from '../../src/core/index.ts';
import { buildSnapshot } from '../../src/core/snapshot.ts';
import { deserialize, restoreSimulation, serialize } from '../../src/core/save.ts';
import { HASH_INTERVAL_TICKS } from '../../src/core/simulation.ts';
import { hashWorld } from '../../src/core/state-hash.ts';

describe('tick 编排与只读快照', () => {
  it('按固定槽位顺序执行，未注册槽位跳过', () => {
    const calls: string[] = [];
    let registry = createSlotRegistry();
    for (const slot of SYSTEM_SLOTS) {
      registry = registerSystem(registry, slot, () => {
        calls.push(slot);
      });
    }
    const simulation = createSimulation({
      seed: 7,
      enabledSlots: ['command_validation', 'production', 'victory'],
      slotRegistry: registry,
    });
    simulation.step();
    expect(calls).toEqual(['command_validation', 'production', 'victory']);
  });

  it('注册顺序与启用顺序不影响实际执行顺序', () => {
    const calls: string[] = [];
    let registry = createSlotRegistry();
    registry = registerSystem(registry, 'victory', () => calls.push('victory'));
    registry = registerSystem(registry, 'command_validation', () =>
      calls.push('command_validation'),
    );
    registry = registerSystem(registry, 'production', () => calls.push('production'));
    const simulation = createSimulation({
      seed: 7,
      enabledSlots: ['victory', 'production', 'command_validation'],
      slotRegistry: registry,
    });
    simulation.step();
    expect(calls).toEqual(['command_validation', 'production', 'victory']);
  });

  it('实体与库存排序不依赖插入顺序', () => {
    const stock = [
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood' as const, quantity: 2, locked: false },
      { handId: AI_HAND_ID, goodId: 'base:wood' as const, quantity: 1, locked: false },
    ];
    const left = createSimulation({ seed: 3, initialStock: stock });
    const right = createSimulation({ seed: 3, initialStock: [...stock].reverse() });
    expect(left.world.stock).toEqual(right.world.stock);
    expect(buildSnapshot(left).stock).toEqual(buildSnapshot(right).stock);
    expect(left.stateHash).toBe(right.stateHash);
  });

  it('快照不可变且只暴露只读字段', () => {
    const simulation = createSimulation({ seed: 5 });
    const snapshot = buildSnapshot(simulation);
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.hands)).toBe(true);
    expect(Object.isFrozen(snapshot.stock)).toBe(true);
  });

  it('作弊开关切换与作弊命令在 tick 边界生效并写入状态', () => {
    const enable: Command = {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'SYSTEM_SET_CHEAT_MODE',
      payload: { enabled: true },
    };
    const setStock: Command = {
      commandId: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 12 },
    };
    const queued = createSimulation({ seed: 9 }).submit(enable).submit(setStock);
    expect(queued.world.cheatModeEnabled).toBe(false);
    expect(queued.world.stock).toEqual([]);

    const stepped = queued.step();
    expect(stepped.world.tick).toBe(1);
    expect(stepped.world.cheatModeEnabled).toBe(true);
    expect(stepped.world.stock).toEqual([
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 12, locked: false },
    ]);
    expect(buildSnapshot(stepped).stock).toEqual([
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 12 },
    ]);
    expect(stepped.events.map((event) => event.type)).toEqual([
      'cheat_mode_changed',
      'cheat_command_executed',
    ]);
    expect(stepped.audit.map((event) => event.type)).toEqual([
      'cheat_mode_changed',
      'cheat_command_executed',
    ]);
  });

  it('自定义槽位注册表保留默认命令应用器，且 NOOP 与自定义系统同时生效', () => {
    let registry = createSlotRegistry();
    const calls: string[] = [];
    registry = registerSystem(registry, 'production', () => calls.push('custom'));
    const enable: Command = {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'SYSTEM_SET_CHEAT_MODE',
      payload: { enabled: true },
    };
    const setStock: Command = {
      commandId: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 17 },
    };
    const stepped = createSimulation({ seed: 3, slotRegistry: registry })
      .submit(enable)
      .submit(setStock)
      .step();
    expect(calls).toEqual(['custom']);
    expect(stepped.world.stock).toEqual([
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 17, locked: false },
    ]);
  });

  it('审计流独立于 HUD 事件缓冲，长跑不挤掉审计记录', () => {
    let simulation = createSimulation({ seed: 4 });
    simulation = simulation.submit({
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'SYSTEM_SET_CHEAT_MODE',
      payload: { enabled: true },
    });
    simulation = simulation.step();
    for (let tick = 0; tick < 300; tick += 1) simulation = simulation.step();
    expect(simulation.audit.filter((event) => event.type === 'cheat_mode_changed')).toHaveLength(1);
    expect(simulation.audit.some((event) => event.type === 'tick_completed')).toBe(false);
    expect(simulation.events.some((event) => event.type === 'tick_completed')).toBe(false);
    const restored = restoreSimulation(deserialize(JSON.stringify(serialize(simulation))));
    expect(restored.audit.filter((event) => event.type === 'cheat_mode_changed')).toHaveLength(1);
  });

  it('拒绝告警独立于 tick 事件缓冲，不随倍速或暂停过期', () => {
    const bad: Command = {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 1 },
    };
    let simulation = createSimulation({ seed: 8 }).submit(bad);
    simulation = simulation.step();
    expect(buildSnapshot(simulation).alerts).toHaveLength(1);
    for (let tick = 0; tick < 300; tick += 1) simulation = simulation.step();
    expect(buildSnapshot(simulation).alerts).toHaveLength(1);
    expect(simulation.audit.some((event) => event.type === 'tick_completed')).toBe(false);
  });

  it('告警 ID 在事件窗口滚动裁剪时保持稳定', () => {
    let registry = createSlotRegistry();
    registry = registerSystem(registry, 'production', (_world, context) => {
      context.events.push({
        tick: context.tick,
        type: 'world_notice',
        code: 'no_road',
        messageKey: 'alert.no_road',
        handId: LOCAL_PLAYER_HAND_ID,
      });
    });
    let simulation = createSimulation({ seed: 5, slotRegistry: registry });
    for (let tick = 0; tick < 300; tick += 1) simulation = simulation.step();
    const before = buildSnapshot(simulation).alerts.map((alert) => alert.id);
    expect(before).toHaveLength(8);
    simulation = simulation.step();
    const after = buildSnapshot(simulation).alerts.map((alert) => alert.id);
    expect(after.slice(0, -1)).toEqual(before.slice(1));
  });

  it('确定性 PRNG 状态随 tick 推进', () => {
    let registry = createSlotRegistry();
    registry = registerSystem(registry, 'production', (world: WorldState, context) => {
      world.nextEntityId = context.drawRandom() % 1000;
    });
    const first = createSimulation({ seed: 11, slotRegistry: registry }).step().step();
    const second = createSimulation({ seed: 11, slotRegistry: registry }).step().step();
    expect(first.stateHash).toBe(second.stateHash);
    expect(first.world.nextEntityId).toBe(second.world.nextEntityId);
    expect(first.world.rngState.draws).toBe(2);
  });
});
describe('N2/N4 审计与状态哈希', () => {
  it('超过 1024 tick 后早期作弊告警仍在审计流与存档中', () => {
    let simulation = createSimulation({ seed: 21 }).submit({
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'SYSTEM_SET_CHEAT_MODE',
      payload: { enabled: true },
    });
    simulation = simulation.step();
    for (let tick = 0; tick < 1200; tick += 1) simulation = simulation.step();
    expect(simulation.world.tick).toBe(1201);
    expect(simulation.audit.filter((event) => event.type === 'cheat_mode_changed')).toHaveLength(1);
    expect(simulation.audit.some((event) => event.type === 'tick_completed')).toBe(false);
    const restored = restoreSimulation(deserialize(JSON.stringify(serialize(simulation))));
    expect(restored.audit.filter((event) => event.type === 'cheat_mode_changed')).toHaveLength(1);
    expect(restored.stateHash).toBe(simulation.stateHash);
  });

  it('状态哈希每 HASH_INTERVAL_TICKS 个 tick 全量重算且边界结果等于 hashWorld', () => {
    let simulation = createSimulation({ seed: 33 });
    for (let tick = 1; tick <= HASH_INTERVAL_TICKS * 2 + 1; tick += 1) {
      simulation = simulation.step();
      if (tick % HASH_INTERVAL_TICKS === 0) {
        expect(simulation.stateHash, `tick ${tick}`).toBe(hashWorld(simulation.world));
      } else if (tick === 1) {
        expect(simulation.stateHash).toBe(hashWorld(createSimulation({ seed: 33 }).world));
      }
    }
  });
});
