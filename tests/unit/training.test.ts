import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { advanceTraining, TRAINING_TICKS } from '../../src/core/military/training.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import {
  addCompleteBuilding,
  createSettlementWithUnits,
  createTestGameData,
  quantityOfWorld,
} from '../helpers/game.ts';

const data = createTestGameData();
const context = (tick: number): SystemContext => ({
  tick,
  events: [],
  acceptedCommands: [],
  rejections: [],
  drawRandom: () => 0,
});

function setup(options: { readonly recruit?: boolean; readonly weapon?: number } = {}) {
  let world = createSettlementWithUnits();
  world = addCompleteBuilding(world, 'base:barracks', 5, 2, data, { foodCapacity: 0 });
  if (options.weapon !== undefined) {
    world = {
      ...world,
      stock: [
        ...world.stock.filter((entry) => entry.goodId !== 'base:weapon'),
        ...(options.weapon > 0
          ? [
              {
                handId: LOCAL_PLAYER_HAND_ID,
                goodId: 'base:weapon' as const,
                quantity: options.weapon,
                locked: false,
              },
            ]
          : []),
      ],
    };
  }
  const barracksId = world.domain!.buildings.find((b) => b.buildingId === 'base:barracks')!.id;
  if (options.recruit !== false) {
    world = {
      ...world,
      nextEntityId: world.nextEntityId + 1,
      domain: {
        ...world.domain!,
        units: [...world.domain!.units, createUnit(50, 'base:recruit', LOCAL_PLAYER_HAND_ID, 2, 4)],
      },
    };
  }
  return { world, barracksId };
}

describe('M5-03 兵营训练与停工原因', () => {
  it('消耗新兵与装备训练士兵，装备在完成时绑定到具体单位', () => {
    let { world } = setup({ weapon: 1 });
    const weaponBefore = quantityOfWorld(world, 'base:weapon');
    world = advanceTraining(world, data, context(1));
    expect(world.domain!.trainingQueue).toHaveLength(1);
    expect(quantityOfWorld(world, 'base:weapon')).toBe(weaponBefore - 1);
    expect(world.domain!.units.some((unit) => unit.unitId === 'base:recruit')).toBe(false);
    for (let tick = 2; tick <= TRAINING_TICKS + 2; tick += 1) {
      world = advanceTraining(world, data, context(tick));
    }
    const soldier = world.domain!.units.find((unit) => unit.unitId === 'base:soldier');
    expect(soldier).toBeDefined();
    expect(soldier?.equipmentId).toBe('base:weapon');
    expect(soldier?.health).toBe(20);
    expect(soldier?.handId).toBe(LOCAL_PLAYER_HAND_ID);
    expect(world.domain!.trainingQueue).toHaveLength(0);
  });

  it('兵源不足与缺装备分别停工且原因可读', () => {
    const noRecruit = setup({ recruit: false, weapon: 1 });
    const stalledRecruit = advanceTraining(noRecruit.world, data, context(1));
    expect(
      stalledRecruit.domain!.buildings.find((b) => b.id === noRecruit.barracksId)?.stallReason,
    ).toBe('no_recruit');

    const noEquipment = setup({ weapon: 0 });
    const stalledEquipment = advanceTraining(noEquipment.world, data, context(1));
    expect(
      stalledEquipment.domain!.buildings.find((b) => b.id === noEquipment.barracksId)?.stallReason,
    ).toBe('no_equipment');
    expect(stalledEquipment.domain!.units.some((unit) => unit.unitId === 'base:recruit')).toBe(
      true,
    );
  });
});
