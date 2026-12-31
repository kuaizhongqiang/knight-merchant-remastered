/** 组合根通用派工：为材料齐且入口连通的建筑与未完工道路分派空闲建筑工。 */

import type { GameData } from '../data.ts';
import type { BuildingState, UnitState } from '../domain.ts';
import { isEntranceConnected } from '../buildings/entrance.ts';
import type { WorldState } from '../systems/slots.ts';
import { assignBuilderTask } from './builder-task.ts';
import { materialsComplete } from './material-reservation.ts';
import { assignRoadTask } from './road-task.ts';

function idleBuilder(
  world: WorldState,
  handId: BuildingState['handId'],
  data: GameData,
): UnitState | undefined {
  return (world.domain?.units ?? [])
    .filter(
      (unit) =>
        unit.handId === handId &&
        unit.status === 'idle' &&
        unit.task === null &&
        data.units.get(unit.unitId)?.role === 'builder',
    )
    .sort((left, right) => left.id - right.id)[0];
}

/** 按建筑 ID 与道路 (y,x) 稳定顺序派工；一个建筑工只承担一个任务，已有同目标任务不重复派发。 */
export function dispatchBuilderTasks(world: WorldState, data: GameData): WorldState {
  let next = world;
  const domain = next.domain;
  if (domain === undefined) return next;

  const buildings = [...domain.buildings].sort((left, right) => left.id - right.id);
  for (const building of buildings) {
    if (building.status === 'complete') continue;
    if (!materialsComplete(building, data)) continue;
    if (!isEntranceConnected(next, building, data)) continue;
    const hasBuilder = (next.domain?.units ?? []).some(
      (unit) =>
        unit.status !== 'dead' && unit.task?.kind === 'build' && unit.task.targetId === building.id,
    );
    if (hasBuilder) continue;
    const builder = idleBuilder(next, building.handId, data);
    if (builder === undefined) continue;
    next = assignBuilderTask(next, builder.id, building.id);
  }

  const roads = [...domain.roads.cells].sort((left, right) =>
    left.y !== right.y ? left.y - right.y : left.x - right.x,
  );
  for (const cell of roads) {
    if (cell.status === 'complete') continue;
    const hasBuilder = (next.domain?.units ?? []).some(
      (unit) =>
        unit.status !== 'dead' &&
        unit.task?.kind === 'road' &&
        unit.task.origin?.x === cell.x &&
        unit.task.origin?.y === cell.y,
    );
    if (hasBuilder) continue;
    const builder = idleBuilder(next, cell.handId, data);
    if (builder === undefined) continue;
    next = assignRoadTask(next, builder.id, { x: cell.x, y: cell.y });
  }
  return next;
}
