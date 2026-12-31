import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID, AI_HAND_ID } from '../../src/contracts/world.ts';
import { combatModifiers, computeDamage, resolveAttack } from '../../src/core/military/combat.ts';
import { formSquad, setSquadTarget } from '../../src/core/military/squad.ts';
import { resolveCombatRound } from '../../src/core/military/combat-system.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { createSettlementWithUnits, createTestGameData } from '../helpers/game.ts';

const data = createTestGameData();

function combatWorld() {
  let world = createSettlementWithUnits();
  const attacker = createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4);
  const defender = createUnit(102, 'base:soldier', AI_HAND_ID, 3, 4);
  world = {
    ...world,
    nextEntityId: 200,
    domain: { ...world.domain!, units: [...world.domain!.units, attacker, defender] },
  };
  return { world, attacker, defender };
}

describe('M5-04 确定性战斗结算', () => {
  it('伤害公式边界、地形与阵型修正均为整数确定性结果', () => {
    const { attacker, defender } = combatWorld();
    const plain = combatModifiers('wedge', 'line', 'base:grass');
    expect(computeDamage(attacker, defender, data, plain)).toBe(2);
    const fortified = combatModifiers('wedge', 'line', 'base:forest');
    expect(fortified.terrainDefense).toBe(2);
    expect(computeDamage(attacker, defender, data, fortified)).toBe(1);
    const weak = { ...attacker, unitId: 'base:recruit' as const };
    expect(
      computeDamage(weak, defender, data, {
        terrainDefense: 10,
        formationAttack: 0,
        formationDefense: 0,
      }),
    ).toBe(1);

    const outcome = resolveAttack(attacker, defender, data, plain);
    expect(outcome.damage).toBe(2);
    expect(outcome.defender.health).toBe(18);
    expect(resolveAttack(attacker, { ...defender, health: 2 }, data, plain).killed).toBe(true);
  });

  it('小队交战按稳定顺序结算并产生伤亡与士气变化', () => {
    let { world } = combatWorld();
    const formedAttacker = formSquad(world, LOCAL_PLAYER_HAND_ID, [101], 'wedge', data);
    expect(formedAttacker.reason).toBeNull();
    world = formedAttacker.world;
    const attackerSquadId = formedAttacker.squad!.id;
    const formedDefender = formSquad(world, AI_HAND_ID, [102], 'line', data);
    world = formedDefender.world;
    const defenderSquadId = formedDefender.squad!.id;
    const ordered = setSquadTarget(world, LOCAL_PLAYER_HAND_ID, attackerSquadId, defenderSquadId);
    expect(ordered.reason).toBeNull();
    world = ordered.world;

    const after = resolveCombatRound(world, data);
    const defenderUnit = after.domain!.units.find((unit) => unit.id === 102)!;
    expect(defenderUnit.health).toBe(18);
    expect(after.domain!.squads.find((squad) => squad.id === defenderSquadId)?.morale).toBeLessThan(
      100,
    );

    const repeat = resolveCombatRound(world, data);
    expect(JSON.stringify(repeat.domain!.units)).toBe(JSON.stringify(after.domain!.units));
  });
});
