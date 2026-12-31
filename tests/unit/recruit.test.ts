import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  advanceRecruitQueue,
  RECRUIT_QUEUE_LIMIT,
  RECRUIT_TICKS,
} from '../../src/core/population/recruit-queue.ts';
import { cancelRecruit, recruit } from '../../src/core/population/school.ts';
import { SATIETY_MAX_TICKS } from '../../src/core/units/movement.ts';
import { getStockQuantity } from '../../src/core/inventory/inventory.ts';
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

function setup() {
  let world = createSettlementWithUnits();
  world = addCompleteBuilding(world, 'base:school', 5, 2, data);
  const schoolId = world.domain!.buildings.find((b) => b.buildingId === 'base:school')!.id;
  return { world, schoolId };
}

describe('M5-01 招募与学堂队列', () => {
  it('金币不足拒绝招募，队列上限 5 且取消退费', () => {
    const { world, schoolId } = setup();
    const poor = {
      ...world,
      stock: world.stock.map((entry) =>
        entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:gold'
          ? { ...entry, quantity: 0 }
          : entry,
      ),
    };
    expect(recruit(poor, LOCAL_PLAYER_HAND_ID, schoolId, 'base:carrier', data).reason).toBe(
      'no_stock',
    );

    let current = world;
    const goldBefore = getStockQuantity(current, LOCAL_PLAYER_HAND_ID, 'base:gold');
    for (let index = 0; index < RECRUIT_QUEUE_LIMIT; index += 1) {
      const result = recruit(current, LOCAL_PLAYER_HAND_ID, schoolId, 'base:carrier', data);
      expect(result.reason).toBeNull();
      current = result.world;
    }
    expect(getStockQuantity(current, LOCAL_PLAYER_HAND_ID, 'base:gold')).toBe(goldBefore - 5);
    expect(recruit(current, LOCAL_PLAYER_HAND_ID, schoolId, 'base:carrier', data).reason).toBe(
      'queue_full',
    );
    const entryId = current.domain!.recruitQueue[0]!.id;
    const cancelled = cancelRecruit(current, LOCAL_PLAYER_HAND_ID, entryId);
    expect(cancelled.reason).toBeNull();
    expect(cancelled.world.domain!.recruitQueue).toHaveLength(RECRUIT_QUEUE_LIMIT - 1);
    expect(getStockQuantity(cancelled.world, LOCAL_PLAYER_HAND_ID, 'base:gold')).toBe(
      goldBefore - 4,
    );
  });

  it('队列完成后生成带 HandId 与饱食状态的人形单位', () => {
    const initial = setup();
    let world = initial.world;
    const { schoolId } = initial;
    const result = recruit(world, LOCAL_PLAYER_HAND_ID, schoolId, 'base:recruit', data);
    world = result.world;
    for (let tick = 1; tick <= RECRUIT_TICKS; tick += 1) {
      world = advanceRecruitQueue(world, data, context(tick));
    }
    const spawned = world.domain!.units.find((unit) => unit.unitId === 'base:recruit');
    expect(spawned).toBeDefined();
    expect(spawned?.handId).toBe(LOCAL_PLAYER_HAND_ID);
    expect(spawned?.satiety).toBe(SATIETY_MAX_TICKS);
    expect(spawned?.status).toBe('idle');
    expect(world.domain!.recruitQueue).toHaveLength(0);
  });
});
