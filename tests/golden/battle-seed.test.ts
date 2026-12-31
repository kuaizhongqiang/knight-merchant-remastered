import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createCombatSystem } from '../../src/core/military/combat-system.ts';
import { formSquad, setSquadTarget } from '../../src/core/military/squad.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { createSlotRegistry, registerSystem } from '../../src/core/systems/slots.ts';
import { createSimulation, hashWorld } from '../../src/core/index.ts';
import { createSettlementWithUnits, createTestGameData, TEST_GOODS } from '../helpers/game.ts';

const data = createTestGameData();

/** 黄金场景：固定种子战斗回放；显式启用 combat 槽位。 */
describe('黄金场景：固定种子战斗回放', () => {
  const scenario = () => {
    let world = createSettlementWithUnits();
    const units = [
      createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4),
      createUnit(102, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 3),
      createUnit(201, 'base:soldier', AI_HAND_ID, 3, 4),
      createUnit(202, 'base:soldier', AI_HAND_ID, 3, 3),
    ];
    world = {
      ...world,
      nextEntityId: 300,
      domain: { ...world.domain!, units: [...world.domain!.units, ...units] },
    };
    const attacker = formSquad(world, LOCAL_PLAYER_HAND_ID, [101, 102], 'wedge', data);
    world = attacker.world;
    const defender = formSquad(world, AI_HAND_ID, [201, 202], 'line', data);
    world = defender.world;
    const ordered = setSquadTarget(
      world,
      LOCAL_PLAYER_HAND_ID,
      attacker.squad!.id,
      defender.squad!.id,
    );
    world = ordered.world;
    const slotRegistry = registerSystem(createSlotRegistry(), 'combat', (draft, context) =>
      Object.assign(draft, createCombatSystem(data).handleTick(draft, context)),
    );
    return createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      knownGoods: TEST_GOODS,
      enabledSlots: ['combat'],
      initialStock: world.stock,
      ...(world.domain !== undefined ? { domain: world.domain } : {}),
      slotRegistry,
    });
  };

  it('固定种子下战斗可回放且产生战损', () => {
    let left = scenario();
    let right = scenario();
    for (let tick = 0; tick < 30; tick += 1) {
      left = left.step();
      right = right.step();
    }
    expect(hashWorld(left.world)).toBe(hashWorld(right.world));
    const aiAlive = left.world.domain!.units.filter(
      (unit) => unit.handId === AI_HAND_ID && unit.status !== 'dead',
    );
    const allAi = left.world.domain!.units.filter((unit) => unit.handId === AI_HAND_ID);
    expect(aiAlive.length).toBeLessThan(allAi.length);
  });
});
