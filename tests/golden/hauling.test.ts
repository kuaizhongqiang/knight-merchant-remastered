import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createTransportSystem } from '../../src/core/logistics/transport-system.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import { createSlotRegistry, registerSystem } from '../../src/core/systems/slots.ts';
import { createSimulation, hashWorld } from '../../src/core/index.ts';
import {
  createSettlementWithUnits,
  createTestGameData,
  quantityOfWorld,
  TEST_GOODS,
} from '../helpers/game.ts';

const data = createTestGameData();

/** 黄金场景：固定命令序列下的货物流与哈希；显式启用 logistics + movement 槽位。 */
describe('黄金场景：搬运与运输派发', () => {
  const scenario = () => {
    const world = createSettlementWithUnits();
    const slotRegistry = registerSystem(
      registerSystem(createSlotRegistry(), 'logistics', (draft, context) =>
        Object.assign(draft, createTransportSystem(data).handleTick(draft, context)),
      ),
      'movement',
      (draft, context) => Object.assign(draft, createUnitSystem(data).handleTick(draft, context)),
    );
    return createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      knownGoods: TEST_GOODS,
      enabledSlots: ['logistics', 'movement'],
      initialStock: world.stock,
      ...(world.domain !== undefined ? { domain: world.domain } : {}),
      slotRegistry,
    });
  };

  it('固定命令序列产生可复现货物流与稳定哈希', () => {
    const run = () => {
      let current = scenario();
      const woodBefore = quantityOfWorld(current.world, 'base:wood');
      current = current.submit({
        commandId: current.commandQueue.nextCommandId,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'DISPATCH_HAUL',
        payload: { goodId: 'base:wood', fromX: 1, fromY: 4, toX: 5, toY: 4 },
      });
      for (let tick = 0; tick < 40; tick += 1) current = current.step();
      return { world: current.world, woodBefore };
    };
    const first = run();
    const second = run();
    expect(hashWorld(first.world)).toBe(hashWorld(second.world));
    expect(first.world.domain!.units.find((unit) => unit.id === 2)?.task).toBeNull();
    expect(first.world.domain!.units.find((unit) => unit.id === 2)?.carriedGood).toBeNull();
    expect(quantityOfWorld(first.world, 'base:wood')).toBe(first.woodBefore);
  });
});
