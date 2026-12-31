import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  createSimulation,
  deserialize,
  hashWorld,
  restoreSimulation,
  serialize,
  type Simulation,
} from '../../src/core/index.ts';

const enable = (commandId: number, enabled = true): Command => ({
  commandId,
  handId: LOCAL_PLAYER_HAND_ID,
  type: 'SYSTEM_SET_CHEAT_MODE',
  payload: { enabled },
});

const setStock = (commandId: number, quantity = 10): Command => ({
  commandId,
  handId: LOCAL_PLAYER_HAND_ID,
  type: 'CHEAT_SET_STOCK',
  payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity },
});

const noop = (commandId: number): Command => ({
  commandId,
  handId: LOCAL_PLAYER_HAND_ID,
  type: 'NOOP',
});

function quantity(simulation: Simulation): number {
  return (
    simulation.world.stock.find(
      (entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood',
    )?.quantity ?? 0
  );
}

describe('M6-01 可作弊命令通道（ADR-0006 双条件放行）', () => {
  it('默认关闭时拒绝可作弊命令并记录拒绝与审计事件，状态不变', () => {
    const simulation = createSimulation({ seed: 7, knownGoods: ['base:wood'] })
      .submit(setStock(1, 9))
      .step();
    expect(quantity(simulation)).toBe(0);
    expect(simulation.world.cheatModeEnabled).toBe(false);
    expect(simulation.audit.filter((event) => event.type === 'command_rejected')).toHaveLength(1);
    expect(
      simulation.audit.filter((event) => event.type === 'cheat_command_rejected'),
    ).toHaveLength(1);
    expect(simulation.events.some((event) => event.type === 'command_rejected')).toBe(true);
  });

  it('双条件放行：独立系统命令开启后同一 tick 校验并执行，记录审计事件', () => {
    const simulation = createSimulation({ seed: 7, knownGoods: ['base:wood'] })
      .submit(enable(1))
      .submit(setStock(2, 12))
      .step();
    expect(simulation.world.cheatModeEnabled).toBe(true);
    expect(quantity(simulation)).toBe(12);
    expect(simulation.audit.map((event) => event.type)).toEqual([
      'cheat_mode_changed',
      'cheat_command_executed',
    ]);
    expect(simulation.audit[1]).toMatchObject({
      handId: LOCAL_PLAYER_HAND_ID,
      commandType: 'CHEAT_SET_STOCK',
      commandId: 2,
    });
  });

  it('普通非法命令不因作弊开关开启而放行', () => {
    const simulation = createSimulation({ seed: 7 })
      .submit(enable(1))
      .submit({ commandId: 2, handId: 'hand:ghost' as typeof LOCAL_PLAYER_HAND_ID, type: 'NOOP' })
      .step();
    const rejection = simulation.audit.find((event) => event.type === 'command_rejected');
    expect(rejection).toMatchObject({ rejection: { reason: 'UNKNOWN_HAND' } });
    expect(simulation.world.cheatModeEnabled).toBe(true);
  });

  it('关闭开关后残留可作弊命令按执行时状态拒绝', () => {
    const simulation = createSimulation({ seed: 7, knownGoods: ['base:wood'] })
      .submit(enable(1, true))
      .step()
      .submit(enable(2, false))
      .submit(setStock(3, 30))
      .step();
    expect(simulation.world.cheatModeEnabled).toBe(false);
    expect(quantity(simulation)).toBe(0);
    const rejected = simulation.audit.find((event) => event.type === 'cheat_command_rejected');
    expect(rejected).toMatchObject({ reason: 'CHEAT_MODE_DISABLED', commandId: 3 });
  });

  it('AI 不能发送系统切换或可作弊命令', () => {
    const toggle = createSimulation({ seed: 7 })
      .submit({
        commandId: 1,
        handId: AI_HAND_ID,
        type: 'SYSTEM_SET_CHEAT_MODE',
        payload: { enabled: true },
      })
      .step();
    expect(toggle.world.cheatModeEnabled).toBe(false);
    expect(toggle.audit.find((event) => event.type === 'command_rejected')).toMatchObject({
      rejection: { reason: 'UNAUTHORIZED' },
    });

    const aiCheat = createSimulation({ seed: 7 })
      .submit(enable(1))
      .submit({
        commandId: 2,
        handId: AI_HAND_ID,
        type: 'CHEAT_SET_STOCK',
        payload: { targetHandId: AI_HAND_ID, goodId: 'base:wood', quantity: 5 },
      })
      .step();
    expect(aiCheat.world.stock).toEqual([]);
    expect(aiCheat.audit.find((event) => event.type === 'cheat_command_rejected')).toMatchObject({
      reason: 'UNAUTHORIZED',
    });
  });

  it('可作弊命令仍受 tick 边界约束：入队不改变状态，step 才执行', () => {
    let simulation = createSimulation({ seed: 7, knownGoods: ['base:wood'] })
      .submit(enable(1))
      .submit(setStock(2, 5));
    expect(simulation.world.tick).toBe(0);
    expect(quantity(simulation)).toBe(0);
    expect(simulation.commandQueue.pending).toHaveLength(2);
    simulation = simulation.step();
    expect(simulation.world.tick).toBe(1);
    expect(quantity(simulation)).toBe(5);
    expect(simulation.commandQueue.pending).toHaveLength(0);
  });

  it('开关状态入状态哈希并随存档往返与回放一致', () => {
    const run = (commands: readonly Command[]): Simulation => {
      let simulation = createSimulation({ seed: 21, knownGoods: ['base:wood'] });
      for (const command of commands) simulation = simulation.submit(command).step();
      return simulation;
    };
    const disabled = run([noop(1), noop(2)]);
    const enabled = run([enable(1), setStock(2, 8)]);
    expect(enabled.world.cheatModeEnabled).toBe(true);
    expect(hashWorld(enabled.world)).not.toBe(hashWorld(disabled.world));

    const restored = restoreSimulation(
      deserialize(JSON.stringify(serialize(enabled))),
    ) as Simulation;
    expect(restored.world.cheatModeEnabled).toBe(true);
    expect(restored.world.stock).toEqual(enabled.world.stock);
    expect(restored.stateHash).toBe(enabled.stateHash);

    const replay = run([enable(1), setStock(2, 8)]);
    expect(hashWorld(replay.world)).toBe(hashWorld(enabled.world));
  });
});
