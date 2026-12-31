/** 修路任务（Q-23=A）：建筑工抵达现场开工并推进，完工后才并入连通分量。 */

import type { GameData } from '../data.ts';
import type { GridPoint, UnitState } from '../domain.ts';
import { idleWithoutTask, replaceUnit } from '../logistics/serf.ts';
import { advanceRoadConstruction, startRoadConstruction } from '../roads/road-system.ts';
import { findRoadPath } from '../units/pathfinding.ts';
import { stepMovement } from '../units/movement.ts';
import type { WorldState } from '../systems/slots.ts';

function adjacentRoadPoint(world: WorldState, target: GridPoint): GridPoint | null {
  const roads = world.domain?.roads;
  if (roads === undefined) return null;
  const candidates: GridPoint[] = [
    { x: target.x, y: target.y - 1 },
    { x: target.x + 1, y: target.y },
    { x: target.x, y: target.y + 1 },
    { x: target.x - 1, y: target.y },
  ];
  for (const point of candidates) {
    if (
      roads.cells.some(
        (cell) => cell.x === point.x && cell.y === point.y && cell.status === 'complete',
      )
    ) {
      return point;
    }
  }
  return null;
}

export function assignRoadTask(world: WorldState, unitId: number, target: GridPoint): WorldState {
  const domain = world.domain;
  const unit = domain?.units.find((item) => item.id === unitId);
  if (domain === undefined || unit === undefined || unit.task !== null || unit.status === 'dead') {
    return world;
  }
  const cell = domain.roads.cells.find((item) => item.x === target.x && item.y === target.y);
  if (cell === undefined || cell.status === 'complete' || cell.handId !== unit.handId) {
    return world;
  }
  const site = adjacentRoadPoint(world, target) ?? target;
  const path = findRoadPath(domain.roads, { x: unit.x, y: unit.y }, site);
  if (path === null) return world;
  return replaceUnit(world, {
    ...unit,
    status: 'building',
    path,
    pathIndex: 0,
    waitTicks: 0,
    task: {
      kind: 'road',
      phase: 'to_site',
      targetId: 0,
      goodId: null,
      quantity: 0,
      origin: target,
      destination: site,
      reservationId: null,
    },
  });
}

export function advanceRoadTask(world: WorldState, unitId: number, data: GameData): WorldState {
  const domain = world.domain;
  const unit = domain?.units.find((item) => item.id === unitId);
  if (
    domain === undefined ||
    unit === undefined ||
    unit.task?.kind !== 'road' ||
    unit.task.origin === null
  ) {
    return world;
  }
  const target = unit.task.origin;
  const before = domain.roads.cells.find((item) => item.x === target.x && item.y === target.y);
  if (before === undefined || before.status === 'complete') {
    return replaceUnit(world, idleWithoutTask(unit));
  }
  const moved = stepMovement(unit, domain.roads, data);
  if (!moved.arrived) return replaceUnit(world, moved.unit);

  let next = startRoadConstruction(world, target.x, target.y);
  next = advanceRoadConstruction(next, target.x, target.y, 1);
  const cell = next.domain?.roads.cells.find((item) => item.x === target.x && item.y === target.y);
  if (cell === undefined || cell.status === 'complete') {
    return replaceUnit(next, idleWithoutTask(moved.unit));
  }
  const updated: UnitState = {
    ...moved.unit,
    status: 'building',
    task: { ...unit.task, phase: 'constructing' },
  };
  return replaceUnit(next, updated);
}
