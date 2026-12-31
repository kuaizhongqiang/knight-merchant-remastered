import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  applyVictory,
  createModeState,
  createSimulation,
  createSlotRegistry,
  createVictorySystem,
  deserialize,
  evaluateVersusVictory,
  hashWorld,
  registerSystem,
  restoreSimulation,
  serialize,
  type Simulation,
} from '../../src/core/index.ts';
import { createTestGameData, createTestDomain } from '../helpers/game.ts';

const data = createTestGameData();

function worldWithUnits(
  units: readonly {
    readonly id: number;
    readonly unitId: 'base:soldier' | 'base:carrier';
    readonly handId: typeof LOCAL_PLAYER_HAND_ID | typeof AI_HAND_ID;
    readonly status: 'idle' | 'dead';
  }[],
): Simulation {
  const domain = createTestDomain();
  const fullUnits = units.map((unit, index) => ({
    id: unit.id,
    unitId: unit.unitId,
    handId: unit.handId,
    x: index % 5,
    y: 0,
    satiety: 1000,
    status: unit.status,
    task: null,
    carriedGood: null,
    carriedQuantity: 0,
    path: [],
    pathIndex: 0,
    waitTicks: 0,
    equipmentId: null,
  }));
  return createSimulation({
    seed: 20261229,
    mapId: 'versus-01',
    contentVersion: 'base-0.1.0',
    mode: createModeState('versus', 'versus-01', 'versus-01'),
    domain: { ...domain, units: fullUnits },
    nextEntityId: 100,
    enabledSlots: ['victory'],
    slotRegistry: registerSystem(createSlotRegistry(), 'victory', (draft, context) =>
      Object.assign(draft, createVictorySystem(data).handleTick(draft, context)),
    ),
  });
}

describe('M7-01 胜负判定与模式状态', () => {
  it('开局双方均无军事存活时不结束；击溃对方军队后唯一有军一方获胜', () => {
    const playing = worldWithUnits([
      { id: 1, unitId: 'base:carrier', handId: LOCAL_PLAYER_HAND_ID, status: 'idle' },
      { id: 2, unitId: 'base:carrier', handId: AI_HAND_ID, status: 'idle' },
    ]);
    expect(playing.world.mode?.victory.finished).toBe(false);
    expect(evaluateVersusVictory(playing.world, data)).toBeNull();
    expect(playing.step().world.mode?.victory.finished).toBe(false);

    const won = worldWithUnits([
      { id: 1, unitId: 'base:soldier', handId: LOCAL_PLAYER_HAND_ID, status: 'idle' },
      { id: 2, unitId: 'base:soldier', handId: AI_HAND_ID, status: 'dead' },
      { id: 3, unitId: 'base:carrier', handId: AI_HAND_ID, status: 'idle' },
    ]);
    const stepped = won.step();
    expect(stepped.world.mode?.victory).toEqual({
      finished: true,
      outcome: 'victory',
      winnerHandId: LOCAL_PLAYER_HAND_ID,
      reason: 'military_elimination',
      tick: 1,
    });
    expect(
      stepped.audit.some(
        (event) => event.type === 'world_notice' && event.code === 'match_victory',
      ),
    ).toBe(true);
  });

  it('胜负幂等：结束后再次评估与冲突结果不覆盖原胜负', () => {
    const won = worldWithUnits([
      { id: 1, unitId: 'base:soldier', handId: LOCAL_PLAYER_HAND_ID, status: 'idle' },
      { id: 2, unitId: 'base:soldier', handId: AI_HAND_ID, status: 'dead' },
      { id: 3, unitId: 'base:carrier', handId: AI_HAND_ID, status: 'idle' },
    ]).step();
    const mode = won.world.mode!;
    const conflicting = applyVictory(
      won.world,
      { outcome: 'victory', winnerHandId: AI_HAND_ID, reason: 'conflict' },
      99,
    );
    expect(conflicting.changed).toBe(false);
    expect(conflicting.world.mode?.victory).toEqual(mode.victory);

    const steppedAgain = won.step().step();
    expect(steppedAgain.world.mode?.victory).toEqual(mode.victory);
  });

  it('存读档保留胜负状态且读档后不绕过判定', () => {
    const finished = worldWithUnits([
      { id: 1, unitId: 'base:soldier', handId: LOCAL_PLAYER_HAND_ID, status: 'idle' },
      { id: 2, unitId: 'base:soldier', handId: AI_HAND_ID, status: 'dead' },
      { id: 3, unitId: 'base:carrier', handId: AI_HAND_ID, status: 'idle' },
    ]).step();
    const restored = restoreSimulation(deserialize(JSON.stringify(serialize(finished))), {
      slotRegistry: finished.slotRegistry,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
    });
    expect(restored.world.mode).toEqual(finished.world.mode);
    expect(restored.stateHash).toBe(finished.stateHash);
    expect(restored.step().world.mode?.victory).toEqual(finished.world.mode?.victory);

    // 读档前尚未结算的胜负在继续 tick 时仍会被判定，不因读档丢失。
    const pending = worldWithUnits([
      { id: 1, unitId: 'base:soldier', handId: LOCAL_PLAYER_HAND_ID, status: 'idle' },
      { id: 2, unitId: 'base:soldier', handId: AI_HAND_ID, status: 'dead' },
      { id: 3, unitId: 'base:carrier', handId: AI_HAND_ID, status: 'idle' },
    ]);
    expect(pending.world.mode?.victory.finished).toBe(false);
    const loadedPending = restoreSimulation(deserialize(JSON.stringify(serialize(pending))), {
      slotRegistry: pending.slotRegistry,
    });
    const continued = loadedPending.step();
    expect(continued.world.mode?.victory.finished).toBe(true);
    expect(continued.world.mode?.victory.winnerHandId).toBe(LOCAL_PLAYER_HAND_ID);
  });

  it('全员覆灭判平局，模式状态参与状态哈希', () => {
    const draw = worldWithUnits([
      { id: 1, unitId: 'base:carrier', handId: LOCAL_PLAYER_HAND_ID, status: 'dead' },
      { id: 2, unitId: 'base:carrier', handId: AI_HAND_ID, status: 'dead' },
    ]).step();
    expect(draw.world.mode?.victory).toMatchObject({ finished: true, outcome: 'draw' });
    expect(draw.world.mode?.victory.winnerHandId).toBeNull();

    const withFailure = worldWithUnits([
      { id: 1, unitId: 'base:carrier', handId: LOCAL_PLAYER_HAND_ID, status: 'dead' },
      { id: 2, unitId: 'base:carrier', handId: AI_HAND_ID, status: 'dead' },
    ]);
    expect(hashWorld(withFailure.world)).toMatch(/^[0-9a-f]{16}$/);
  });
});
