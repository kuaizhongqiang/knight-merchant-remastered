/** 建筑工任务：赴工地→消耗送达材料推进施工→完工释放占用。 */

import type { GameData } from '../data.ts';
import type { GridPoint } from '../domain.ts';
import { isEntranceConnected } from '../buildings/entrance.ts';
import { replaceUnit, idleWithoutTask } from '../logistics/serf.ts';
import { findRoadPath } from '../units/pathfinding.ts';
import { stepMovement } from '../units/movement.ts';
import { completeConstruction } from './construction-state.ts';
import { materialsComplete } from './material-reservation.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

function entranceAdjacentRoad(world: WorldState, entrance: GridPoint): GridPoint | null {
  const roads = world.domain?.roads;
  if (roads === undefined) return null;
  const candidates: GridPoint[] = [
    { x: entrance.x, y: entrance.y - 1 },
    { x: entrance.x + 1, y: entrance.y },
    { x: entrance.x, y: entrance.y + 1 },
    { x: entrance.x - 1, y: entrance.y },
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

export function assignBuilderTask(
  world: WorldState,
  unitId: number,
  buildingEntityId: number,
): WorldState {
  const domain = world.domain;
  const unit = domain?.units.find((item) => item.id === unitId);
  const building = domain?.buildings.find((item) => item.id === buildingEntityId);
  if (
    domain === undefined ||
    unit === undefined ||
    building === undefined ||
    unit.task !== null ||
    unit.status === 'dead' ||
    unit.handId !== building.handId
  ) {
    return world;
  }
  if (building.status === 'complete') return world;
  const site = entranceAdjacentRoad(world, building.entrance);
  if (site === null) return world;
  const path = findRoadPath(domain.roads, { x: unit.x, y: unit.y }, site);
  if (path === null) return world;
  return replaceUnit(world, {
    ...unit,
    status: 'building',
    path,
    pathIndex: 0,
    waitTicks: 0,
    task: {
      kind: 'build',
      phase: 'to_site',
      targetId: buildingEntityId,
      goodId: null,
      quantity: 0,
      origin: site,
      destination: site,
      reservationId: null,
    },
  });
}

export function advanceBuilderTask(
  world: WorldState,
  unitId: number,
  data: GameData,
  context?: SystemContext,
): WorldState {
  const domain = world.domain;
  const unit = domain?.units.find((item) => item.id === unitId);
  if (domain === undefined || unit === undefined || unit.task?.kind !== 'build') return world;
  const buildingIndex = domain.buildings.findIndex((item) => item.id === unit.task!.targetId);
  if (buildingIndex < 0) return replaceUnit(world, idleWithoutTask(unit));
  const building = domain.buildings[buildingIndex]!;
  if (building.status === 'complete') return replaceUnit(world, idleWithoutTask(unit));

  const moved = stepMovement(unit, domain.roads, data);
  if (!moved.arrived) return replaceUnit(world, moved.unit);

  if (!materialsComplete(building, data) || !isEntranceConnected(world, building, data)) {
    context?.events.push({
      tick: context?.tick ?? 0,
      type: 'world_notice',
      code: materialsComplete(building, data) ? 'no_road' : 'no_materials',
      messageKey: materialsComplete(building, data) ? 'alert.no_road' : 'alert.no_materials',
      handId: unit.handId,
    });
    return replaceUnit(world, idleWithoutTask(moved.unit));
  }
  const progress = Math.min(building.requiredTicks, building.progress + 1);
  const finished = progress >= building.requiredTicks && building.requiredTicks > 0;
  const updatedBuilding = finished
    ? completeConstruction({ ...building, progress })
    : { ...building, progress, status: 'constructing' as const, stallReason: null };
  const buildings = domain.buildings.map((item, index) =>
    index === buildingIndex ? updatedBuilding : item,
  );
  let next: WorldState = { ...world, domain: { ...domain, buildings } };
  if (finished) {
    context?.events.push({
      tick: context.tick,
      type: 'world_notice',
      code: 'construction_complete',
      messageKey: 'alert.construction_complete',
      handId: building.handId,
    });
  }
  next = replaceUnit(
    next,
    finished
      ? idleWithoutTask(moved.unit)
      : {
          ...moved.unit,
          status: 'building',
          task: { ...unit.task, phase: 'constructing' },
        },
  );
  return next;
}
