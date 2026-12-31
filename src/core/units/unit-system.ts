/** 单位任务编排：每 tick 按稳定 ID 顺序推进搬运/施工/修路/采集任务；进食与编队移动分别在 hunger/combat 处理。 */

import type { GameData } from '../data.ts';
import type { UnitState } from '../domain.ts';
import { advanceBuilderTask } from '../construction/builder-task.ts';
import { advanceRoadTask } from '../construction/road-task.ts';
import { advanceHaulTask } from '../logistics/haul-task.ts';
import { advanceGatherTask } from './gather-task.ts';
import { replaceUnit } from '../logistics/serf.ts';
import { nextPointOf, resolveCrowdBeforeMove, tileOccupants } from './crowd.ts';
import { clearSidestepPending, stepMovement } from './movement.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

function nextIndexPast(unit: UnitState, point: { readonly x: number; readonly y: number }): number {
  let index = unit.pathIndex;
  while (
    index < unit.path.length &&
    (unit.path[index]!.x !== point.x || unit.path[index]!.y !== point.y)
  ) {
    index += 1;
  }
  return index < unit.path.length ? index + 1 : unit.pathIndex;
}

/** 侧身延迟到期后的显式交换：双方同时换位并清除标记，保证任意 tick 每格最多 1 单位。 */
function swapSidestep(world: WorldState, first: UnitState, second: UnitState): WorldState {
  const firstTarget = nextPointOf(first);
  const secondTarget = nextPointOf(second);
  if (
    firstTarget === undefined ||
    secondTarget === undefined ||
    firstTarget.x !== second.x ||
    firstTarget.y !== second.y ||
    secondTarget.x !== first.x ||
    secondTarget.y !== first.y
  ) {
    return world;
  }
  const movedFirst: UnitState = {
    ...clearSidestepPending(first),
    x: second.x,
    y: second.y,
    pathIndex: nextIndexPast(first, firstTarget),
    waitTicks: 0,
  };
  const movedSecond: UnitState = {
    ...clearSidestepPending(second),
    x: first.x,
    y: first.y,
    pathIndex: nextIndexPast(second, secondTarget),
    waitTicks: 0,
  };
  return replaceUnit(replaceUnit(world, movedFirst), movedSecond);
}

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
    if (unit.sidestepPending === true) {
      if (unit.waitTicks < 0) {
        next = replaceUnit(next, { ...unit, waitTicks: unit.waitTicks + 1 });
        continue;
      }
      const targetPoint = nextPointOf(unit);
      const occupant =
        targetPoint === undefined
          ? undefined
          : tileOccupants(next, targetPoint.x, targetPoint.y, unit.id)[0];
      if (
        occupant !== undefined &&
        occupant.sidestepPending === true &&
        nextPointOf(occupant)?.x === unit.x &&
        nextPointOf(occupant)?.y === unit.y
      ) {
        if (occupant.waitTicks >= 0) next = swapSidestep(next, unit, occupant);
        continue;
      }
    }
    const crowd = resolveCrowdBeforeMove(next, unit);
    if (crowd.sidestep || crowd.rerouted) {
      unit = crowd.unit;
      next = replaceUnit(next, unit);
    }
    // 迎面侧身只扣一次 10 tick；本 tick 原地承受延迟，后续由 stepMovement/显式交换推进，不瞬移。
    if (crowd.sidestep && !crowd.rerouted) continue;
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
      case 'eat':
      case 'squad':
        // 进食移动由 logistics 槽位的 hunger 系统推进，此处不得二次 stepMovement。
        break;
      default:
        if (unit.task === null && unit.path.length > unit.pathIndex) {
          next = replaceUnit(next, stepMovement(unit, domain.roads, data).unit);
        }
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
