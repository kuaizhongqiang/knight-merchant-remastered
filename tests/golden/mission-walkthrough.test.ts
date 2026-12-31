import { describe, expect, it } from 'vitest';
import type { ContentId } from '../../src/contracts/ids.ts';
import type { Command } from '../../src/contracts/commands.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createGameSlotRegistry } from '../../src/app/game.ts';
import {
  deserialize,
  hashWorld,
  restoreSimulation,
  serialize,
  type Simulation,
} from '../../src/core/index.ts';
import { createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();

const schedule: readonly (readonly [number, Command])[] = [
  [
    5,
    {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'PLACE_ROAD',
      payload: { x: 2, y: 5 },
    },
  ],
  [
    200,
    {
      commandId: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'PLACE_BUILDING',
      payload: { buildingId: 'base:sawmill', x: 3, y: 1 },
    },
  ],
  [
    400,
    {
      commandId: 3,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'PLACE_BUILDING',
      payload: { buildingId: 'base:school', x: 5, y: 1 },
    },
  ],
  [
    400,
    {
      commandId: 4,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'PLACE_BUILDING',
      payload: { buildingId: 'base:canteen', x: 7, y: 1 },
    },
  ],
  [
    560,
    {
      commandId: 5,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'RECRUIT',
      payload: { schoolEntityId: 10, unitId: 'base:recruit' },
    },
  ],
];

function run(saveAtTick: number | null): {
  readonly final: Simulation;
  readonly restoredMatch: boolean;
} {
  let uninterrupted = createRealSimulation({ mode: 'mission' });
  let restored: Simulation | null = null;
  let restoredMatch = true;
  for (let tick = 1; tick <= 900; tick += 1) {
    for (const [atTick, command] of schedule) {
      if (atTick !== tick) continue;
      uninterrupted = uninterrupted.submit(command);
      if (restored !== null) restored = restored.submit(command);
    }
    uninterrupted = uninterrupted.step();
    if (restored === null && saveAtTick === tick) {
      restored = restoreSimulation(deserialize(JSON.stringify(serialize(uninterrupted))), {
        slotRegistry: createGameSlotRegistry(setup.data),
        knownGoods: setup.knownGoods as readonly ContentId[],
        mapId: setup.map.mapId,
        contentVersion: setup.pack.contentVersion,
      });
    } else if (restored !== null) {
      restored = restored.step();
      if (hashWorld(restored.world) !== hashWorld(uninterrupted.world)) restoredMatch = false;
    }
    if (uninterrupted.world.mode?.victory.finished === true && restored === null) {
      // 继续运行若干 tick 验证幂等；若已到存档点之前结束则无需继续。
    }
  }
  return { final: uninterrupted, restoredMatch };
}

describe('黄金场景：教学任务脚本化通关路径', () => {
  it('固定命令序列逐项完成目标并通关，无软锁、可复现且存读档继续一致', () => {
    const first = run(300);
    const second = run(null);
    expect(first.restoredMatch).toBe(true);
    expect(hashWorld(first.final.world)).toBe(hashWorld(second.final.world));
    expect(first.final.world.mode?.victory).toEqual({
      finished: true,
      outcome: 'victory',
      winnerHandId: LOCAL_PLAYER_HAND_ID,
      reason: 'all_objectives',
      tick: 808,
    });
    const objectives = first.final.world.mode?.mission?.objectives ?? [];
    expect(objectives.every((objective) => objective.completed)).toBe(true);
    expect(
      first.final.audit.some(
        (event) =>
          event.type === 'world_notice' && event.code === 'objective_completed:feed_workers',
      ),
    ).toBe(true);
    expect(
      first.final.audit.some(
        (event) =>
          event.type === 'command_rejected' && event.rejection.handId === LOCAL_PLAYER_HAND_ID,
      ),
    ).toBe(false);
  }, 30000);
});
