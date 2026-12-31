/** 搬运工逐件运输任务：取货→沿路→送达，无瞬移、无负库存、每次 1 件。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { BuildingState, GridPoint, UnitState, UnitTask } from '../domain.ts';
import { addGoods, removeGoods } from '../inventory/inventory.ts';
import { warehouseCapacity } from '../inventory/warehouse.ts';
import { findRoadPath } from '../units/pathfinding.ts';
import { stepMovement } from '../units/movement.ts';
import { idleWithoutTask, replaceUnit } from './serf.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

function withNotice(
  unit: UnitState,
  context: SystemContext | undefined,
  code: string,
  handId: HandId,
): UnitState {
  if (context !== undefined && unit.lastNoticeCode !== code) {
    context.events.push({
      tick: context.tick,
      type: 'world_notice',
      code,
      messageKey: `alert.${code}`,
      handId,
    });
  }
  return { ...unit, lastNoticeCode: code };
}

function clearNotice(unit: UnitState): UnitState {
  if (unit.lastNoticeCode === undefined) return unit;
  const { lastNoticeCode, ...rest } = unit;
  void lastNoticeCode;
  return rest;
}

export interface HaulRequest {
  readonly goodId: ContentId;
  readonly quantity: number;
  readonly source: GridPoint;
  readonly destination: GridPoint;
  readonly handId: HandId;
  readonly reservationId?: string;
  readonly targetBuildingId?: number;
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

function samePoint(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

function releaseReservation(
  world: WorldState,
  reservationId: string | null,
  status: 'cancelled' | 'fulfilled',
): WorldState {
  const domain = world.domain;
  if (domain === undefined || reservationId === null) return world;
  return {
    ...world,
    domain: {
      ...domain,
      reservations: domain.reservations.map((reservation) =>
        reservation.id === reservationId ? { ...reservation, status } : reservation,
      ),
    },
  };
}

function isCompleteRoad(world: WorldState, point: GridPoint): boolean {
  return (
    world.domain?.roads.cells.some(
      (cell) => cell.x === point.x && cell.y === point.y && cell.status === 'complete',
    ) ?? false
  );
}

/** 断路中断：手中有货退回所属仓库库存，无货释放任务与预留；仓库满时继续携带等待。 */
function interruptHaul(
  world: WorldState,
  unit: UnitState,
  task: UnitTask,
  context?: SystemContext,
): WorldState {
  let next = world;
  if (unit.carriedGood !== null && unit.carriedQuantity > 0) {
    const added = addGoods(
      next,
      unit.handId,
      unit.carriedGood,
      unit.carriedQuantity,
      warehouseCapacity(),
    );
    if (added.reason !== null) {
      const waiting = withNotice(
        { ...unit, waitTicks: unit.waitTicks + 1 },
        context,
        added.reason,
        unit.handId,
      );
      return replaceUnit(world, waiting);
    }
    next = added.world;
  }
  next = releaseReservation(next, task.reservationId, 'cancelled');
  context?.events.push({
    tick: context.tick,
    type: 'world_notice',
    code: 'haul_interrupted',
    messageKey: 'alert.haul_interrupted',
    handId: unit.handId,
  });
  return replaceUnit(next, {
    ...unit,
    status: 'idle',
    task: null,
    carriedGood: null,
    carriedQuantity: 0,
    path: [],
    pathIndex: 0,
    waitTicks: 0,
  });
}

export function assignHaulTask(
  world: WorldState,
  unitId: number,
  request: HaulRequest,
): WorldState {
  const domain = world.domain;
  const unit = domain?.units.find((item) => item.id === unitId);
  if (domain === undefined || unit === undefined || unit.task !== null) return world;
  const path = findRoadPath(domain.roads, { x: unit.x, y: unit.y }, request.source);
  if (path === null) return world;
  return replaceUnit(world, {
    ...unit,
    status: 'hauling',
    path,
    pathIndex: 0,
    waitTicks: 0,
    task: {
      kind: 'haul',
      phase: 'to_source',
      goodId: request.goodId,
      quantity: 1,
      origin: request.source,
      destination: request.destination,
      targetId: request.targetBuildingId ?? 0,
      reservationId: request.reservationId ?? null,
    },
  });
}

export function advanceHaulTask(
  world: WorldState,
  unitId: number,
  data: GameData,
  context?: SystemContext,
): WorldState {
  const domain = world.domain;
  const unit = domain?.units.find((item) => item.id === unitId);
  if (domain === undefined || unit === undefined || unit.task?.kind !== 'haul') return world;
  const { task } = unit;
  if (task.goodId === null || task.quantity !== 1) return world;

  // 退款等待：取货后目的地断路且仓库已满时留在取货点，容量恢复后把货物退回仓库再结束。
  if (task.phase === 'refunding') {
    if (unit.carriedGood !== task.goodId || unit.carriedQuantity !== 1) {
      return replaceUnit(world, idleWithoutTask(unit));
    }
    const refunded = addGoods(world, unit.handId, task.goodId, 1, warehouseCapacity());
    if (refunded.reason !== null) {
      const waiting = withNotice(unit, context, refunded.reason, unit.handId);
      return replaceUnit(world, waiting);
    }
    context?.events.push({
      tick: context.tick,
      type: 'world_notice',
      code: 'haul_interrupted',
      messageKey: 'alert.haul_interrupted',
      handId: unit.handId,
    });
    return replaceUnit(releaseReservation(refunded.world, task.reservationId, 'cancelled'), {
      ...idleWithoutTask(unit),
      carriedGood: null,
      carriedQuantity: 0,
    });
  }

  // 断路校验与中断恢复：当前格或下一格不再是完工道路、或路径结束却未到目标格时重算路径，无法抵达则安全退回。
  const target = task.phase === 'to_source' ? task.origin : task.destination;
  const nextPoint = unit.path[unit.pathIndex];
  const pathEnded = unit.path.length === 0 || unit.pathIndex >= unit.path.length;
  const atTarget = target !== null && unit.x === target.x && unit.y === target.y;
  const pathInvalid =
    !isCompleteRoad(world, { x: unit.x, y: unit.y }) ||
    (nextPoint !== undefined && !isCompleteRoad(world, nextPoint)) ||
    (pathEnded && !atTarget);
  if (pathInvalid) {
    const replanned =
      target === null ? null : findRoadPath(domain.roads, { x: unit.x, y: unit.y }, target);
    if (replanned === null) return interruptHaul(world, unit, task, context);
    return replaceUnit(world, { ...unit, path: replanned, pathIndex: 0, waitTicks: 0 });
  }

  const moved = stepMovement(unit, domain.roads, data);
  if (!moved.arrived) return replaceUnit(world, moved.unit);

  if (task.phase === 'to_source') {
    const removed = removeGoods(world, unit.handId, task.goodId, 1);
    if (removed.reason !== null) {
      context?.events.push({
        tick: context.tick,
        type: 'world_notice',
        code: removed.reason,
        messageKey: `alert.${removed.reason}`,
        handId: unit.handId,
      });
      const released = releaseReservation(world, task.reservationId, 'cancelled');
      return replaceUnit(released, idleWithoutTask(moved.unit));
    }
    const returnPath =
      task.destination === null
        ? null
        : findRoadPath(domain.roads, { x: moved.unit.x, y: moved.unit.y }, task.destination);
    if (returnPath === null) {
      // 目的地路断：把刚取出的货物退回仓库库存并中止任务；满仓则携带等待后续退回。
      const refunded = addGoods(removed.world, unit.handId, task.goodId, 1, warehouseCapacity());
      if (refunded.reason !== null) {
        const carrying = withNotice(
          {
            ...moved.unit,
            carriedGood: task.goodId,
            carriedQuantity: 1,
            status: 'hauling',
            path: [],
            pathIndex: 0,
            waitTicks: 0,
            task: { ...task, phase: 'refunding' },
          },
          context,
          refunded.reason,
          unit.handId,
        );
        return replaceUnit(removed.world, carrying);
      }
      context?.events.push({
        tick: context.tick,
        type: 'world_notice',
        code: 'haul_interrupted',
        messageKey: 'alert.haul_interrupted',
        handId: unit.handId,
      });
      return replaceUnit(
        releaseReservation(refunded.world, task.reservationId, 'cancelled'),
        idleWithoutTask(moved.unit),
      );
    }
    const picked: UnitState = {
      ...moved.unit,
      carriedGood: task.goodId,
      carriedQuantity: 1,
      status: 'hauling',
      path: returnPath,
      pathIndex: 0,
      waitTicks: 0,
      task: { ...task, phase: 'to_destination' },
    };
    return replaceUnit(removed.world, picked);
  }

  if (task.phase === 'to_destination') {
    if (unit.carriedGood !== task.goodId || unit.carriedQuantity !== 1) return world;
    if (
      task.destination === null ||
      moved.unit.x !== task.destination.x ||
      moved.unit.y !== task.destination.y
    ) {
      return interruptHaul(world, moved.unit, task, context);
    }
    const reservation =
      task.reservationId === null
        ? undefined
        : world.domain?.reservations.find((item) => item.id === task.reservationId);
    const isArmyFood = reservation?.target.startsWith('army_food:') === true;
    const targetBuilding =
      task.targetId > 0
        ? world.domain?.buildings.find((building) => building.id === task.targetId)
        : undefined;
    let deliveredWorld = world;
    let failure: string | null = null;
    let invalidTarget = false;
    if (isArmyFood && reservation !== undefined) {
      const squadId = Number(reservation.target.slice('army_food:'.length));
      const squad = world.domain?.squads.find((item) => item.id === squadId);
      const hasAlive = squad?.unitIds.some((unitId) => {
        const member = world.domain?.units.find((candidate) => candidate.id === unitId);
        return member !== undefined && member.status !== 'dead';
      });
      if (squad === undefined || hasAlive !== true) {
        invalidTarget = true;
      }
      // 军队送粮成功：该件面包在送达时直接消耗，不写回仓库库存。
    } else if (targetBuilding !== undefined) {
      const info = data.buildings.get(targetBuilding.buildingId);
      if (targetBuilding.status === 'complete' && info?.role === 'canteen') {
        if (targetBuilding.foodStock >= targetBuilding.foodCapacity) {
          failure = 'warehouse_full';
        } else {
          deliveredWorld = replaceBuilding(world, {
            ...targetBuilding,
            foodStock: targetBuilding.foodStock + 1,
          });
        }
      } else if (targetBuilding.status !== 'complete') {
        const delivered = [...targetBuilding.delivered];
        const index = delivered.findIndex((item) => item.goodId === task.goodId);
        if (index >= 0) {
          delivered[index] = { ...delivered[index]!, quantity: delivered[index]!.quantity + 1 };
        } else {
          delivered.push({ goodId: task.goodId, quantity: 1 });
        }
        deliveredWorld = replaceBuilding(world, { ...targetBuilding, delivered });
      } else {
        const inputStock = [...targetBuilding.inputStock];
        const index = inputStock.findIndex((item) => item.goodId === task.goodId);
        if (index >= 0) {
          inputStock[index] = { ...inputStock[index]!, quantity: inputStock[index]!.quantity + 1 };
        } else {
          inputStock.push({ goodId: task.goodId, quantity: 1 });
        }
        deliveredWorld = replaceBuilding(world, { ...targetBuilding, inputStock });
      }
    } else if (task.targetId > 0) {
      invalidTarget = true;
    } else {
      const added = addGoods(world, unit.handId, task.goodId, 1, warehouseCapacity());
      if (added.reason !== null) failure = added.reason;
      else deliveredWorld = added.world;
    }
    if (invalidTarget) {
      const returned = addGoods(world, unit.handId, task.goodId, 1, warehouseCapacity());
      if (returned.reason !== null) {
        const waiting = withNotice(moved.unit, context, returned.reason, unit.handId);
        return replaceUnit(world, waiting);
      }
      const released = releaseReservation(returned.world, task.reservationId, 'cancelled');
      context?.events.push({
        tick: context.tick,
        type: 'world_notice',
        code: isArmyFood ? 'army_food_delivery_failed' : 'haul_interrupted',
        messageKey: isArmyFood ? 'alert.army_food_delivery_failed' : 'alert.haul_interrupted',
        handId: unit.handId,
      });
      return replaceUnit(released, idleWithoutTask(moved.unit));
    }
    if (failure !== null) {
      const waiting = withNotice(moved.unit, context, failure, unit.handId);
      return replaceUnit(world, waiting);
    }
    const delivered: UnitState = {
      ...clearNotice(moved.unit),
      carriedGood: null,
      carriedQuantity: 0,
      status: 'idle',
      task: null,
    };
    context?.events.push({
      tick: context.tick,
      type: 'world_notice',
      code: 'haul_completed',
      messageKey: 'alert.haul_completed',
      handId: unit.handId,
    });
    return replaceUnit(
      releaseReservation(deliveredWorld, task.reservationId, 'fulfilled'),
      delivered,
    );
  }
  return world;
}

export function hasHaulTask(unit: UnitState): boolean {
  return unit.task?.kind === 'haul';
}

export function isHaulAtDestination(unit: UnitState): boolean {
  return (
    unit.task?.kind === 'haul' &&
    unit.task.destination !== null &&
    samePoint({ x: unit.x, y: unit.y }, unit.task.destination)
  );
}
