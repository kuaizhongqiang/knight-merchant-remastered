/** 搬运工逐件运输任务：取货→沿路→送达，无瞬移、无负库存、每次 1 件。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { GridPoint, UnitState } from '../domain.ts';
import { addGoods, removeGoods } from '../inventory/inventory.ts';
import { warehouseCapacity } from '../inventory/warehouse.ts';
import { findRoadPath } from '../units/pathfinding.ts';
import { stepMovement } from '../units/movement.ts';
import { replaceUnit } from './serf.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

export interface HaulRequest {
  readonly goodId: ContentId;
  readonly quantity: number;
  readonly source: GridPoint;
  readonly destination: GridPoint;
  readonly handId: HandId;
  readonly reservationId?: string;
}

function samePoint(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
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
      targetId: 0,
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
      return replaceUnit(world, { ...moved.unit, status: 'idle', task: null });
    }
    const returnPath = findRoadPath(
      domain.roads,
      { x: moved.unit.x, y: moved.unit.y },
      task.destination ?? moved.unit,
    );
    const picked: UnitState = {
      ...moved.unit,
      carriedGood: task.goodId,
      carriedQuantity: 1,
      path: returnPath ?? [],
      pathIndex: 0,
      waitTicks: 0,
      task: { ...task, phase: 'to_destination' },
    };
    return replaceUnit(removed.world, picked);
  }

  if (task.phase === 'to_destination') {
    if (unit.carriedGood !== task.goodId || unit.carriedQuantity !== 1) return world;
    const added = addGoods(world, unit.handId, task.goodId, 1, warehouseCapacity());
    if (added.reason !== null) {
      context?.events.push({
        tick: context.tick,
        type: 'world_notice',
        code: added.reason,
        messageKey: `alert.${added.reason}`,
        handId: unit.handId,
      });
      return replaceUnit(world, moved.unit);
    }
    const delivered: UnitState = {
      ...moved.unit,
      carriedGood: null,
      carriedQuantity: 0,
      status: 'idle',
      task: null,
    };
    if (task.reservationId !== null) {
      return {
        ...replaceUnit(added.world, delivered),
        domain: {
          ...(added.world.domain ?? domain),
          reservations: (added.world.domain ?? domain).reservations.map((reservation) =>
            reservation.id === task.reservationId
              ? { ...reservation, status: 'fulfilled' as const }
              : reservation,
          ),
        },
      };
    }
    return replaceUnit(added.world, delivered);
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
