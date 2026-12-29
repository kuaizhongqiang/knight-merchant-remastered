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
