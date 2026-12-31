import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createProductionSystem } from '../../src/core/production/production-system.ts';
import { createSimulation, hashWorld } from '../../src/core/index.ts';
import { createSlotRegistry, registerSystem } from '../../src/core/systems/slots.ts';
import {
  addCompleteBuilding,
  createSettlementWithUnits,
  quantityOfWorld,
  TEST_GOODS,
} from '../helpers/game.ts';
import { createTestGameData } from '../helpers/game.ts';

const data = createTestGameData();

/** 黄金场景：固定种子下两段生产链（原木→木板、金矿石→金币）哈希与库存快照；显式启用 production 槽位。 */
describe('黄金场景：生产链', () => {
  const scenario = () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:sawmill', 3, 2, data, {
      inputStock: [{ goodId: 'base:wood', quantity: 2 }],
    });
    world = addCompleteBuilding(world, 'base:mint', 5, 2, data, {
      inputStock: [{ goodId: 'base:gold_ore', quantity: 1 }],
    });
    const slotRegistry = registerSystem(createSlotRegistry(), 'production', (draft, context) =>
      Object.assign(draft, createProductionSystem(data).handleTick(draft, context)),
    );
    const simulation = createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      knownGoods: TEST_GOODS,
      enabledSlots: ['production'],
      initialStock: world.stock,
      ...(world.domain !== undefined ? { domain: world.domain } : {}),
      slotRegistry,
    });
    return simulation;
  };

  it('固定种子运行 26 tick 后两段链产出可复现', () => {
    let left = scenario();
    let right = scenario();
    for (let tick = 0; tick < 26; tick += 1) {
      left = left.step();
      right = right.step();
    }
    expect(hashWorld(left.world)).toBe(hashWorld(right.world));
    expect(quantityOfWorld(left.world, 'base:plank')).toBe(102);
    expect(quantityOfWorld(left.world, 'base:gold')).toBe(21);
    expect(left.world.stock.filter((entry) => entry.handId === LOCAL_PLAYER_HAND_ID)).toEqual(
      right.world.stock.filter((entry) => entry.handId === LOCAL_PLAYER_HAND_ID),
    );
  });
});
