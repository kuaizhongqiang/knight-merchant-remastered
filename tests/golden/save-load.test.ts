import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  createSimulation,
  deserialize,
  restoreSimulation,
  serialize,
  type Simulation,
} from '../../src/core/index.ts';

const commandSequence: readonly (readonly [number, Command])[] = [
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
    3,
    {
      commandId: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 40 },
    },
  ],
  [
    7,
    {
      commandId: 3,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_LOCK_STOCK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', locked: true },
    },
  ],
  [
    11,
    {
      commandId: 4,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'SYSTEM_SET_CHEAT_MODE',
      payload: { enabled: false },
    },
  ],
];

describe('黄金场景：任意 tick 存读档一致性', () => {
  it('从 tick 7 存读档后继续 20 tick 与不中断运行逐 tick 哈希一致', () => {
    let uninterrupted: Simulation = createSimulation({ seed: 20261229, mapId: 'versus-01' });
    let restored: Simulation | null = null;
    for (let tick = 1; tick <= 20; tick += 1) {
      for (const [atTick, command] of commandSequence) {
        if (atTick === tick) {
          uninterrupted = uninterrupted.submit(command);
          if (restored !== null) restored = restored.submit(command);
        }
      }
      uninterrupted = uninterrupted.step();
      if (tick === 7) {
        restored = restoreSimulation(deserialize(JSON.stringify(serialize(uninterrupted))));
        expect(restored.stateHash).toBe(uninterrupted.stateHash);
      }
      if (restored !== null && tick !== 7) {
        restored = restored.step();
        expect(restored.stateHash, `tick ${tick}`).toBe(uninterrupted.stateHash);
      }
    }
    expect(restored).not.toBeNull();
    expect(restored?.world).toEqual(uninterrupted.world);
  });
});
