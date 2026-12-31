/** 人形单位定义与饱食状态预留（Q-24=A：全部受控人形单位均需进食）。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { UnitState, UnitStatus, UnitTask } from '../domain.ts';
import { SATIETY_MAX_TICKS } from './movement.ts';

export function createUnit(
  id: number,
  unitId: ContentId,
  handId: HandId,
  x: number,
  y: number,
  satiety = SATIETY_MAX_TICKS,
): UnitState {
  return {
    id,
    unitId,
    handId,
    x,
    y,
    satiety,
    status: 'idle',
    task: null,
    carriedGood: null,
    carriedQuantity: 0,
    path: [],
    pathIndex: 0,
    waitTicks: 0,
    equipmentId: null,
  };
}

export function withUnitTask(
  unit: UnitState,
  task: UnitTask | null,
  status: UnitStatus,
): UnitState {
  return {
    ...unit,
    task,
    status,
    path: [],
    pathIndex: 0,
    waitTicks: 0,
  };
}

export function findUnit(units: readonly UnitState[], id: number): UnitState | undefined {
  return units.find((unit) => unit.id === id);
}

export function updateUnit(
  world: { readonly domain?: { readonly units: readonly UnitState[] } },
  id: number,
  update: (unit: UnitState) => UnitState,
): readonly UnitState[] {
  return (world.domain?.units ?? []).map((unit) => (unit.id === id ? update(unit) : unit));
}
