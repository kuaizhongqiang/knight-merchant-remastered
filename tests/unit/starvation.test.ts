import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { advanceHunger } from '../../src/core/population/hunger.ts';
import { applyStarvation } from '../../src/core/population/starvation.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import { createSettlementWithUnits, createTestGameData, quantityOfWorld } from '../helpers/game.ts';

const data = createTestGameData();
const context = (tick: number): SystemContext => ({
  tick,
  events: [],
  acceptedCommands: [],
  rejections: [],
  drawRandom: () => 0,
});

describe('M5-02 饿死判定', () => {
  it('饱食归零死亡并产生事件，携带货物退回仓库保持守恒', () => {
    let world = createSettlementWithUnits();
    const woodBefore = quantityOfWorld(world, 'base:wood');
    world = {
      ...world,
      domain: {
        ...world.domain!,
        units: world.domain!.units.map((unit) =>
          unit.id === 2
            ? { ...unit, satiety: 1, carriedGood: 'base:wood' as const, carriedQuantity: 1 }
            : unit,
        ),
      },
    };
    const ctx = context(1);
    world = advanceHunger(world, data, ctx);
    expect(world.domain!.units.find((unit) => unit.id === 2)?.status).toBe('dead');
    expect(world.domain!.units.find((unit) => unit.id === 2)?.satiety).toBe(0);
    expect(
      ctx.events.some((event) => event.type === 'world_notice' && event.code === 'unit_starved'),
    ).toBe(true);
    expect(quantityOfWorld(world, 'base:wood')).toBe(woodBefore + 1);
  });

  it('重复结算不重复触发死亡事件', () => {
    let world = createSettlementWithUnits();
    world = {
      ...world,
      domain: {
        ...world.domain!,
        units: world.domain!.units.map((unit) => (unit.id === 2 ? { ...unit, satiety: 0 } : unit)),
      },
    };
    const once = applyStarvation(world, context(1));
    const twice = applyStarvation(once, context(2));
    expect(twice).toBe(once);
    expect(once.domain!.units.find((unit) => unit.id === 2)?.handId).toBe(LOCAL_PLAYER_HAND_ID);
  });
});
