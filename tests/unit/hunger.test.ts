import { describe, expect, it } from 'vitest';
import { advanceHunger, MEAL_TICKS, MEAL_WAIT_WINDOW } from '../../src/core/population/hunger.ts';
import { distributePendingDemands } from '../../src/core/logistics/distribution.ts';
import { advanceHaulTask } from '../../src/core/logistics/haul-task.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import { SATIETY_EAT_THRESHOLD, SATIETY_MAX_TICKS } from '../../src/core/units/movement.ts';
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

describe('M5-02 饱食、食堂供餐与返岗', () => {
  it('饱食低于 1/4 触发用餐，在食堂进食后恢复并扣食堂库存', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:canteen', 5, 2, data, {
      foodStock: 10,
      foodCapacity: 100,
    });
    world = {
      ...world,
      domain: {
        ...world.domain!,
        units: world.domain!.units.map((unit) =>
          unit.id === 2 ? { ...unit, satiety: SATIETY_EAT_THRESHOLD + 2 } : unit,
        ),
      },
    };
    for (let tick = 1; tick <= 40; tick += 1) {
      world = advanceHunger(world, data, context(tick));
      if (world.domain!.units.find((unit) => unit.id === 2)?.satiety === SATIETY_MAX_TICKS) break;
    }
    const unit = world.domain!.units.find((item) => item.id === 2)!;
    expect(unit.satiety).toBe(SATIETY_MAX_TICKS);
    expect(unit.status).toBe('idle');
    expect(world.domain!.buildings.find((b) => b.buildingId === 'base:canteen')?.foodStock).toBe(9);
  });

  it('食堂无食物时有限等待后返岗，继续扣饱食且缺食物原因只来自供应不足', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:canteen', 5, 2, data, {
      foodStock: 0,
      foodCapacity: 100,
    });
    world = {
      ...world,
      domain: {
        ...world.domain!,
        units: world.domain!.units.map((unit) =>
          unit.id === 2 ? { ...unit, satiety: SATIETY_EAT_THRESHOLD + 1 } : unit,
        ),
      },
    };
    let ticks = 0;
    for (; ticks < 80; ticks += 1) {
      world = advanceHunger(world, data, context(ticks + 1));
      const unit = world.domain!.units.find((item) => item.id === 2)!;
      if (unit.status === 'idle' && unit.task === null && (unit.eatCooldown ?? 0) > 0) break;
    }
    const unit = world.domain!.units.find((item) => item.id === 2)!;
    expect(unit.status).toBe('idle');
    expect(unit.eatCooldown).toBeGreaterThan(0);
    expect(unit.satiety).toBeLessThan(SATIETY_EAT_THRESHOLD);
    expect(ticks).toBeLessThan(MEAL_TICKS + MEAL_WAIT_WINDOW + 20);
    expect(world.domain!.buildings.find((b) => b.buildingId === 'base:canteen')?.stallReason).toBe(
      'no_food',
    );
  });

  it('食堂由普通搬运任务补货并入库到食堂库存', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:canteen', 5, 2, data, {
      foodStock: 0,
      foodCapacity: 100,
    });
    const distributed = distributePendingDemands(world, data);
    expect(distributed.dispatched).toBeGreaterThan(0);
    world = distributed.world;
    const system = createUnitSystem(data);
    for (let tick = 1; tick <= 80; tick += 1) {
      world = system.handleTick(world, context(tick));
    }
    expect(
      world.domain!.buildings.find((b) => b.buildingId === 'base:canteen')?.foodStock,
    ).toBeGreaterThan(0);
  });

  it('手中有货时先完成送达事务再离岗用餐', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:canteen', 5, 2, data, {
      foodStock: 5,
      foodCapacity: 100,
    });
    const carrier = world.domain!.units.find((unit) => unit.id === 2)!;
    const hauling = {
      ...carrier,
      status: 'hauling' as const,
      carriedGood: 'base:wood' as const,
      carriedQuantity: 1,
      satiety: SATIETY_EAT_THRESHOLD - 10,
      path: [
        { x: 2, y: 4 },
        { x: 3, y: 4 },
        { x: 4, y: 4 },
      ],
      pathIndex: 1,
      task: {
        kind: 'haul' as const,
        phase: 'to_destination',
        goodId: 'base:wood' as const,
        quantity: 1,
        origin: { x: 1, y: 4 },
        destination: { x: 4, y: 4 },
        targetId: 0,
        reservationId: null,
      },
    };
    world = {
      ...world,
      domain: { ...world.domain!, units: [hauling, ...world.domain!.units.slice(1)] },
    };
    // 正在搬运时不被饥饿抢占
    const whileCarrying = advanceHunger(world, data, context(1));
    const stillHauling = whileCarrying.domain!.units.find((unit) => unit.id === 2)!;
    expect(stillHauling.task?.kind).toBe('haul');
    expect(stillHauling.carriedQuantity).toBe(1);

    // 送达完成后下一 tick 才转去用餐
    let current = world;
    for (let tick = 2; tick <= 15; tick += 1) {
      current = advanceHaulTask(current, 2, data, context(tick));
    }
    expect(current.domain!.units.find((unit) => unit.id === 2)?.carriedQuantity).toBe(0);
    const afterDelivery = advanceHunger(current, data, context(16));
    expect(afterDelivery.domain!.units.find((unit) => unit.id === 2)?.task?.kind).toBe('eat');
  });
});
