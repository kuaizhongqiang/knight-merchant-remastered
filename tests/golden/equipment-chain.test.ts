import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createProductionSystem } from '../../src/core/production/production-system.ts';
import { advanceTraining } from '../../src/core/military/training.ts';
import { createTransportSystem } from '../../src/core/logistics/transport-system.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import { createSlotRegistry, registerSystem } from '../../src/core/systems/slots.ts';
import { createSimulation, hashWorld } from '../../src/core/index.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import {
  addCompleteBuilding,
  createSettlementWithUnits,
  createTestGameData,
  TEST_GOODS,
} from '../helpers/game.ts';

const data = createTestGameData();

/** 黄金场景：铁矿石→铁锭→武器→兵营训练士兵并绑定装备；显式启用 production 槽位。 */
describe('黄金场景：军备链与训练', () => {
  const scenario = () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:smelter', 3, 2, data, {
      inputStock: [{ goodId: 'base:iron_ore', quantity: 2 }],
    });
    world = addCompleteBuilding(world, 'base:barracks', 5, 2, data, { foodCapacity: 0 });
    world = {
      ...world,
      nextEntityId: world.nextEntityId + 1,
      domain: {
        ...world.domain!,
        units: [...world.domain!.units, createUnit(60, 'base:recruit', LOCAL_PLAYER_HAND_ID, 2, 4)],
      },
    };
    const production = createProductionSystem(data);
    const transport = createTransportSystem(data);
    const units = createUnitSystem(data);
    const slotRegistry = registerSystem(
      registerSystem(
        registerSystem(createSlotRegistry(), 'production', (draft, context) => {
          const produced = production.handleTick(draft, context);
          Object.assign(draft, produced);
          Object.assign(draft, advanceTraining(draft, data, context));
        }),
        'logistics',
        (draft, context) => Object.assign(draft, transport.handleTick(draft, context)),
      ),
      'movement',
      (draft, context) => Object.assign(draft, units.handleTick(draft, context)),
    );
    return createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      knownGoods: TEST_GOODS,
      enabledSlots: ['production', 'logistics', 'movement'],
      initialStock: world.stock,
      ...(world.domain !== undefined ? { domain: world.domain } : {}),
      slotRegistry,
    });
  };

  it('固定种子下军备链产出武器并训练出绑定装备的士兵', () => {
    let left = scenario();
    let right = scenario();
    for (let tick = 0; tick < 120; tick += 1) {
      left = left.step();
      right = right.step();
    }
    expect(hashWorld(left.world)).toBe(hashWorld(right.world));
    const soldier = left.world.domain!.units.find((unit) => unit.unitId === 'base:soldier');
    expect(soldier).toBeDefined();
    expect(soldier?.equipmentId).toBe('base:weapon');
    expect(left.world.domain!.units.some((unit) => unit.unitId === 'base:recruit')).toBe(false);
  });
});
