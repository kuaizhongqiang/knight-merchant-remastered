import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import { placeBuilding } from '../../src/core/buildings/building-system.ts';
import { cancelConstruction } from '../../src/core/construction/construction-system.ts';
import {
  checkReservationInvariants,
  createReservation,
} from '../../src/core/logistics/reservation.ts';
import { distributePendingDemands } from '../../src/core/logistics/distribution.ts';
import { advanceHaulTask, assignHaulTask } from '../../src/core/logistics/haul-task.ts';
import { advanceHunger } from '../../src/core/population/hunger.ts';
import { removeRoad } from '../../src/core/roads/road-system.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { advanceUnits } from '../../src/core/units/unit-system.ts';
import {
  addCompleteBuilding,
  createSettlementWithUnits,
  createTestGameData,
  quantityOfWorld,
} from '../helpers/game.ts';
import type { UnitState } from '../../src/core/domain.ts';
import type { WorldState } from '../../src/core/systems/slots.ts';

const data = createTestGameData();

function context(tick = 1): SystemContext & { events: SystemContext['events'] } {
  return {
    tick,
    events: [],
    acceptedCommands: [],
    rejections: [],
    drawRandom: () => 0,
  };
}

describe('Issue #143 进食途中不得在 movement 槽位二次推进', () => {
  it('hunger + unit-system 组合推进与仅 hunger 的到达 tick 完全一致', () => {
    const makeWorld = (): WorldState => {
      let world = createSettlementWithUnits({ data });
      world = addCompleteBuilding(world, 'base:canteen', 5, 2, data, {
        foodStock: 10,
        foodCapacity: 100,
      });
      const hungry = {
        ...createUnit(50, 'base:carrier', LOCAL_PLAYER_HAND_ID, 2, 4, 100),
      };
      return {
        ...world,
        nextEntityId: 60,
        domain: { ...world.domain!, units: [...world.domain!.units, hungry] },
      };
    };
    let hungerOnly = makeWorld();
    let combo = makeWorld();
    let hungerArrivedTick = -1;
    let comboArrivedTick = -1;
    for (let tick = 1; tick <= 40; tick += 1) {
      const ctx = context(tick);
      hungerOnly = advanceHunger(hungerOnly, data, ctx);
      combo = advanceHunger(combo, data, ctx);
      combo = advanceUnits(combo, ctx, data);
      const h = hungerOnly.domain!.units.find((unit) => unit.id === 50)!;
      const c = combo.domain!.units.find((unit) => unit.id === 50)!;
      expect(c.x).toBe(h.x);
      expect(c.y).toBe(h.y);
      expect(c.waitTicks).toBe(h.waitTicks);
      expect(c.task).toEqual(h.task);
      if (hungerArrivedTick < 0 && h.task === null && h.satiety > 20000) {
        hungerArrivedTick = tick;
      }
      if (comboArrivedTick < 0 && c.task === null && c.satiety > 20000) {
        comboArrivedTick = tick;
      }
    }
    expect(hungerArrivedTick).toBeGreaterThan(0);
    expect(comboArrivedTick).toBe(hungerArrivedTick);
  });
});

describe('Issue #144 取消在建建筑释放关联搬运任务', () => {
  it('取货前取消：预留取消、单位回 idle 且每 tick 预留不变量为空', () => {
    let world = createSettlementWithUnits({ data });
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const buildingId = placed.buildingId!;
    world = distributePendingDemands(world, data).world;
    const carrier = world.domain!.units.find((unit) => unit.id === 2)!;
    expect(carrier.task?.kind).toBe('haul');
    expect(carrier.task?.reservationId).not.toBeNull();
    const cancelled = cancelConstruction(world, buildingId, LOCAL_PLAYER_HAND_ID);
    expect(cancelled.reason).toBeNull();
    world = cancelled.world;
    const released = world.domain!.units.find((unit) => unit.id === 2)!;
    expect(released.status).toBe('idle');
    expect(released.task).toBeNull();
    expect(released.path).toEqual([]);
    expect(
      world.domain!.reservations.find(
        (reservation) => reservation.id === carrier.task!.reservationId,
      )?.status,
    ).toBe('cancelled');
    for (let tick = 1; tick <= 10; tick += 1) {
      world = advanceHaulTask(world, 2, data, context(tick));
      expect(checkReservationInvariants(world)).toEqual([]);
    }
    expect(world.domain!.units.find((unit) => unit.id === 2)?.status).toBe('idle');
  });

  it('已携带货物取消：货物退回仓库且守恒、不变量为空', () => {
    let world = createSettlementWithUnits({ data });
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const buildingId = placed.buildingId!;
    const reserved = createReservation(world, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:wood',
      quantity: 1,
      source: 'road:1:4',
      target: `building:${buildingId}`,
    });
    expect(reserved.reason).toBeNull();
    world = assignHaulTask(reserved.world, 2, {
      goodId: 'base:wood',
      quantity: 1,
      source: { x: 1, y: 4 },
      destination: { x: 5, y: 4 },
      handId: LOCAL_PLAYER_HAND_ID,
      reservationId: reserved.reservation!.id,
      targetBuildingId: buildingId,
    });
    world = {
      ...world,
      domain: {
        ...world.domain!,
        units: world.domain!.units.map((unit) =>
          unit.id === 2
            ? {
                ...unit,
                carriedGood: 'base:wood' as const,
                carriedQuantity: 1,
                task: unit.task === null ? null : { ...unit.task, phase: 'to_destination' },
              }
            : unit,
        ),
      },
    };
    const before = quantityOfWorld(world, 'base:wood');
    const cancelled = cancelConstruction(world, buildingId, LOCAL_PLAYER_HAND_ID);
    expect(cancelled.reason).toBeNull();
    world = cancelled.world;
    expect(quantityOfWorld(world, 'base:wood')).toBe(before + 1);
    const carrier = world.domain!.units.find((unit) => unit.id === 2)!;
    expect(carrier.status).toBe('idle');
    expect(carrier.task).toBeNull();
    expect(carrier.carriedQuantity).toBe(0);
    expect(checkReservationInvariants(world)).toEqual([]);
  });
});

describe('Issue #146 断路退款失败不得空路径瞬移交付', () => {
  it('取货后断路且入仓失败时保持等待，容量恢复后退回仓库且不写入工地', () => {
    let world = createSettlementWithUnits({ data });
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const buildingId = placed.buildingId!;
    world = removeRoad(world, 4, 4, LOCAL_PLAYER_HAND_ID).world;
    world = {
      ...world,
      stock: [
        { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:stone', quantity: 500, locked: false },
        { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 1, locked: false },
      ],
      domain: {
        ...world.domain!,
        units: [
          ...world.domain!.units.filter((unit) => unit.id !== 2 && unit.id !== 3),
          {
            ...createUnit(77, 'base:carrier', LOCAL_PLAYER_HAND_ID, 1, 4),
            status: 'hauling',
            path: [{ x: 1, y: 4 }],
            pathIndex: 0,
            task: {
              kind: 'haul',
              phase: 'to_source',
              goodId: 'base:wood',
              quantity: 1,
              origin: { x: 1, y: 4 },
              destination: { x: 5, y: 4 },
              targetId: buildingId,
              reservationId: null,
            },
          },
        ],
      },
    };
    const ctx1 = context(1);
    world = advanceHaulTask(world, 77, data, ctx1);
    let unit = world.domain!.units.find((item) => item.id === 77)!;
    expect(unit.task?.phase).toBe('refunding');
    expect(unit.carriedGood).toBe('base:wood');
    expect(unit.carriedQuantity).toBe(1);
    expect(
      ctx1.events.some((event) => event.type === 'world_notice' && event.code === 'warehouse_full'),
    ).toBe(true);
    for (let tick = 2; tick <= 6; tick += 1) {
      const ctx = context(tick);
      world = advanceHaulTask(world, 77, data, ctx);
      unit = world.domain!.units.find((item) => item.id === 77)!;
      expect(unit.x).toBe(1);
      expect(unit.y).toBe(4);
      expect(unit.status).toBe('hauling');
      expect(unit.carriedQuantity).toBe(1);
      expect(world.domain!.buildings.find((b) => b.id === buildingId)?.delivered).toEqual([]);
      expect(
        ctx.events.filter(
          (event) => event.type === 'world_notice' && event.code === 'haul_completed',
        ),
      ).toEqual([]);
    }
    world = {
      ...world,
      stock: world.stock.map((entry) =>
        entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:stone'
          ? { ...entry, quantity: 400 }
          : entry,
      ),
    };
    world = advanceHaulTask(world, 77, data, context(7));
    unit = world.domain!.units.find((item) => item.id === 77)!;
    expect(unit.status).toBe('idle');
    expect(unit.task).toBeNull();
    expect(unit.carriedQuantity).toBe(0);
    expect(quantityOfWorld(world, 'base:wood')).toBe(1);
    expect(world.domain!.buildings.find((b) => b.id === buildingId)?.delivered).toEqual([]);
  });

  it('to_destination 空路径但不在目标格时拒绝结算并退回货物', () => {
    let world = createSettlementWithUnits({ data });
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const buildingId = placed.buildingId!;
    world = removeRoad(world, 4, 4, LOCAL_PLAYER_HAND_ID).world;
    const woodBefore = quantityOfWorld(world, 'base:wood');
    const bogus: UnitState = {
      ...createUnit(78, 'base:carrier', LOCAL_PLAYER_HAND_ID, 1, 4),
      status: 'hauling',
      carriedGood: 'base:wood',
      carriedQuantity: 1,
      path: [],
      pathIndex: 0,
      task: {
        kind: 'haul',
        phase: 'to_destination',
        goodId: 'base:wood',
        quantity: 1,
        origin: { x: 1, y: 4 },
        destination: { x: 5, y: 4 },
        targetId: buildingId,
        reservationId: null,
      },
    };
    world = {
      ...world,
      domain: { ...world.domain!, units: [...world.domain!.units, bogus] },
    };
    world = advanceHaulTask(world, 78, data, context(1));
    const unit = world.domain!.units.find((item) => item.id === 78)!;
    expect(world.domain!.buildings.find((b) => b.id === buildingId)?.delivered).toEqual([]);
    expect(unit.status).toBe('idle');
    expect(unit.task).toBeNull();
    expect(unit.carriedQuantity).toBe(0);
    expect(quantityOfWorld(world, 'base:wood')).toBe(woodBefore + 1);
  });
});
