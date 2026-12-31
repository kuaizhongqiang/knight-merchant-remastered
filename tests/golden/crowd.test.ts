import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  createSlotRegistry,
  registerSystem,
  type SystemSlot,
} from '../../src/core/systems/slots.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import { createSimulation, hashWorld } from '../../src/core/index.ts';
import { createSettlementWithUnits, createTestGameData, TEST_GOODS } from '../helpers/game.ts';
import { assignHaulTask } from '../../src/core/logistics/haul-task.ts';

const data = createTestGameData();

/** 黄金场景：拥堵与避让固定种子可回放；显式启用 movement 槽位。 */
describe('黄金场景：拥堵与避让', () => {
  const scenario = () => {
    let world = createSettlementWithUnits();
    world = assignHaulTask(world, 2, {
      goodId: 'base:wood',
      quantity: 1,
      source: { x: 5, y: 4 },
      destination: { x: 2, y: 4 },
      handId: LOCAL_PLAYER_HAND_ID,
    });
    const slotRegistry = registerSystem(createSlotRegistry(), 'movement', (draft, context) =>
      Object.assign(draft, createUnitSystem(data).handleTick(draft, context)),
    );
    return createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      knownGoods: TEST_GOODS,
      enabledSlots: ['movement'] as readonly SystemSlot[],
      initialStock: world.stock,
      ...(world.domain !== undefined ? { domain: world.domain } : {}),
      slotRegistry,
    });
  };

  it('固定种子下 40 tick 结果可复现', () => {
    let left = scenario();
    let right = scenario();
    for (let tick = 0; tick < 40; tick += 1) {
      left = left.step();
      right = right.step();
    }
    expect(hashWorld(left.world)).toBe(hashWorld(right.world));
  });
});
