import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  createModeState,
  createSimulation,
  hashWorld,
  restartSimulation,
  type Simulation,
} from '../../src/core/index.ts';

function createInitial(): Simulation {
  return createSimulation({
    seed: 20261229,
    mapId: 'versus-01',
    contentVersion: 'base-0.1.0',
    mode: createModeState('versus', 'versus-01', 'versus-01'),
    knownGoods: ['base:wood'],
    initialStock: [
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 5, locked: false },
    ],
  });
}

describe('黄金场景：确定性重开', () => {
  it('重开后未推进任何新命令的初始状态哈希与相同地图同种子全新开局一致', () => {
    const fresh = createInitial();
    let played = createInitial()
      .submit({
        commandId: 1,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'SYSTEM_SET_CHEAT_MODE',
        payload: { enabled: true },
      })
      .submit({
        commandId: 2,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'CHEAT_SET_STOCK',
        payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 99 },
      });
    for (let tick = 0; tick < 12; tick += 1) played = played.step();
    expect(played.world.tick).toBeGreaterThan(0);
    expect(played.world.cheatModeEnabled).toBe(true);

    const restarted = restartSimulation(createInitial);
    expect(hashWorld(restarted.world)).toBe(hashWorld(fresh.world));
    expect(restarted.world).toEqual(fresh.world);
    expect(restarted.stateHash).toBe(fresh.stateHash);
    expect(restarted.world.tick).toBe(0);
    expect(restarted.world.cheatModeEnabled).toBe(false);
    expect(restarted.world.mode?.victory.finished).toBe(false);
    expect(restarted.commandQueue.pending).toEqual([]);
    expect(restarted.events).toEqual([]);
  });
});
