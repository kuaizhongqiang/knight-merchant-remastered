import { describe, expect, it } from 'vitest';
import { createGatherSystem } from '../../src/core/production/gather-system.ts';
import { createProductionSystem } from '../../src/core/production/production-system.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import { createSlotRegistry, registerSystem } from '../../src/core/systems/slots.ts';
import { createSimulation, hashWorld } from '../../src/core/index.ts';
import {
  addCompleteBuilding,
  createGatherWorld,
  createTestGameData,
  quantityOfWorld,
  TEST_GOODS,
} from '../helpers/game.ts';

const data = createTestGameData();

/** 黄金场景：资源点→入库与金矿→中间产物→铸币厂→金币两步链；显式启用 production + movement 槽位。 */
describe('黄金场景：采集与金币两步链', () => {
  const scenario = () => {
    let world = createGatherWorld([
      { id: 2, unitId: 'base:woodcutter', x: 2, y: 2 },
      { id: 3, unitId: 'base:farmer', x: 3, y: 2 },
      { id: 4, unitId: 'base:miner', x: 4, y: 2 },
      { id: 5, unitId: 'base:miner', x: 6, y: 2 },
    ]);
    world = addCompleteBuilding(world, 'base:mint', 4, 0, data, {
      inputStock: [{ goodId: 'base:gold_ore', quantity: 1 }],
    });
    const slotRegistry = registerSystem(
      registerSystem(createSlotRegistry(), 'production', (draft, context) => {
        const gathered = createGatherSystem(data).handleTick(draft, context);
        Object.assign(draft, createProductionSystem(data).handleTick(gathered, context));
      }),
      'movement',
      (draft, context) => Object.assign(draft, createUnitSystem(data).handleTick(draft, context)),
    );
    return createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      knownGoods: TEST_GOODS,
      enabledSlots: ['production', 'movement'],
      initialStock: world.stock,
      ...(world.domain !== undefined ? { domain: world.domain } : {}),
      slotRegistry,
    });
  };

  it('固定种子下原料入库与金币两步链可复现', () => {
    let left = scenario();
    let right = scenario();
    const woodBefore = quantityOfWorld(left.world, 'base:wood');
    for (let tick = 0; tick < 80; tick += 1) {
      left = left.step();
      right = right.step();
    }
    expect(hashWorld(left.world)).toBe(hashWorld(right.world));
    expect(quantityOfWorld(left.world, 'base:wood')).toBeGreaterThan(woodBefore);
    expect(quantityOfWorld(left.world, 'base:gold')).toBeGreaterThan(20);
    expect(quantityOfWorld(left.world, 'base:gold_ore')).toBeGreaterThan(0);
    expect(
      left.world.domain!.map.resourceNodes.find((node) => node.goodId === 'base:wood')?.remaining,
    ).toBeLessThan(5);
  });
});
