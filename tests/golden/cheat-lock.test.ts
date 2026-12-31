import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  createSimulation,
  createSlotRegistry,
  deserialize,
  hashWorld,
  registerSystem,
  removeGoods,
  restoreSimulation,
  serialize,
  type Simulation,
} from '../../src/core/index.ts';

const CONSUME_REGISTRY = registerSystem(createSlotRegistry(), 'production', (draft) => {
  const removed = removeGoods(draft, LOCAL_PLAYER_HAND_ID, 'base:wood', 1);
  if (removed.reason === null) Object.assign(draft, removed.world);
});

const schedule: readonly (readonly [number, Command])[] = [
  [
    1,
    {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'SYSTEM_SET_CHEAT_MODE',
      payload: { enabled: true },
    },
  ],
  [
    2,
    {
      commandId: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 20 },
    },
  ],
  [
    2,
    {
      commandId: 3,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_LOCK_STOCK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', locked: true },
    },
  ],
  [
    15,
    {
      commandId: 4,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_LOCK_STOCK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', locked: false },
    },
  ],
];

function woodOf(simulation: Simulation): number {
  return (
    simulation.world.stock.find(
      (entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood',
    )?.quantity ?? 0
  );
}

function run(restoreAtTick: number | null): {
  readonly final: Simulation;
  readonly restoredMatches: boolean;
  readonly restoredHash: string | null;
} {
  let uninterrupted: Simulation = createSimulation({
    seed: 20261229,
    knownGoods: ['base:wood'],
    initialStock: [
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 0, locked: false },
    ],
    enabledSlots: ['command_validation', 'production'],
    slotRegistry: CONSUME_REGISTRY,
  });
  let restored: Simulation | null = null;
  let restoredMatches = true;
  let restoredHash: string | null = null;
  for (let tick = 1; tick <= 20; tick += 1) {
    for (const [atTick, command] of schedule) {
      if (atTick !== tick) continue;
      uninterrupted = uninterrupted.submit(command);
      if (restored !== null) restored = restored.submit(command);
    }
    uninterrupted = uninterrupted.step();
    if (tick === restoreAtTick) {
      restored = restoreSimulation(deserialize(JSON.stringify(serialize(uninterrupted))), {
        slotRegistry: CONSUME_REGISTRY,
      });
      restoredHash = restored.stateHash;
    } else if (restored !== null) {
      restored = restored.step();
      if (hashWorld(restored.world) !== hashWorld(uninterrupted.world)) restoredMatches = false;
    }
  }
  return { final: uninterrupted, restoredMatches, restoredHash };
}

describe('黄金场景：修改器锁定下限与存读档回放', () => {
  it('锁定期间正常消耗不得突破下限，解锁后恢复消耗，存读档继续哈希一致', () => {
    const { final, restoredMatches, restoredHash } = run(10);
    expect(restoredMatches).toBe(true);
    expect(woodOf(final)).toBe(14);
    expect(restoredHash).toMatch(/^[0-9a-f]{16}$/);

    const replay = run(null).final;
    expect(hashWorld(replay.world)).toBe(hashWorld(final.world));
    // 一次性回放结果确定，且锁定值不再生效时已消耗 6 件。
    expect(woodOf(replay)).toBe(14);
  });

  it('默认模式（未开启作弊）下相同命令被拒绝，库存不受影响', () => {
    let simulation: Simulation = createSimulation({
      seed: 20261229,
      knownGoods: ['base:wood'],
      enabledSlots: ['command_validation', 'production'],
      slotRegistry: CONSUME_REGISTRY,
    });
    for (const [, command] of schedule) {
      if (command.type === 'SYSTEM_SET_CHEAT_MODE') continue;
      simulation = simulation.submit(command);
    }
    simulation = simulation.step();
    expect(simulation.world.cheatModeEnabled).toBe(false);
    expect(woodOf(simulation)).toBe(0);
    expect(
      simulation.audit.filter((event) => event.type === 'cheat_command_rejected'),
    ).not.toHaveLength(0);
  });
});
