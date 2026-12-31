/** 搬运任务派发系统：跨建筑任务分配、中断恢复、完成确认，并预留 M5 食堂补货/军队送粮接口。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { Reservation } from '../../contracts/reservations.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { BuildingState, GridPoint } from '../domain.ts';
import { entranceRoadCells } from '../buildings/entrance.ts';
import { remainingMaterials } from '../construction/material-reservation.ts';
import { assignHaulTask, type HaulRequest } from './haul-task.ts';
import { warehouseCapacity } from '../inventory/warehouse.ts';
import { getStockQuantity } from '../inventory/inventory.ts';
import { getRecipeForBuilding, stockQuantity } from '../production/recipe-runner.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

function completeWarehouses(
  world: WorldState,
  handId: HandId,
  data: GameData,
): readonly BuildingState[] {
  return (world.domain?.buildings ?? []).filter(
    (building) =>
      building.handId === handId &&
      building.status === 'complete' &&
      data.buildings.get(building.buildingId)?.role === 'warehouse',
  );
}

function warehousePoint(world: WorldState, handId: HandId, data: GameData): GridPoint | null {
  for (const warehouse of completeWarehouses(world, handId, data)) {
    const roads = entranceRoadCells(world, warehouse);
    if (roads.length > 0) return roads[0]!;
  }
  return null;
}

function buildingPoint(world: WorldState, building: BuildingState): GridPoint | null {
  return entranceRoadCells(world, building)[0] ?? null;
}

function idleCarrier(world: WorldState, handId: HandId, data: GameData): number | null {
  const unit = (world.domain?.units ?? [])
    .filter(
      (candidate) =>
        candidate.handId === handId &&
        candidate.status === 'idle' &&
        candidate.task === null &&
        data.units.get(candidate.unitId)?.role === 'carrier',
    )
    .sort((left, right) => left.id - right.id)[0];
  return unit?.id ?? null;
}

function createReservationRecord(
  world: WorldState,
  handId: HandId,
  goodId: ContentId,
  source: GridPoint,
  destination: GridPoint,
  targetKind: string,
): { readonly world: WorldState; readonly reservation: Reservation } {
  const domain = world.domain!;
  const id = `res:${domain.reservations.length + 1}` as const;
  const reservation: Reservation = {
    id,
    goodId,
    quantity: 1,
    handId,
    source: `road:${source.x}:${source.y}`,
    target: `${targetKind}:${destination.x}:${destination.y}`,
    status: 'reserved',
    createdTick: 0,
  };
  return {
    world: { ...world, domain: { ...domain, reservations: [...domain.reservations, reservation] } },
    reservation,
  };
}

function reservedCount(world: WorldState, goodId: ContentId, handId: HandId): number {
  return (world.domain?.reservations ?? [])
    .filter(
      (reservation) =>
        reservation.handId === handId &&
        reservation.goodId === goodId &&
        reservation.status === 'reserved',
    )
    .reduce((sum, reservation) => sum + reservation.quantity, 0);
}

export interface DispatchedHaul {
  readonly world: WorldState;
  readonly unitId: number | null;
  readonly reservationId: string | null;
  readonly reason: string | null;
}

/** 通用派发接口：从仓库向目标点派送 1 件货物，供施工、生产与 M5 食堂补货/军队送粮复用。 */
export function dispatchHaulTo(
  world: WorldState,
  handId: HandId,
  goodId: ContentId,
  destination: GridPoint,
  data: GameData,
  targetKind = 'road',
  unitId?: number,
): DispatchedHaul {
  const domain = world.domain;
  if (domain === undefined)
    return { world, unitId: null, reservationId: null, reason: 'no_domain' };
  const source = warehousePoint(world, handId, data);
  if (source === null) return { world, unitId: null, reservationId: null, reason: 'no_warehouse' };
  if (getStockQuantity(world, handId, goodId) - reservedCount(world, goodId, handId) < 1) {
    return { world, unitId: null, reservationId: null, reason: 'no_stock' };
  }
  const carrier = unitId ?? idleCarrier(world, handId, data);
  if (carrier === null) return { world, unitId: null, reservationId: null, reason: 'no_worker' };
  if (warehouseCapacity() <= 0)
    return { world, unitId: null, reservationId: null, reason: 'warehouse_full' };
  const reserved = createReservationRecord(world, handId, goodId, source, destination, targetKind);
  const request: HaulRequest = {
    goodId,
    quantity: 1,
    source,
    destination,
    handId,
    reservationId: reserved.reservation.id,
  };
  const assigned = assignHaulTask(reserved.world, carrier, request);
  if (assigned === reserved.world) {
    // 路径不可达：撤销预留，避免占用。
    return { world, unitId: null, reservationId: null, reason: 'no_road' };
  }
  return { world: assigned, unitId: carrier, reservationId: reserved.reservation.id, reason: null };
}

/** 自动补货：为工地待料与生产建筑输入缺口派发搬运任务。 */
export function dispatchNeededHauls(world: WorldState, data: GameData): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  let next = world;
  const buildingIds = domain.buildings.map((building) => building.id).sort((a, b) => a - b);
  for (const id of buildingIds) {
    const building = next.domain?.buildings.find((item) => item.id === id);
    if (building === undefined || building.status === 'complete') continue;
    const destination = buildingPoint(next, building);
    if (destination === null) continue;
    for (const need of remainingMaterials(building, data)) {
      const alreadyReserved = (next.domain?.reservations ?? []).some(
        (reservation) =>
          reservation.status === 'reserved' &&
          reservation.goodId === need.goodId &&
          reservation.target === `road:${destination.x}:${destination.y}`,
      );
      if (alreadyReserved) continue;
      const dispatched = dispatchHaulTo(
        next,
        building.handId,
        need.goodId,
        destination,
        data,
        'road',
      );
      if (dispatched.reason === null) next = dispatched.world;
    }
  }
  const productionIds = (next.domain?.buildings ?? [])
    .filter((building) => building.status === 'complete')
    .map((building) => building.id)
    .sort((a, b) => a - b);
  for (const id of productionIds) {
    const building = next.domain?.buildings.find((item) => item.id === id);
    if (building === undefined) continue;
    const recipe = getRecipeForBuilding(building, data);
    if (recipe === undefined) continue;
    const destination = buildingPoint(next, building);
    if (destination === null) continue;
    for (const input of recipe.inputs) {
      const have =
        stockQuantity(building.inputStock, input.goodId) +
        (next.domain?.reservations ?? [])
          .filter(
            (reservation) =>
              reservation.status === 'reserved' &&
              reservation.goodId === input.goodId &&
              reservation.target === `road:${destination.x}:${destination.y}`,
          )
          .reduce((sum, reservation) => sum + reservation.quantity, 0);
      if (have >= input.quantity) continue;
      const dispatched = dispatchHaulTo(
        next,
        building.handId,
        input.goodId,
        destination,
        data,
        'road',
      );
      if (dispatched.reason === null) next = dispatched.world;
    }
  }
  return next;
}

export function createTransportSystem(data: GameData) {
  return {
    handleCommands(world: WorldState, context: SystemContext): WorldState {
      let next = world;
      for (const command of context.acceptedCommands) {
        if (command.type !== 'DISPATCH_HAUL') continue;
        const destination = { x: command.payload.toX, y: command.payload.toY };
        const dispatched = dispatchHaulTo(
          next,
          command.handId,
          command.payload.goodId,
          destination,
          data,
        );
        if (dispatched.reason !== null) {
          context.events.push({
            tick: context.tick,
            type: 'world_notice',
            code: dispatched.reason,
            messageKey: `alert.${dispatched.reason}`,
            handId: command.handId,
          });
        }
        next = dispatched.world;
      }
      return next;
    },
    handleTick(world: WorldState, context: SystemContext): WorldState {
      const afterCommands = this.handleCommands(world, context);
      return dispatchNeededHauls(afterCommands, data);
    },
  };
}
