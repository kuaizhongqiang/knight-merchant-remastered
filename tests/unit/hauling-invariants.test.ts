import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { dispatchHaulTo } from '../../src/core/logistics/transport-system.ts';
import { totalStock } from '../../src/core/inventory/inventory.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import { createSettlementWithUnits, createTestGameData } from '../helpers/game.ts';

const data = createTestGameData();
const context = (tick: number): SystemContext => ({
  tick,
  events: [],
  acceptedCommands: [],
  rejections: [],
  drawRandom: () => 0,
});

function carriedTotal(world: ReturnType<typeof createSettlementWithUnits>): number {
  return world.domain!.units.reduce((sum, unit) => sum + unit.carriedQuantity, 0);
}

describe('M4-02 搬运守恒不变量', () => {
  it('仓库 + 在途货物总量守恒，送达后预留完成且无负库存', () => {
    let world = createSettlementWithUnits();
    const initial = totalStock(world, LOCAL_PLAYER_HAND_ID);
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
    const reservationId = dispatched.reservationId!;
    const system = createUnitSystem(data);
    for (let tick = 1; tick <= 60; tick += 1) {
      world = system.handleTick(world, context(tick));
      expect(totalStock(world, LOCAL_PLAYER_HAND_ID) + carriedTotal(world)).toBe(initial);
      for (const entry of world.stock) expect(entry.quantity).toBeGreaterThanOrEqual(0);
    }
    expect(world.domain!.units.find((unit) => unit.id === 2)?.task).toBeNull();
    expect(
      world.domain!.reservations.find((reservation) => reservation.id === reservationId)?.status,
    ).toBe('fulfilled');
    expect(totalStock(world, LOCAL_PLAYER_HAND_ID)).toBe(initial);
  });

  it('道路中断时在途货物退回仓库，预留取消且守恒不破坏', () => {
    let world = createSettlementWithUnits();
    const initial = totalStock(world, LOCAL_PLAYER_HAND_ID);
    const dispatched = dispatchHaulTo(
      world,
      LOCAL_PLAYER_HAND_ID,
      'base:wood',
      { x: 5, y: 4 },
      data,
      'road',
    );
    world = dispatched.world;
    const system = createUnitSystem(data);
    // 走到途中
    for (let tick = 1; tick <= 4; tick += 1) {
      world = system.handleTick(world, context(tick));
    }
    // 拆断中间道路（3,4），重算连通并继续 tick
    const cells = world.domain!.roads.cells.filter((cell) => !(cell.x === 3 && cell.y === 4));
    world = {
      ...world,
      domain: {
        ...world.domain!,
        roads: {
          ...world.domain!.roads,
          cells,
          version: world.domain!.roads.version + 1,
        },
      },
    };
    for (let tick = 5; tick <= 40; tick += 1) {
      world = system.handleTick(world, context(tick));
      expect(totalStock(world, LOCAL_PLAYER_HAND_ID) + carriedTotal(world)).toBe(initial);
    }
    expect(world.domain!.units.find((unit) => unit.id === 2)?.task).toBeNull();
    expect(totalStock(world, LOCAL_PLAYER_HAND_ID)).toBe(initial);
    expect(
      world.domain!.reservations.find((reservation) => reservation.id === dispatched.reservationId)
        ?.status,
    ).toBe('cancelled');
  });
});
