/** 搬运工/建筑工任务派发入口：按阵营与角色选择空闲单位。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { UnitState } from '../domain.ts';
import type { WorldState } from '../systems/slots.ts';

export function findIdleUnit(
  world: WorldState,
  handId: HandId,
  role: 'carrier' | 'builder',
  data: GameData,
): UnitState | undefined {
  const units = world.domain?.units ?? [];
  return units.find((unit) => {
    if (unit.handId !== handId || unit.status !== 'idle' || unit.task !== null) return false;
    return data.units.get(unit.unitId)?.role === role;
  });
}

export function countUnitsByRole(
  world: WorldState,
  handId: HandId,
  role: string,
  data: GameData,
): number {
  return (world.domain?.units ?? []).filter(
    (unit) => unit.handId === handId && data.units.get(unit.unitId)?.role === role,
  ).length;
}

export function replaceUnit(world: WorldState, unit: UnitState): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  return {
    ...world,
    domain: {
      ...domain,
      units: domain.units.map((current) => (current.id === unit.id ? unit : current)),
    },
  };
}

/** 释放当前任务：清空任务、路径与等待状态并回到 idle；保留携带货物与饱食。 */
export function idleWithoutTask(unit: UnitState): UnitState {
  const { sidestepPending, lastNoticeCode, ...rest } = unit;
  void sidestepPending;
  void lastNoticeCode;
  return {
    ...rest,
    status: 'idle',
    task: null,
    path: [],
    pathIndex: 0,
    waitTicks: 0,
  };
}

export function unitRole(unit: UnitState, data: GameData): string | undefined {
  return data.units.get(unit.unitId as ContentId)?.role;
}
