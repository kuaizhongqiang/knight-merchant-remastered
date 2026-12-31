import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  deserialize,
  hashWorld,
  restoreSimulation,
  serialize,
  type Simulation,
} from '../../src/core/index.ts';
import { createRealSimulation } from '../helpers/real-game.ts';

const resign = (commandId: number): Command => ({
  commandId,
  handId: LOCAL_PLAYER_HAND_ID,
  type: 'RESIGN',
});

const cheatSetWood: Command = {
  commandId: 2,
  handId: LOCAL_PLAYER_HAND_ID,
  type: 'CHEAT_SET_STOCK',
  payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 777 },
};

const noop: Command = { commandId: 3, handId: LOCAL_PLAYER_HAND_ID, type: 'NOOP' };

function finishedMatch(): Simulation {
  return createRealSimulation({ mode: 'versus' }).submit(resign(1)).step();
}

describe('M7-01 终局冻结与命令门禁（Issue #158）', () => {
  it('对局结束后继续 step 不推进 tick 或世界状态，普通与修改器命令均按 MATCH_FINISHED 拒绝', () => {
    const finished = finishedMatch();
    expect(finished.world.mode?.victory.finished).toBe(true);
    const frozenWorld = finished.world;
    const frozenHash = hashWorld(frozenWorld);
    const frozenTick = frozenWorld.tick;
    const frozenStock = frozenWorld.stock;

    const idle = finished.step();
    expect(idle.world).toBe(frozenWorld);
    expect(idle.world.tick).toBe(frozenTick);
    expect(idle.stateHash).toBe(finished.stateHash);

    const rejected = finished.submit(cheatSetWood).submit(noop).step();
    expect(rejected.world).toBe(frozenWorld);
    expect(rejected.world.tick).toBe(frozenTick);
    expect(hashWorld(rejected.world)).toBe(frozenHash);
    expect(rejected.world.stock).toBe(frozenStock);
    expect(rejected.stateHash).toBe(finished.stateHash);
    expect(rejected.audit.filter((event) => event.type === 'command_rejected')).toMatchObject([
      { rejection: { reason: 'MATCH_FINISHED', type: 'CHEAT_SET_STOCK' } },
      { rejection: { reason: 'MATCH_FINISHED', type: 'NOOP' } },
    ]);
    expect(
      rejected.audit.filter(
        (event) => event.type === 'cheat_command_rejected' && event.reason === 'MATCH_FINISHED',
      ),
    ).toHaveLength(1);
    expect(rejected.world.stock).toBe(frozenStock);

    // 冻结后的世界存档读档并继续推进也不漂移。
    const restored = restoreSimulation(deserialize(JSON.stringify(serialize(rejected))));
    let after = restored;
    for (let tick = 0; tick < 10; tick += 1) after = after.step();
    expect(after.world.tick).toBe(frozenTick);
    expect(hashWorld(after.world)).toBe(frozenHash);
    expect(after.stateHash).toBe(rejected.stateHash);
  });
});
