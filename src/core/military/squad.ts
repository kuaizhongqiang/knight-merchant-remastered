/** 小队编组与稳定 ID：军事单位按阵营编入小队，位置取存活成员整数重心。 */

import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { DomainState, GridPoint, SquadState, UnitState } from '../domain.ts';
import type { WorldState } from '../systems/slots.ts';

const MILITARY_ROLES = new Set(['soldier', 'archer', 'knight']);

export type SquadRejection =
  | 'not_military'
  | 'unknown_unit'
  | 'cross_faction'
  | 'already_in_squad'
  | 'unit_dead'
  | 'unknown_squad';

export function isMilitaryUnit(unit: UnitState, data: GameData): boolean {
  const role = data.units.get(unit.unitId)?.role;
  return role !== undefined && MILITARY_ROLES.has(role);
}

export function squadAnchor(units: readonly UnitState[], unitIds: readonly number[]): GridPoint {
  const alive = units.filter((unit) => unitIds.includes(unit.id) && unit.status !== 'dead');
  if (alive.length === 0) return { x: 0, y: 0 };
  const x = Math.floor(alive.reduce((sum, unit) => sum + unit.x, 0) / alive.length);
  const y = Math.floor(alive.reduce((sum, unit) => sum + unit.y, 0) / alive.length);
  return { x, y };
}

export function formSquad(
  world: WorldState,
  handId: HandId,
  unitIds: readonly number[],
  formation: SquadState['formation'],
  data: GameData,
): {
  readonly world: WorldState;
  readonly squad: SquadState | null;
  readonly reason: SquadRejection | null;
} {
  const domain = world.domain;
  if (domain === undefined) return { world, squad: null, reason: 'unknown_unit' };
  const uniqueIds = [...new Set(unitIds)].sort((left, right) => left - right);
  if (uniqueIds.length === 0) return { world, squad: null, reason: 'unknown_unit' };
  const inSquad = new Set(domain.squads.flatMap((squad) => squad.unitIds));
  for (const unitId of uniqueIds) {
    const unit = domain.units.find((item) => item.id === unitId);
    if (unit === undefined) return { world, squad: null, reason: 'unknown_unit' };
    if (unit.handId !== handId) return { world, squad: null, reason: 'cross_faction' };
    if (unit.status === 'dead') return { world, squad: null, reason: 'unit_dead' };
    if (!isMilitaryUnit(unit, data)) return { world, squad: null, reason: 'not_military' };
    if (inSquad.has(unitId)) return { world, squad: null, reason: 'already_in_squad' };
  }
  const id = world.nextEntityId;
  const anchor = squadAnchor(domain.units, uniqueIds);
  const squad: SquadState = {
    id,
    handId,
    unitIds: uniqueIds,
    x: anchor.x,
    y: anchor.y,
    formation,
    morale: 100,
    targetSquadId: null,
  };
  return {
    world: {
      ...world,
      nextEntityId: id + 1,
      domain: { ...domain, squads: [...domain.squads, squad] },
    },
    squad,
    reason: null,
  };
}

export function setSquadTarget(
  world: WorldState,
  handId: HandId,
  squadId: number,
  targetSquadId: number,
): { readonly world: WorldState; readonly reason: SquadRejection | null } {
  const domain = world.domain;
  if (domain === undefined) return { world, reason: 'unknown_squad' };
  const squad = domain.squads.find((item) => item.id === squadId);
  const target = domain.squads.find((item) => item.id === targetSquadId);
  if (squad === undefined || target === undefined) return { world, reason: 'unknown_squad' };
  if (squad.handId !== handId) return { world, reason: 'cross_faction' };
  if (target.handId === squad.handId) return { world, reason: 'cross_faction' };
  return {
    world: {
      ...world,
      domain: {
        ...domain,
        squads: domain.squads.map((item) =>
          item.id === squadId ? { ...item, targetSquadId } : item,
        ),
      },
    },
    reason: null,
  };
}

/** 刷新各小队位置与存活成员；全灭小队保留记录但清空目标。 */
export function refreshSquads(domain: DomainState): DomainState {
  if (domain.squads.length === 0) return domain;
  const squads = domain.squads.map((squad) => {
    const aliveIds = squad.unitIds.filter((unitId) => {
      const unit = domain.units.find((item) => item.id === unitId);
      return unit !== undefined && unit.status !== 'dead';
    });
    const anchor = squadAnchor(domain.units, squad.unitIds);
    return {
      ...squad,
      x: anchor.x,
      y: anchor.y,
      targetSquadId: aliveIds.length === 0 ? null : squad.targetSquadId,
    };
  });
  return { ...domain, squads };
}

export function aliveSquadUnits(domain: DomainState, squad: SquadState): readonly UnitState[] {
  return squad.unitIds
    .map((unitId) => domain.units.find((unit) => unit.id === unitId))
    .filter((unit): unit is UnitState => unit !== undefined && unit.status !== 'dead')
    .sort((left, right) => left.id - right.id);
}
