/** 饱食、进食与返岗（Q-24=A、Q-25=A）：饱食上限 20 分钟、低于 1/4 用餐、归零饿死；全受控人形单位均需进食。 */

import type { GameData } from '../data.ts';
import type { BuildingState, GridPoint, UnitState } from '../domain.ts';
import { findRoadPath } from '../units/pathfinding.ts';
import { SATIETY_EAT_THRESHOLD, SATIETY_MAX_TICKS, stepMovement } from '../units/movement.ts';
import { releaseReservation } from '../logistics/reservation.ts';
import { replaceUnit } from '../logistics/serf.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';
import { applyStarvation } from './starvation.ts';
import {
  CANTEEN_FOOD_GOOD,
  completeArmyFoodDeliveries,
  dispatchArmyFood,
  findCanteen,
} from './meal.ts';

/** 一次用餐耗时 tick。 */
export const MEAL_TICKS = 10;
/** 食堂无食物时的有限等待窗口，超时返岗不无限占位。 */
export const MEAL_WAIT_WINDOW = 10;
/** 无法供餐返岗后的再次触发冷却。 */
export const EAT_RETRY_COOLDOWN = 40;

function isCompleteRoad(world: WorldState, point: GridPoint): boolean {
  return (
    world.domain?.roads.cells.some(
      (cell) => cell.x === point.x && cell.y === point.y && cell.status === 'complete',
    ) ?? false
  );
}

function canteenPoint(world: WorldState, canteen: BuildingState): GridPoint | null {
  const roads = (world.domain?.roads.cells ?? []).filter(
    (cell) =>
      cell.status === 'complete' &&
      Math.abs(cell.x - canteen.entrance.x) + Math.abs(cell.y - canteen.entrance.y) === 1,
  );
  const sorted = [...roads].sort((left, right) =>
    left.y !== right.y ? left.y - right.y : left.x - right.x,
  );
  return sorted[0] !== undefined ? { x: sorted[0].x, y: sorted[0].y } : null;
}

function replaceBuilding(world: WorldState, building: BuildingState): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  return {
    ...world,
    domain: {
      ...domain,
      buildings: domain.buildings.map((item) => (item.id === building.id ? building : item)),
    },
  };
}

function startEating(
  world: WorldState,
  unit: UnitState,
  data: GameData,
  context?: SystemContext,
): WorldState {
  let next = world;
  // 中止当前非取放任务并释放预留；手中有货时不抢占（已完成原子取放后才离岗）。
  if (unit.task?.reservationId !== null && unit.task?.reservationId !== undefined) {
    next = releaseReservation(next, unit.task.reservationId);
  }
  const canteen = findCanteen(next, unit.handId, data);
  const point = canteen === undefined ? null : canteenPoint(next, canteen);
  const path =
    point !== null && isCompleteRoad(next, { x: unit.x, y: unit.y })
      ? findRoadPath(next.domain!.roads, { x: unit.x, y: unit.y }, point)
      : null;
  const eating: UnitState = {
    ...unit,
    status: 'eating',
    task: {
      kind: 'eat',
      phase: path !== null ? 'to_canteen' : 'eating',
      targetId: canteen?.id ?? 0,
      goodId: CANTEEN_FOOD_GOOD,
      quantity: 0,
      origin: { x: unit.x, y: unit.y },
      destination: point,
      reservationId: null,
    },
    path: path ?? [],
    pathIndex: 0,
    waitTicks: 0,
  };
  next = replaceUnit(next, eating);
  context?.events.push({
    tick: context?.tick ?? 0,
    type: 'world_notice',
    code: 'workers_eating',
    messageKey: 'alert.workers_eating',
    handId: unit.handId,
  });
  return next;
}

function advanceEating(
  world: WorldState,
  unit: UnitState,
  data: GameData,
  context?: SystemContext,
): WorldState {
  const domain = world.domain;
  if (domain === undefined || unit.task?.kind !== 'eat') return world;
  const task = unit.task;
  if (task.phase === 'to_canteen') {
    const canteen = findCanteen(world, unit.handId, data);
    const point = canteen === undefined ? null : canteenPoint(world, canteen);
    if (point === null) {
      return replaceUnit(world, {
        ...unit,
        task: { ...task, phase: 'eating' },
        path: [],
        pathIndex: 0,
        waitTicks: 0,
      });
    }
    let current = unit;
    if (current.path.length === 0 || current.pathIndex >= current.path.length) {
      const retry = isCompleteRoad(world, { x: current.x, y: current.y })
        ? findRoadPath(domain.roads, { x: current.x, y: current.y }, point)
        : null;
      if (retry === null) {
        return replaceUnit(world, {
          ...current,
          task: { ...task, phase: 'eating', destination: point },
          path: [],
          pathIndex: 0,
          waitTicks: 0,
        });
      }
      current = { ...current, path: retry, pathIndex: 0, waitTicks: 0 };
    }
    const moved = stepMovement(current, domain.roads, data);
    if (!moved.arrived) return replaceUnit(world, moved.unit);
    return replaceUnit(world, {
      ...moved.unit,
      status: 'eating',
      waitTicks: 0,
      task: { ...task, phase: 'eating', destination: point },
    });
  }
  // phase === 'eating'：先等 MEAL_TICKS；无食物则最多等 MEAL_WAIT_WINDOW 后返岗。
  const waitTicks = unit.waitTicks + 1;
  if (waitTicks < MEAL_TICKS) {
    return replaceUnit(world, { ...unit, waitTicks });
  }
  const canteen = findCanteen(world, unit.handId, data);
  if (canteen !== undefined && canteen.foodStock > 0) {
    const updatedCanteen: BuildingState = {
      ...canteen,
      foodStock: canteen.foodStock - 1,
      stallReason: canteen.foodStock - 1 === 0 ? 'no_food' : null,
    };
    return replaceUnit(replaceBuilding(world, updatedCanteen), {
      ...unit,
      satiety: SATIETY_MAX_TICKS,
      status: 'idle',
      task: null,
      waitTicks: 0,
      eatCooldown: 0,
    });
  }
  if (waitTicks < MEAL_TICKS + MEAL_WAIT_WINDOW) {
    return replaceUnit(world, { ...unit, waitTicks });
  }
  context?.events.push({
    tick: context?.tick ?? 0,
    type: 'world_notice',
    code: 'no_food',
    messageKey: 'alert.no_food',
    handId: unit.handId,
  });
  return replaceUnit(world, {
    ...unit,
    status: 'idle',
    task: null,
    waitTicks: 0,
    eatCooldown: EAT_RETRY_COOLDOWN,
  });
}

/** Q-25：已编入小队的军事单位由搬运工送粮，不再自行前往食堂；未编组时仍按平民规则进食。 */
function isInSquad(world: WorldState, unitId: number): boolean {
  return (world.domain?.squads ?? []).some((squad) => squad.unitIds.includes(unitId));
}

/** 每 tick 扣减饱食、推进用餐；全受控人形单位（含预置/训练/士兵）均适用。 */
export function advanceHunger(
  world: WorldState,
  data: GameData,
  context?: SystemContext,
): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  let next = completeArmyFoodDeliveries(world, context);
  const unitIds = (next.domain?.units ?? [])
    .filter((unit) => unit.status !== 'dead')
    .map((unit) => unit.id)
    .sort((left, right) => left - right);
  for (const unitId of unitIds) {
    const unit = next.domain?.units.find((item) => item.id === unitId);
    if (unit === undefined || unit.status === 'dead') continue;
    const satiety = Math.max(0, unit.satiety - 1);
    const eatCooldown = Math.max(0, (unit.eatCooldown ?? 0) - 1);
    let current: UnitState = { ...unit, satiety, eatCooldown };
    next = replaceUnit(next, current);
    if (satiety <= 0) continue;
    if (current.task?.kind === 'eat') {
      next = advanceEating(next, current, data, context);
      continue;
    }
    if (
      satiety < SATIETY_EAT_THRESHOLD &&
      eatCooldown === 0 &&
      current.carriedQuantity === 0 &&
      !isInSquad(next, unitId)
    ) {
      current = next.domain!.units.find((item) => item.id === unitId)!;
      next = startEating(next, current, data, context);
    }
  }
  // 食堂空库存时建筑停工原因显示「缺食物/缺粮」，仅由供应不足触发。
  const canteens = (next.domain?.buildings ?? []).filter(
    (building) =>
      data.buildings.get(building.buildingId)?.role === 'canteen' && building.status === 'complete',
  );
  for (const canteen of canteens) {
    const reason = canteen.foodStock === 0 ? 'no_food' : null;
    if (canteen.stallReason !== reason) {
      next = replaceBuilding(next, { ...canteen, stallReason: reason });
    }
  }
  // 小队士兵低饱食时生成军队送粮需求。
  for (const squad of next.domain?.squads ?? []) {
    next = dispatchArmyFood(next, squad.id, data);
  }
  return applyStarvation(next, context);
}

export function createHungerSystem(data: GameData) {
  return {
    handleTick(world: WorldState, context: SystemContext): WorldState {
      return advanceHunger(world, data, context);
    },
  };
}
