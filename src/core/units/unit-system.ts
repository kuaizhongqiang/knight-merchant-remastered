/** 单位任务编排：每 tick 按稳定 ID 顺序推进搬运/施工/修路任务，预留饱食扣减。 */

import type { GameData } from '../data.ts';
import { advanceBuilderTask } from '../construction/builder-task.ts';
import { advanceRoadTask } from '../construction/road-task.ts';
import { advanceHaulTask } from '../logistics/haul-task.ts';
import { advanceGatherTask } from './gather-task.ts';
import { replaceUnit } from '../logistics/serf.ts';
import { CROWD_SIDESTEP_TICKS, nextPointOf, resolveCrowdBeforeMove } from './crowd.ts';
import { clearSidestepPending } from './movement.ts';
import type { GridPoint, UnitState } from '../domain.ts';

function advanceTo(unit: UnitState, point: GridPoint): UnitState {
  let index = unit.pathIndex;
  while (
    index < unit.path.length &&
    (unit.path[index]!.x !== point.x || unit.path[index]!.y !== point.y)
  ) {
    index += 1;
  }
  return {
    ...clearSidestepPending(unit),
    x: point.x,
    y: point.y,
    pathIndex: index < unit.path.length ? index + 1 : unit.pathIndex,
    waitTicks: unit.waitTicks - CROWD_SIDESTEP_TICKS,
  };
}
import type { SystemContext, WorldState } from '../systems/slots.ts';

export function advanceUnits(
  world: WorldState,
  context: SystemContext,
  data: GameData,
): WorldState {
  const domain = world.domain;
  if (domain === undefined || domain.units.length === 0) return world;
  let next = world;
  const unitIds = domain.units.map((unit) => unit.id).sort((left, right) => left - right);
  for (const unitId of unitIds) {
    let unit = next.domain?.units.find((item) => item.id === unitId);
    if (unit === undefined || unit.status === 'dead') continue;
    const crowd = resolveCrowdBeforeMove(next, unit);
    if (crowd.sidestep || crowd.rerouted) {
      unit = crowd.unit;
      next = replaceUnit(next, unit);
    }
    if (crowd.sidestep && crowd.swapWith !== undefined) {
      const other = next.domain?.units.find((candidate) => candidate.id === crowd.swapWith);
      const targetPoint = nextPointOf(unit);
      if (other !== undefined && targetPoint !== undefined) {
        const origin = { x: unit.x, y: unit.y };
        next = replaceUnit(next, advanceTo(unit, targetPoint));
        next = replaceUnit(next, advanceTo(other, origin));
        continue;
      }
    }
    // 静止占位在最小实现里等待由调度错峰处理（生成/任务派发不强制同格抢占），不阻断任务推进。
    switch (unit.task?.kind) {
      case 'haul':
        next = advanceHaulTask(next, unitId, data, context);
        break;
      case 'build':
        next = advanceBuilderTask(next, unitId, data, context);
        break;
      case 'road':
        next = advanceRoadTask(next, unitId, data);
        break;
      case 'gather':
        next = advanceGatherTask(next, unitId, data, context);
        break;
      default:
        break;
    }
  }
  return next;
}

export function createUnitSystem(data: GameData) {
  return {
    handleTick(world: WorldState, context: SystemContext): WorldState {
      return advanceUnits(world, context, data);
    },
  };
}
