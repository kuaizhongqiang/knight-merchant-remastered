/** 确定性战斗结算：整数伤害、地形与阵型修正，攻击力/防御力来自兵种内容。 */

import type { GameData } from '../data.ts';
import type { SquadState, UnitState } from '../domain.ts';
import { formationAttackBonus, formationDefenseBonus } from './formation.ts';

export interface CombatModifiers {
  readonly terrainDefense: number;
  readonly formationAttack: number;
  readonly formationDefense: number;
}

export function terrainDefenseAt(terrainId: string | undefined): number {
  if (terrainId === 'base:forest') return 2;
  if (terrainId === 'base:rock') return 1;
  return 0;
}

export function combatModifiers(
  attackerFormation: SquadState['formation'],
  defenderFormation: SquadState['formation'],
  defenderTerrain: string | undefined,
): CombatModifiers {
  return {
    terrainDefense: terrainDefenseAt(defenderTerrain),
    formationAttack: formationAttackBonus(attackerFormation),
    formationDefense: formationDefenseBonus(defenderFormation),
  };
}

export function attackPower(unit: UnitState, data: GameData): number {
  return data.units.get(unit.unitId)?.attack ?? 1;
}

export function defensePower(unit: UnitState, data: GameData): number {
  return data.units.get(unit.unitId)?.defense ?? 0;
}

export function baseHealth(unit: UnitState, data: GameData): number {
  return unit.health ?? data.units.get(unit.unitId)?.health ?? 10;
}

/** 远程兵种（Issue #163）：射击无视目标阵型防御加成。 */
export const RANGED_COMBAT_ROLES = new Set(['archer', 'bowman', 'crossbowman']);
/** 骑兵兵种（Issue #163）：冲锋攻击 +1（原创近似，待 P-4/样张核验）。 */
export const MOUNTED_COMBAT_ROLES = new Set(['knight', 'scout']);
export const MOUNTED_CHARGE_BONUS = 1;

/** 伤害 = max(1, 攻击 + 阵型攻击修正 + 骑兵冲锋 - (防御 + 地形修正 + 阵型防御修正；远程无视阵型防御))。 */
export function computeDamage(
  attacker: UnitState,
  defender: UnitState,
  data: GameData,
  modifiers: CombatModifiers,
): number {
  const role = data.units.get(attacker.unitId)?.role;
  const ranged = role !== undefined && RANGED_COMBAT_ROLES.has(role);
  const mounted = role !== undefined && MOUNTED_COMBAT_ROLES.has(role);
  const attack =
    attackPower(attacker, data) + modifiers.formationAttack + (mounted ? MOUNTED_CHARGE_BONUS : 0);
  const defense =
    defensePower(defender, data) +
    modifiers.terrainDefense +
    (ranged ? 0 : modifiers.formationDefense);
  return Math.max(1, attack - defense);
}

export interface AttackOutcome {
  readonly defender: UnitState;
  readonly damage: number;
  readonly killed: boolean;
}

export function resolveAttack(
  attacker: UnitState,
  defender: UnitState,
  data: GameData,
  modifiers: CombatModifiers,
  tick?: number,
): AttackOutcome {
  const damage = computeDamage(attacker, defender, data, modifiers);
  const health = baseHealth(defender, data) - damage;
  if (health <= 0) {
    return {
      defender: {
        ...defender,
        health: 0,
        status: 'dead',
        task: null,
        path: [],
        pathIndex: 0,
        ...(tick !== undefined ? { lastHitTick: tick } : {}),
      },
      damage,
      killed: true,
    };
  }
  return {
    defender: { ...defender, health, ...(tick !== undefined ? { lastHitTick: tick } : {}) },
    damage,
    killed: false,
  };
}
