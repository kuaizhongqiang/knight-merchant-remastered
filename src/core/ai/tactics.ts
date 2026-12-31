/** AI 战术选择：兵种编组、阵型与出击阈值（原创近似）。 */

import type { GameData } from '../data.ts';
import type { UnitState } from '../domain.ts';
import type { SquadState } from '../domain.ts';
import type { AiObservation } from './observation.ts';

const MILITARY_ROLES: ReadonlySet<string> = new Set(['soldier', 'archer', 'knight']);
export const AI_MIN_SQUAD_SIZE = 2;
export const AI_MAX_SQUAD_SIZE = 6;
export const AI_ATTACK_MORALE_FLOOR = 30;

export function isAiMilitaryUnit(unit: UnitState, data: GameData): boolean {
  const role = data.units.get(unit.unitId)?.role;
  return role !== undefined && MILITARY_ROLES.has(role);
}

export function squadMemberIds(observation: AiObservation): ReadonlySet<number> {
  return new Set(observation.ownSquads.flatMap((squad) => squad.unitIds));
}

export function availableMilitaryUnitIds(
  observation: AiObservation,
  data: GameData,
): readonly number[] {
  const inSquad = squadMemberIds(observation);
  return observation.ownUnits
    .filter(
      (unit) => unit.status !== 'dead' && !inSquad.has(unit.id) && isAiMilitaryUnit(unit, data),
    )
    .map((unit) => unit.id)
    .sort((left, right) => left - right);
}

export function chooseFormation(): SquadState['formation'] {
  // 首版 AI 统一使用进攻楔形阵；后续按兵力差细分。
  return 'wedge';
}
