import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createHungerSystem } from '../../src/core/population/hunger.ts';
import { createSimulation, hashWorld } from '../../src/core/index.ts';
import {
  createSlotRegistry,
  registerSystem,
  type SystemSlot,
} from '../../src/core/systems/slots.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { createSettlementWithUnits, createTestGameData, TEST_GOODS } from '../helpers/game.ts';

const data = createTestGameData();

/** 黄金场景：金币招募单位缺食饿死（无食堂、无送粮）；显式启用 logistics 槽位。 */
describe('黄金场景：缺食饿死', () => {
  const scenario = () => {
    const base = createSettlementWithUnits();
    const recruit = {
      ...createUnit(99, 'base:recruit', LOCAL_PLAYER_HAND_ID, 2, 4, 12),
    };
    const world = {
      ...base,
      nextEntityId: 100,
      domain: { ...base.domain!, units: [...base.domain!.units, recruit] },
    };
    const slotRegistry = registerSystem(createSlotRegistry(), 'logistics', (draft, context) =>
      Object.assign(draft, createHungerSystem(data).handleTick(draft, context)),
    );
    return createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      knownGoods: TEST_GOODS,
      enabledSlots: ['logistics'] as readonly SystemSlot[],
      initialStock: world.stock,
      ...(world.domain !== undefined ? { domain: world.domain } : {}),
      slotRegistry,
    });
  };

  it('固定种子下招募单位饿死且结果可复现', () => {
    let left = scenario();
    let right = scenario();
    for (let tick = 0; tick < 20; tick += 1) {
      left = left.step();
      right = right.step();
    }
    expect(hashWorld(left.world)).toBe(hashWorld(right.world));
    expect(left.world.domain!.units.find((unit) => unit.id === 99)?.status).toBe('dead');
    expect(left.world.domain!.units.find((unit) => unit.id === 99)?.satiety).toBe(0);
  });
});
