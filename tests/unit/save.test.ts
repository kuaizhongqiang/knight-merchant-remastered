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
  HASH_INTERVAL_TICKS,
  hashWorld,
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
    expect(validateSave({ ...valid, stateHash: 'not-a-hash' }).ok).toBe(false);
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

  it('deserialize 自动应用 v0→v1→v2 迁移链', () => {
    const raw = JSON.parse(
      readFileSync(resolve(process.cwd(), 'tests/fixtures/saves/v0-sample.json'), 'utf8'),
    );
    const save = deserialize(JSON.stringify(raw));
    expect(save.schemaVersion).toBe(2);
    expect(restoreSimulation(save).world.stock[0]?.quantity).toBe(8);
  });

  it('restoreSimulation 接收自定义槽位注册表并保留系统执行', () => {
    const calls: string[] = [];
    const registry = registerSystem(createSlotRegistry(), 'production', () => calls.push('ran'));
    const save = serialize(createSimulation({ seed: 5 }).step());
    const restored = restoreSimulation(save, { slotRegistry: registry });
    restored.step();
    expect(calls).toEqual(['ran']);
  });

  it('把 v0 迁移样本升级到 v2 并通过校验', () => {
    const raw = JSON.parse(
      readFileSync(resolve(process.cwd(), 'tests/fixtures/saves/v0-sample.json'), 'utf8'),
    );
    const result = migrateSave(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.save.schemaVersion).toBe(2);
    expect(result.save.cheatModeEnabled).toBe(false);
    expect(result.save.hands.map((hand) => hand.id)).toContain(LOCAL_PLAYER_HAND_ID);
    expect(restoreSimulation(result.save).world.stock[0]?.quantity).toBe(8);
    expect(migrateSave({ ...raw, schemaVersion: 99 }).ok).toBe(false);
  });
});
describe('N1 读档内容校验与 v1→v2 迁移', () => {
  it('v1 存档迁移到 v2 时补算 stateHash 并保留原状态', () => {
    const valid = serialize(createSimulation({ seed: 13 }));
    const v1 = { ...valid, schemaVersion: 1 };
    delete (v1 as Partial<typeof v1>).stateHash;
    const migrated = deserialize(JSON.stringify(v1));
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.stateHash).toMatch(/^[0-9a-f]{16}$/);
    expect(migrated.stateHash).toBe(valid.stateHash);
    expect(restoreSimulation(migrated).stateHash).toBe(valid.stateHash);
  });

  it('restoreSimulation 接收 knownGoods 后读档仍拒绝未知货物', () => {
    const badGood: Command = {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:no_such_good', quantity: 5 },
    };
    const enable: Command = {
      commandId: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'SYSTEM_SET_CHEAT_MODE',
      payload: { enabled: true },
    };
    let simulation = createSimulation({ seed: 41, knownGoods: ['base:wood'] })
      .submit(enable)
      .submit(badGood)
      .step();
    simulation = restoreSimulation(deserialize(JSON.stringify(serialize(simulation))), {
      knownGoods: ['base:wood'],
      mapId: simulation.world.mapId,
      contentVersion: simulation.world.contentVersion,
    });
    simulation = simulation.submit(badGood).step();
    expect(simulation.world.stock).toEqual([]);
    expect(simulation.events.some((event) => event.type === 'command_rejected')).toBe(true);
  });

  it('存档 mapId 或 contentVersion 与当前内容不符时拒绝读档', () => {
    const save = serialize(createSimulation({ seed: 5 }));
    expect(() => restoreSimulation(save, { mapId: 'other-map' })).toThrow(SaveValidationError);
    expect(() => restoreSimulation(save, { contentVersion: 'base-9.9.9' })).toThrow(
      SaveValidationError,
    );
    expect(() =>
      restoreSimulation(save, {
        mapId: save.mapId,
        contentVersion: save.contentVersion,
      }),
    ).not.toThrow();
  });

  it('传回 simulation.slotRegistry 不会重复注册默认命令应用器', () => {
    const calls: string[] = [];
    const registry = registerSystem(createSlotRegistry(), 'production', () => calls.push('custom'));
    const simulation = createSimulation({ seed: 9, slotRegistry: registry });
    const restored = restoreSimulation(serialize(simulation), {
      slotRegistry: simulation.slotRegistry,
    });
    expect(restored.slotRegistry.handlers.command_validation).toHaveLength(1);
    expect(restored.slotRegistry.handlers.production).toHaveLength(1);
    restored.step();
    expect(calls).toEqual(['custom']);
  });

  it('相邻 tick 存读档保留最近一次状态哈希直至下个哈希边界', () => {
    let simulation = createSimulation({ seed: 77 });
    for (let tick = 0; tick < HASH_INTERVAL_TICKS - 1; tick += 1) {
      simulation = simulation.step();
    }
    const restored = restoreSimulation(deserialize(JSON.stringify(serialize(simulation))));
    expect(restored.stateHash).toBe(simulation.stateHash);
    const next = restored.step();
    expect(next.stateHash).toBe(hashWorld(next.world));
  });
});
