import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  deserialize,
  migrateSave,
  restoreSimulation,
  SaveValidationError,
  serialize,
  validateSave,
  createSimulation,
  createSlotRegistry,
  createModeState,
  createMissionModeState,
  HASH_INTERVAL_TICKS,
  hashWorld,
  registerSystem,
} from '../../src/core/index.ts';
import { tutorial01Mission } from '../../src/content/index.ts';
import { createSettlementWithUnits } from '../helpers/game.ts';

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

  it('deserialize 自动应用 v0→v1→v2→v3→v4→v5 迁移链', () => {
    const raw = JSON.parse(
      readFileSync(resolve(process.cwd(), 'tests/fixtures/saves/v0-sample.json'), 'utf8'),
    );
    const save = deserialize(JSON.stringify(raw));
    expect(save.schemaVersion).toBe(5);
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

  it('把 v0 迁移样本升级到当前 schema 并通过校验', () => {
    const raw = JSON.parse(
      readFileSync(resolve(process.cwd(), 'tests/fixtures/saves/v0-sample.json'), 'utf8'),
    );
    const result = migrateSave(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.save.schemaVersion).toBe(5);
    expect(result.save.cheatModeEnabled).toBe(false);
    expect(result.save.hands.map((hand) => hand.id)).toContain(LOCAL_PLAYER_HAND_ID);
    expect(restoreSimulation(result.save).world.stock[0]?.quantity).toBe(8);
    expect(migrateSave({ ...raw, schemaVersion: 99 }).ok).toBe(false);
  });
});
describe('N1 读档内容校验与 v1→v2 迁移', () => {
  it('v1 存档迁移到当前 v5 并保留原状态与哈希', () => {
    const valid = serialize(createSimulation({ seed: 13 }));
    const v1 = { ...valid, schemaVersion: 1 };
    delete (v1 as Partial<typeof v1>).stateHash;
    const migrated = deserialize(JSON.stringify(v1));
    expect(migrated.schemaVersion).toBe(5);
    expect(migrated.stateHash).toMatch(/^[0-9a-f]{16}$/);
    expect(migrated.stateHash).toBe(valid.stateHash);
    expect(restoreSimulation(migrated).stateHash).toBe(valid.stateHash);
  });

  it('v2 无 domain 旧存档迁移到 v5 后可继续运行且与不中断运行一致', () => {
    const raw = JSON.parse(
      readFileSync(resolve(process.cwd(), 'tests/fixtures/saves/v2-sample.json'), 'utf8'),
    );
    const save = deserialize(JSON.stringify(raw));
    expect(save.schemaVersion).toBe(5);
    expect(save.domain).toBeUndefined();
    let restored = restoreSimulation(save);
    let fresh = createSimulation({
      seed: 130,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      initialStock: [
        { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 5, locked: false },
      ],
    });
    for (let tick = 0; tick < 4; tick += 1) fresh = fresh.step();
    expect(hashWorld(restored.world)).toBe(hashWorld(fresh.world));
    for (let tick = 0; tick < 5; tick += 1) {
      restored = restored.step();
      fresh = fresh.step();
    }
    expect(hashWorld(restored.world)).toBe(hashWorld(fresh.world));
    expect(restored.world).toEqual(fresh.world);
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

describe('读档领域状态严格校验（Issue #134）', () => {
  function validDomainSave() {
    const world = createSettlementWithUnits();
    const simulation = createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      domain: world.domain!,
      initialStock: world.stock,
      nextEntityId: world.nextEntityId,
    });
    return { save: serialize(simulation), simulation };
  }

  it('合法 domain 存读档往返与状态哈希一致', () => {
    const { save, simulation } = validDomainSave();
    expect(validateSave(save).ok).toBe(true);
    const restored = restoreSimulation(deserialize(JSON.stringify(save)));
    expect(restored.stateHash).toBe(simulation.stateHash);
    expect(hashWorld(restored.world)).toBe(hashWorld(simulation.world));
    expect(restored.world.domain).toEqual(save.domain);
  });

  it('垃圾 domain、缺失字段与负饱食返回带路径错误且读档只抛 SaveValidationError', () => {
    const { save } = validDomainSave();
    const garbage = { ...save, domain: { garbage: true } };
    const garbageResult = validateSave(garbage);
    expect(garbageResult.ok).toBe(false);
    if (!garbageResult.ok) {
      expect(garbageResult.errors.some((error) => error.includes('domain.map'))).toBe(true);
    }
    expect(() => restoreSimulation(garbage as never)).toThrow(SaveValidationError);

    const missingMap = structuredClone(save) as unknown as { domain: Record<string, unknown> };
    delete missingMap.domain.map;
    expect(validateSave(missingMap).ok).toBe(false);

    const negativeSatiety = structuredClone(save) as unknown as {
      domain: { units: { satiety: number }[] };
    };
    negativeSatiety.domain.units[0]!.satiety = -999;
    const negativeResult = validateSave(negativeSatiety);
    expect(negativeResult.ok).toBe(false);
    if (!negativeResult.ok) {
      expect(negativeResult.errors.join('\n')).toContain('domain.units[0].satiety');
    }
    expect(() => restoreSimulation(negativeSatiety as never)).toThrow(SaveValidationError);
  });

  it('重复实体 id、nextEntityId 过小与预留引用不存在建筑被拒绝', () => {
    const { save } = validDomainSave();
    const duplicate = structuredClone(save) as unknown as {
      domain: { buildings: { id: number }[]; units: { id: number }[] };
    };
    duplicate.domain.buildings[0]!.id = duplicate.domain.units[0]!.id;
    const duplicateResult = validateSave(duplicate);
    expect(duplicateResult.ok).toBe(false);
    if (!duplicateResult.ok) {
      expect(duplicateResult.errors.join('\n')).toContain('重复实体 id');
    }

    const smallNextId = { ...save, nextEntityId: 1 };
    const nextIdResult = validateSave(smallNextId);
    expect(nextIdResult.ok).toBe(false);
    if (!nextIdResult.ok) {
      expect(nextIdResult.errors.join('\n')).toContain('nextEntityId');
    }

    const danglingReservation = structuredClone(save) as unknown as {
      domain: {
        reservations: {
          id: string;
          goodId: string;
          quantity: number;
          handId: string;
          source: string;
          target: string;
          status: string;
          createdTick: number;
        }[];
      };
    };
    danglingReservation.domain.reservations.push({
      id: 'res:1',
      goodId: 'base:wood',
      quantity: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      source: 'road:1:4',
      target: 'building:999',
      status: 'reserved',
      createdTick: 0,
    });
    const danglingResult = validateSave(danglingReservation);
    expect(danglingResult.ok).toBe(false);
    if (!danglingResult.ok) {
      expect(danglingResult.errors.join('\n')).toContain('引用的建筑不存在');
    }
  });
});

describe('M6/M7 评审修复：存档校验（Issue #149/#156/#157）', () => {
  it('拒绝非法 lockedQuantity（字符串/负数/超 quantity/未锁定携带/缺省/Infinity）且合法锁定存档往返可运行', () => {
    const lockedSave = serialize(
      createSimulation({
        seed: 5,
        mapId: 'versus-01',
        contentVersion: 'base-0.1.0',
        initialStock: [
          {
            handId: LOCAL_PLAYER_HAND_ID,
            goodId: 'base:wood',
            quantity: 5,
            locked: true,
            lockedQuantity: 5,
          },
        ],
      }).step(),
    );
    expect(validateSave(lockedSave).ok).toBe(true);
    const stock = lockedSave.stock[0]!;
    const tampered = (patch: Record<string, unknown>) => ({
      ...lockedSave,
      stock: [{ ...stock, ...patch }],
    });
    for (const patch of [
      { lockedQuantity: 'oops' },
      { lockedQuantity: -1 },
      { lockedQuantity: 6 },
      { lockedQuantity: Infinity },
      { locked: false, lockedQuantity: 3 },
      { lockedQuantity: 0.5 },
    ]) {
      expect(validateSave(tampered(patch)).ok).toBe(false);
    }
    const missingLocked = { ...stock } as Record<string, unknown>;
    delete missingLocked.lockedQuantity;
    expect(validateSave({ ...lockedSave, stock: [missingLocked] }).ok).toBe(false);
    const json = JSON.stringify(lockedSave).replace('"lockedQuantity":5', '"lockedQuantity":1e400');
    expect(json).toContain('"lockedQuantity":1e400');
    expect(() => deserialize(json)).toThrow(SaveValidationError);

    let restored = restoreSimulation(deserialize(JSON.stringify(lockedSave)));
    for (let tick = 0; tick < 40; tick += 1) restored = restored.step();
    expect(restored.world.stock[0]?.locked).toBe(true);
    expect(restored.world.stock[0]?.lockedQuantity).toBe(5);
  });

  const missionSave = () =>
    serialize(
      createSimulation({
        seed: 31,
        mapId: 'versus-01',
        contentVersion: 'base-0.1.0',
        mode: createMissionModeState(tutorial01Mission, 'versus-01'),
      }).step(),
    );

  const versusSave = () =>
    serialize(
      createSimulation({
        seed: 1,
        mapId: 'versus-01',
        contentVersion: 'base-0.1.0',
        mode: createModeState('versus', 'versus-01', 'versus-01'),
      }).step(),
    );

  it('任务模式存档校验未知任务、目标集合/顺序、进度上限与 currentStepIndex', () => {
    const save = missionSave();
    expect(validateSave(save, { missions: [tutorial01Mission] }).ok).toBe(true);
    expect(() =>
      restoreSimulation(deserialize(JSON.stringify(save)), { missions: [tutorial01Mission] }),
    ).not.toThrow();

    type MissionSaveShape = {
      mode: {
        modeId: string;
        mission: {
          missionId: string;
          currentStepIndex: number;
          objectives: { id: string; progress: number; completed: boolean }[];
        };
      };
    };
    const unknown = structuredClone(save) as unknown as MissionSaveShape;
    unknown.mode.modeId = 'nope';
    unknown.mode.mission.missionId = 'nope';
    const unknownResult = validateSave(unknown, { missions: [tutorial01Mission] });
    expect(unknownResult.ok).toBe(false);
    if (!unknownResult.ok) expect(unknownResult.errors.join('\n')).toContain('未知任务');
    expect(() => restoreSimulation(unknown as never, { missions: [tutorial01Mission] })).toThrow(
      SaveValidationError,
    );

    const reordered = structuredClone(save) as unknown as MissionSaveShape;
    reordered.mode.mission.objectives[0]!.id = 'not-an-objective';
    const reorderedResult = validateSave(reordered, { missions: [tutorial01Mission] });
    expect(reorderedResult.ok).toBe(false);
    if (!reorderedResult.ok) {
      expect(reorderedResult.errors.join('\n')).toContain('目标集合或顺序不一致');
    }

    const overProgress = structuredClone(save) as unknown as MissionSaveShape;
    overProgress.mode.mission.objectives[0]!.progress = 999;
    const overResult = validateSave(overProgress, { missions: [tutorial01Mission] });
    expect(overResult.ok).toBe(false);
    if (!overResult.ok) expect(overResult.errors.join('\n')).toContain('超过目标上限');

    const inconsistent = structuredClone(save) as unknown as MissionSaveShape;
    inconsistent.mode.mission.objectives[0]!.completed = true;
    const inconsistentResult = validateSave(inconsistent, { missions: [tutorial01Mission] });
    expect(inconsistentResult.ok).toBe(false);
    if (!inconsistentResult.ok) {
      expect(inconsistentResult.errors.join('\n')).toContain('completed 与进度不一致');
    }

    const badIndex = structuredClone(save) as unknown as MissionSaveShape;
    badIndex.mode.mission.currentStepIndex = 99;
    const badIndexResult = validateSave(badIndex, { missions: [tutorial01Mission] });
    expect(badIndexResult.ok).toBe(false);
    if (!badIndexResult.ok) {
      expect(badIndexResult.errors.join('\n')).toContain('currentStepIndex 超出目标范围');
    }
  });

  it('victory 字段完整一致性：未结束不得带结果，已结束需合法胜者/原因/tick', () => {
    const save = versusSave();
    const withVictory = (victory: Record<string, unknown>) => ({
      ...save,
      mode: { ...save.mode!, victory },
    });
    const validVictory = {
      finished: true,
      outcome: 'victory',
      winnerHandId: LOCAL_PLAYER_HAND_ID,
      reason: 'resign',
      tick: 1,
    };
    expect(validateSave(withVictory(validVictory)).ok).toBe(true);
    expect(
      validateSave(withVictory({ ...validVictory, outcome: 'draw', winnerHandId: null })).ok,
    ).toBe(true);
    expect(
      validateSave(withVictory({ ...validVictory, outcome: 'defeat', winnerHandId: null })).ok,
    ).toBe(true);

    const cases: readonly [Record<string, unknown>, string][] = [
      [{ ...validVictory, winnerHandId: null }, '胜利结局必须记录 winnerHandId'],
      [{ ...validVictory, outcome: 'draw', winnerHandId: LOCAL_PLAYER_HAND_ID }, '平局或失败结局'],
      [
        { ...validVictory, outcome: 'defeat', winnerHandId: LOCAL_PLAYER_HAND_ID },
        '平局或失败结局',
      ],
      [
        {
          finished: false,
          outcome: 'playing',
          winnerHandId: LOCAL_PLAYER_HAND_ID,
          reason: 'resign',
          tick: 1,
        },
        '未结束时 winnerHandId 必须为 null',
      ],
      [{ ...validVictory, tick: 2 }, '不得晚于存档 tick'],
      [{ ...validVictory, reason: '' }, 'reason 必须是非空字符串'],
      [{ ...validVictory, tick: null }, '必须记录 tick'],
    ];
    for (const [victory, expected] of cases) {
      const result = validateSave(withVictory(victory));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.join('\n')).toContain(expected);
    }
  });

  it('任务模式待执行队列不得包含 RESIGN，而对战模式保留 RESIGN', () => {
    const save = missionSave();
    const pendingResign = {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'RESIGN',
    };
    const missionWithResign = {
      ...save,
      commandQueue: { pending: [pendingResign], nextCommandId: 2 },
    };
    const missionResult = validateSave(missionWithResign, {
      missions: [tutorial01Mission],
    });
    expect(missionResult.ok).toBe(false);
    if (!missionResult.ok) expect(missionResult.errors.join('\n')).toContain('RESIGN');

    const versusWithResign = {
      ...versusSave(),
      commandQueue: { pending: [pendingResign], nextCommandId: 2 },
    };
    expect(validateSave(versusWithResign).ok).toBe(true);
  });

  it('AI 指挥官反馈记忆随存档写入并校验；v4 存档迁移到 v5 保留既有状态哈希', () => {
    const base = serialize(createSimulation({ seed: 21, mapId: 'versus-01' }).step());
    const ai = {
      handId: AI_HAND_ID,
      blockedSites: ['11:1', '12:1'],
      blockedRoadTiles: ['13:5'],
      pendingPlacement: { buildingId: 'base:sawmill', x: 13, y: 1, tick: 1 },
      pendingRoad: { x: 13, y: 5, tick: 0 },
    };
    const withAi = serialize(createSimulation({ seed: 21, mapId: 'versus-01' }).step(), undefined, {
      ai,
    });
    expect(withAi.ai).toEqual(ai);
    expect(validateSave(withAi).ok).toBe(true);
    const loaded = deserialize(JSON.stringify(withAi));
    expect(loaded.ai).toEqual(ai);
    expect(restoreSimulation(loaded).stateHash).toBe(withAi.stateHash);

    const tampered = (patch: Record<string, unknown>) => ({
      ...withAi,
      ai: { ...ai, ...patch },
    });
    for (const [patch, expected] of [
      [{ handId: 'hand:ghost' }, 'ai.handId'],
      [{ blockedSites: 'bad' }, 'ai.blockedSites'],
      [{ blockedSites: ['abc'] }, 'ai.blockedSites[0]'],
      [{ blockedSites: ['11:1', '11:1'] }, '重复坐标键'],
      [{ blockedRoadTiles: ['1:-1'] }, 'ai.blockedRoadTiles[0]'],
      [{ pendingPlacement: { buildingId: 'bad id', x: 13, y: 1, tick: 1 } }, 'buildingId'],
      [{ pendingPlacement: { buildingId: 'base:sawmill', x: -1, y: 1, tick: 1 } }, 'x/y'],
      [
        { pendingPlacement: { buildingId: 'base:sawmill', x: 13, y: 1, tick: 9 } },
        '不得晚于存档 tick',
      ],
      [{ pendingRoad: { x: 13, y: 5, tick: -1 } }, 'pendingRoad.tick'],
      [{ pendingRoad: { x: 13, y: 5 } }, 'pendingRoad.tick'],
    ] as const) {
      const result = validateSave(tampered(patch as Record<string, unknown>));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.join('\n')).toContain(expected);
    }

    const v4 = { ...base, schemaVersion: 4 } as Record<string, unknown>;
    delete v4.ai;
    const migrated = deserialize(JSON.stringify(v4));
    expect(migrated.schemaVersion).toBe(5);
    expect(migrated.ai).toBeUndefined();
    expect(migrated.stateHash).toBe(base.stateHash);
  });
});
