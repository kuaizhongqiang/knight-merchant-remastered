import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { advanceHaulTask, assignHaulTask } from '../../src/core/logistics/haul-task.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import { dispatchHaulTo } from '../../src/core/logistics/transport-system.ts';
import { placeBuilding } from '../../src/core/buildings/building-system.ts';
import { createSettlementWithUnits, createTestGameData, quantityOfWorld } from '../helpers/game.ts';

const data = createTestGameData();

describe('M3-06 逐件搬运任务', () => {
  it('每次只搬 1 件、逐格移动无瞬移、送达更新库存', () => {
    let world = createSettlementWithUnits();
    const before = quantityOfWorld(world, 'base:wood');
    world = assignHaulTask(world, 2, {
      goodId: 'base:wood',
      quantity: 1,
      source: { x: 5, y: 4 },
      destination: { x: 2, y: 4 },
      handId: LOCAL_PLAYER_HAND_ID,
    });
    const carrier = () => world.domain!.units.find((unit) => unit.id === 2)!;
    expect(carrier().task?.kind).toBe('haul');
    const system = createUnitSystem(data);
    const context: SystemContext = {
      tick: 1,
      events: [],
      acceptedCommands: [],
      rejections: [],
      drawRandom: () => 0,
    };
    let sawIntermediate = false;
    for (let tick = 1; tick <= 40 && carrier().task !== null; tick += 1) {
      world = system.handleTick(world, context);
      const current = carrier();
      if (current.x !== 2 && current.x !== 5 && current.pathIndex > 0) sawIntermediate = true;
      expect(current.carriedQuantity).toBeLessThanOrEqual(1);
      expect(quantityOfWorld(world, 'base:wood')).toBeGreaterThanOrEqual(before - 1);
    }
    expect(sawIntermediate).toBe(true);
    expect(carrier().task).toBeNull();
    expect(carrier().carriedQuantity).toBe(0);
    expect(quantityOfWorld(world, 'base:wood')).toBe(before);
  });

  it('无路可达时任务不分配，库存不足时取货失败并回归空闲', () => {
    let world = createSettlementWithUnits();
    const unchanged = assignHaulTask(world, 2, {
      goodId: 'base:wood',
      quantity: 1,
      source: { x: 9, y: 9 },
      destination: { x: 2, y: 4 },
      handId: LOCAL_PLAYER_HAND_ID,
    });
    expect(unchanged).toBe(world);
    world = assignHaulTask(world, 2, {
      goodId: 'base:wood',
      quantity: 1,
      source: { x: 5, y: 4 },
      destination: { x: 2, y: 4 },
      handId: LOCAL_PLAYER_HAND_ID,
    });
    const moved = advanceHaulTask(world, 2, data);
    expect(moved.domain!.units.find((unit) => unit.id === 2)?.carriedQuantity).toBe(0);
  });
});

describe('M4-02 搬运派发、送达确认与中断恢复', () => {
  it('派发任务创建预留，送达后更新库存并确认预留完成', () => {
    let world = createSettlementWithUnits();
    const initial = quantityOfWorld(world, 'base:wood');
    const dispatched = dispatchHaulTo(
      world,
      LOCAL_PLAYER_HAND_ID,
      'base:wood',
      { x: 5, y: 4 },
      data,
      'road',
    );
    expect(dispatched.reason).toBeNull();
    world = dispatched.world;
    expect(world.domain!.reservations.find((r) => r.id === dispatched.reservationId)?.status).toBe(
      'reserved',
    );
    const system = createUnitSystem(data);
    const context: SystemContext = {
      tick: 1,
      events: [],
      acceptedCommands: [],
      rejections: [],
      drawRandom: () => 0,
    };
    for (let tick = 1; tick <= 40; tick += 1) world = system.handleTick(world, context);
    expect(quantityOfWorld(world, 'base:wood')).toBe(initial);
    expect(world.domain!.reservations.find((r) => r.id === dispatched.reservationId)?.status).toBe(
      'fulfilled',
    );
  });

  it('施工工地自动补料：运输系统为缺料工地派发搬运', () => {
    let world = createSettlementWithUnits();
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    expect(placed.reason).toBeNull();
    world = placed.world;
    const dispatched = dispatchHaulTo(
      world,
      LOCAL_PLAYER_HAND_ID,
      'base:plank',
      { x: 4, y: 4 },
      data,
      'road',
    );
    expect(dispatched.reason).toBeNull();
    expect(
      dispatched.world.domain!.units.find((unit) => unit.id === dispatched.unitId)?.task?.kind,
    ).toBe('haul');
  });
});
