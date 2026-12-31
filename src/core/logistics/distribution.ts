/** 仓库与需求分配：收集工地/生产/食堂需求，按优先级预留并派发搬运。 */

import type { GameData } from '../data.ts';
import type { BuildingState, GridPoint } from '../domain.ts';
import { entranceRoadCells } from '../buildings/entrance.ts';
import { remainingMaterials } from '../construction/material-reservation.ts';
import { assignHaulTask } from './haul-task.ts';
import { sortDemands, type Demand } from './priority.ts';
import { createReservation, releaseReservation, reservedForTarget } from './reservation.ts';
import type { WorldState } from '../systems/slots.ts';

function destinationPoint(world: WorldState, building: BuildingState): GridPoint | null {
  return entranceRoadCells(world, building)[0] ?? null;
}

function warehouseSourcePoint(
  world: WorldState,
  handId: BuildingState['handId'],
  data: GameData,
): GridPoint | null {
  const warehouses = (world.domain?.buildings ?? [])
    .filter(
      (building) =>
        building.handId === handId &&
        building.status === 'complete' &&
        data.buildings.get(building.buildingId)?.role === 'warehouse',
    )
    .sort((left, right) => left.id - right.id);
  for (const warehouse of warehouses) {
    const roads = entranceRoadCells(world, warehouse);
    if (roads.length > 0) return roads[0]!;
  }
  return null;
}

function idleCarrier(
  world: WorldState,
  handId: BuildingState['handId'],
  data: GameData,
): number | null {
  const units = (world.domain?.units ?? [])
    .filter(
      (unit) =>
        unit.handId === handId &&
        unit.status === 'idle' &&
        unit.task === null &&
        data.units.get(unit.unitId)?.role === 'carrier',
    )
    .sort((left, right) => left.id - right.id);
  return units[0]?.id ?? null;
}

/** 收集当前所有物资需求（施工、生产输入、食堂补货；军队送粮需求由 M5 meal.ts 追加）。 */
export function collectDemands(world: WorldState, data: GameData): readonly Demand[] {
  const domain = world.domain;
  if (domain === undefined) return [];
  const demands: Demand[] = [];
  for (const building of domain.buildings) {
    const destination = destinationPoint(world, building);
    if (destination === null) continue;
    const target = `building:${building.id}`;
    if (building.status !== 'complete') {
      for (const need of remainingMaterials(building, data)) {
        const reserved = reservedForTarget(world, target, need.goodId);
        const remaining = need.quantity - reserved;
        if (remaining > 0) {
          demands.push({
            kind: 'construction',
            handId: building.handId,
            goodId: need.goodId,
            target,
            destination,
            remaining,
            buildingId: building.id,
          });
        }
      }
      continue;
    }
    const recipes = data.recipes.filter((item) => item.buildingId === building.buildingId);
    for (const recipe of recipes) {
      for (const input of recipe.inputs) {
        const have =
          (building.inputStock.find((item) => item.goodId === input.goodId)?.quantity ?? 0) +
          reservedForTarget(world, target, input.goodId);
        const remaining = input.quantity * 2 - have;
        if (remaining > 0) {
          demands.push({
            kind: 'production_input',
            handId: building.handId,
            goodId: input.goodId,
            target,
            destination,
            remaining,
            buildingId: building.id,
          });
        }
      }
    }
    const info = data.buildings.get(building.buildingId);
    if (info?.role === 'canteen' && building.foodCapacity > 0) {
      const threshold = Math.floor(building.foodCapacity / 2);
      const missing = threshold - building.foodStock;
      if (missing > 0 && data.goods.includes('base:bread')) {
        demands.push({
          kind: 'canteen_replenish',
          handId: building.handId,
          goodId: 'base:bread',
          target,
          destination,
          remaining: missing,
          buildingId: building.id,
        });
      }
    }
  }
  return sortDemands(demands);
}

export interface DistributionResult {
  readonly world: WorldState;
  readonly dispatched: number;
}

/** 按优先级为需求创建预留并派发空闲搬运工；仓库无可用库存或路径不通时保留需求待后续 tick。 */
export function distributePendingDemands(world: WorldState, data: GameData): DistributionResult {
  let next = world;
  let dispatched = 0;
  const demands = collectDemands(next, data);
  for (const demand of demands) {
    const carrier = idleCarrier(next, demand.handId, data);
    if (carrier === null) break;
    const source = warehouseSourcePoint(next, demand.handId, data);
    if (source === null) continue;
    const reserved = createReservation(next, {
      handId: demand.handId,
      goodId: demand.goodId,
      quantity: 1,
      source: `road:${source.x}:${source.y}`,
      target: demand.target,
    });
    if (reserved.reason !== null || reserved.reservation === null) continue;
    const assigned = assignHaulTask(reserved.world, carrier, {
      goodId: demand.goodId,
      quantity: 1,
      source,
      destination: demand.destination,
      handId: demand.handId,
      reservationId: reserved.reservation.id,
      ...(demand.buildingId !== undefined ? { targetBuildingId: demand.buildingId } : {}),
    });
    if (assigned === reserved.world) {
      next = releaseReservation(reserved.world, reserved.reservation.id);
      continue;
    }
    next = assigned;
    dispatched += 1;
  }
  return { world: next, dispatched };
}
