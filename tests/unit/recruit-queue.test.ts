import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  advanceRecruitQueue,
  handQueue,
  RECRUIT_TICKS,
} from '../../src/core/population/recruit-queue.ts';
import { cancelRecruit, recruit } from '../../src/core/population/school.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import {
  addCompleteBuilding,
  createSettlementWithUnits,
  createTestGameData,
} from '../helpers/game.ts';

const data = createTestGameData();
const context = (tick: number): SystemContext => ({
  tick,
  events: [],
  acceptedCommands: [],
  rejections: [],
  drawRandom: () => 0,
});

describe('M5-01 学堂队列顺序与阵营独立', () => {
  it('按入队顺序完成，取消中间项只退款该项', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:school', 5, 2, data);
    const schoolId = world.domain!.buildings.find((b) => b.buildingId === 'base:school')!.id;
    const units = ['base:carrier', 'base:woodcutter', 'base:farmer'] as const;
    for (const unitId of units) {
      world = recruit(world, LOCAL_PLAYER_HAND_ID, schoolId, unitId, data).world;
    }
    expect(handQueue(world, LOCAL_PLAYER_HAND_ID).map((entry) => entry.unitId)).toEqual(units);
    const middleEntry = handQueue(world, LOCAL_PLAYER_HAND_ID)[1]!;
    world = cancelRecruit(world, LOCAL_PLAYER_HAND_ID, middleEntry.id).world;
    expect(handQueue(world, LOCAL_PLAYER_HAND_ID).map((entry) => entry.unitId)).toEqual([
      'base:carrier',
      'base:farmer',
    ]);

    for (let tick = 1; tick <= RECRUIT_TICKS * 3; tick += 1) {
      world = advanceRecruitQueue(world, data, context(tick));
    }
    const spawned = world.domain!.units.map((unit) => unit.unitId);
    expect(spawned.filter((id) => id === 'base:carrier')).toHaveLength(2);
    expect(spawned.filter((id) => id === 'base:farmer')).toHaveLength(1);
    expect(spawned.filter((id) => id === 'base:woodcutter')).toHaveLength(0);
  });

  it('队列按阵营独立且跨阵营取消被拒绝', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:school', 5, 2, data);
    const schoolId = world.domain!.buildings.find((b) => b.buildingId === 'base:school')!.id;
    world = recruit(world, LOCAL_PLAYER_HAND_ID, schoolId, 'base:carrier', data).world;
    const entryId = handQueue(world, LOCAL_PLAYER_HAND_ID)[0]!.id;
    const cross = cancelRecruit(world, AI_HAND_ID, entryId);
    expect(cross.reason).toBe('cross_faction');
    expect(handQueue(world, AI_HAND_ID)).toEqual([]);
    expect(handQueue(world, LOCAL_PLAYER_HAND_ID)).toHaveLength(1);
  });
});
