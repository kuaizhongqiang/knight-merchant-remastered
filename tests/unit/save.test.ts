import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  deserialize,
  migrateSave,
  restoreSimulation,
  SaveValidationError,
  serialize,
  validateSave,
  createSimulation,
  createSlotRegistry,
  registerSystem,
} from '../../src/core/index.ts';

describe('存档序列化与校验', () => {
  it('往返一致且重建后状态哈希不变', () => {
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
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 9 },
    };
    const simulation = createSimulation({ seed: 77 }).submit(enable).submit(setStock).step().step();
    const json = JSON.stringify(serialize(simulation, { speed: 2 }));
    const loaded = deserialize(json);
    expect(loaded.seed).toBe(77);
    expect(loaded.tick).toBe(2);
    expect(loaded.cheatModeEnabled).toBe(true);
    expect(loaded.settings.speed).toBe(2);
    const restored = restoreSimulation(loaded);
    expect(restored.stateHash).toBe(simulation.stateHash);
    expect(restored.world.stock).toEqual(simulation.world.stock);
    expect(restored.world.hands).toEqual(simulation.world.hands);
  });

  it('对非法 JSON、版本、内容 ID、阵营与越界值返回可恢复错误', () => {
    expect(() => deserialize('{not-json')).toThrow(SaveValidationError);
    const valid = serialize(createSimulation({ seed: 1 }).step());
    expect(validateSave({ ...valid, schemaVersion: 99 }).ok).toBe(false);
    expect(
      validateSave({
        ...valid,
        stock: [{ ...valid.stock[0], goodId: 'bad-id' }],
      }).ok,
    ).toBe(false);
    expect(
      validateSave({
        ...valid,
        stock: [{ ...valid.stock[0], handId: 'hand:ghost' }],
      }).ok,
    ).toBe(false);
    expect(validateSave({ ...valid, tick: -1 }).ok).toBe(false);
    expect(validateSave(null).ok).toBe(false);
  });

  it('队列中有 NOOP 或待执行命令时存档往返不丢档', () => {
    const noopCommand: Command = {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'NOOP',
    };
    const setStock: Command = {
      commandId: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 5 },
    };
    const simulation = createSimulation({ seed: 19 }).submit(noopCommand).submit(setStock);
    const save = deserialize(JSON.stringify(serialize(simulation)));
    const restored = restoreSimulation(save);
    expect(restored.commandQueue.pending.map((command) => command.type)).toEqual([
      'NOOP',
      'CHEAT_SET_STOCK',
    ]);
    expect(restored.stateHash).toBe(simulation.stateHash);
    expect(restored.world.tick).toBe(0);
  });

  it('拒绝损坏事件、越界 RNG、重复库存与超上限数量', () => {
    const valid = serialize(createSimulation({ seed: 1 }).step());
    expect(validateSave({ ...valid, events: [null] }).ok).toBe(false);
    expect(
      validateSave({ ...valid, events: [{ tick: 1, type: 'tick_completed', stateHash: 'nope' }] })
        .ok,
    ).toBe(false);
    expect(
      validateSave({ ...valid, rngState: { ...valid.rngState, value: 0x1_0000_0000 } }).ok,
    ).toBe(false);
    expect(
      validateSave({
        ...valid,
        stock: [
          { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 1, locked: false },
          { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 2, locked: false },
        ],
      }).ok,
    ).toBe(false);
    expect(() =>
      deserialize(
        JSON.stringify({
          ...valid,
          commandQueue: {
            pending: [
              {
                commandId: 1,
                handId: LOCAL_PLAYER_HAND_ID,
                type: 'CHEAT_SET_STOCK',
                payload: {
                  targetHandId: LOCAL_PLAYER_HAND_ID,
                  goodId: 'base:wood',
                  quantity: 1e16,
                },
              },
            ],
            nextCommandId: 2,
          },
        }),
      ),
    ).toThrow(SaveValidationError);
  });

  it('deserialize 自动应用 v0→v1 迁移链', () => {
    const raw = JSON.parse(
      readFileSync(resolve(process.cwd(), 'tests/fixtures/saves/v0-sample.json'), 'utf8'),
    );
    const save = deserialize(JSON.stringify(raw));
    expect(save.schemaVersion).toBe(1);
    expect(restoreSimulation(save).world.stock[0]?.quantity).toBe(8);
  });

  it('restoreSimulation 接收自定义槽位注册表并保留系统执行', () => {
    const calls: string[] = [];
    const registry = registerSystem(createSlotRegistry(), 'production', () => calls.push('ran'));
    const save = serialize(createSimulation({ seed: 5 }).step());
    const restored = restoreSimulation(save, registry);
    restored.step();
    expect(calls).toEqual(['ran']);
  });

  it('把 v0 迁移样本升级到 v1 并通过校验', () => {
    const raw = JSON.parse(
      readFileSync(resolve(process.cwd(), 'tests/fixtures/saves/v0-sample.json'), 'utf8'),
    );
    const result = migrateSave(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.save.schemaVersion).toBe(1);
    expect(result.save.cheatModeEnabled).toBe(false);
    expect(result.save.hands.map((hand) => hand.id)).toContain(LOCAL_PLAYER_HAND_ID);
    expect(restoreSimulation(result.save).world.stock[0]?.quantity).toBe(8);
    expect(migrateSave({ ...raw, schemaVersion: 99 }).ok).toBe(false);
  });
});
