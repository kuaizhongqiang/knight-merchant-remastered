/** 食堂供餐与军队送粮（Q-25=A）：食堂库存/容量、普通搬运补货、送粮需求与送达恢复饱食。 */

import type { GameData } from '../data.ts';
import type { BuildingState, GridPoint } from '../domain.ts';
import type { Reservation } from '../../contracts/reservations.ts';
import { entranceRoadCells } from '../buildings/entrance.ts';
import { dispatchHaulTo } from '../logistics/transport-system.ts';
import { SATIETY_EAT_THRESHOLD, SATIETY_MAX_TICKS } from '../units/movement.ts';
import { replaceUnit } from '../logistics/serf.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

export const CANTEEN_FOOD_GOOD = 'base:bread' as const;

function isCompleteRoadPoint(world: WorldState, point: GridPoint): boolean {
  return (
    world.domain?.roads.cells.some(
      (cell) => cell.x === point.x && cell.y === point.y && cell.status === 'complete',
    ) ?? false
  );
}

export function findCanteen(
  world: WorldState,
  handId: BuildingState['handId'],
  data: GameData,
): BuildingState | undefined {
  return (world.domain?.buildings ?? [])
    .filter(
      (building) =>
        building.handId === handId &&
        building.status === 'complete' &&
        data.buildings.get(building.buildingId)?.role === 'canteen',
    )
    .sort((left, right) => left.id - right.id)[0];
}

export function canteenRoadPoint(world: WorldState, canteen: BuildingState): GridPoint | null {
  return entranceRoadCells(world, canteen)[0] ?? null;
}

function armyFoodTarget(squadId: number): string {
  return `army_food:${squadId}`;
}

/** 为低饱食小队生成送粮需求：从所属阵营仓库派发面包搬运至小队所在道路格。 */
export function dispatchArmyFood(world: WorldState, squadId: number, data: GameData): WorldState {
  const domain = world.domain;
  const squad = domain?.squads.find((item) => item.id === squadId);
  if (domain === undefined || squad === undefined) return world;
  const hungry = squad.unitIds.some((unitId) => {
    const unit = domain.units.find((item) => item.id === unitId);
    return unit !== undefined && unit.status !== 'dead' && unit.satiety < SATIETY_EAT_THRESHOLD;
  });
  if (!hungry) return world;
  const target = armyFoodTarget(squadId);
  if (
    domain.reservations.some(
      (reservation) =>
        reservation.target === target &&
        (reservation.status === 'reserved' ||
          reservation.status === 'pending' ||
          reservation.status === 'fulfilled'),
    )
  ) {
    return world;
  }
  let destination: GridPoint | null = null;
  if (isCompleteRoadPoint(world, { x: squad.x, y: squad.y })) {
    destination = { x: squad.x, y: squad.y };
  }
  if (destination === null) return world;
  const dispatched = dispatchHaulTo(
    world,
    squad.handId,
    CANTEEN_FOOD_GOOD,
    destination,
    data,
    target,
  );
  return dispatched.reason === null ? dispatched.world : world;
}

/** 军队送粮送达后恢复小队成员饱食（标记预约为 consumed，防止重复结算）。 */
export function completeArmyFoodDeliveries(world: WorldState, context?: SystemContext): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  const delivered = domain.reservations.filter(
    (reservation) =>
      reservation.target.startsWith('army_food:') && reservation.status === 'fulfilled',
  );
  if (delivered.length === 0) return world;
  let next = world;
  for (const reservation of delivered) {
    const squadId = Number(reservation.target.slice('army_food:'.length));
    const squad = next.domain!.squads.find((item) => item.id === squadId);
    if (squad !== undefined) {
      for (const unitId of squad.unitIds) {
        const unit = next.domain!.units.find((item) => item.id === unitId);
        if (unit === undefined || unit.status === 'dead') continue;
        next = replaceUnit(next, { ...unit, satiety: SATIETY_MAX_TICKS });
      }
    }
    next = {
      ...next,
      domain: {
        ...next.domain!,
        reservations: next.domain!.reservations.map((item) =>
          item.id === reservation.id ? { ...item, status: 'consumed' as const } : item,
        ),
      },
    };
    context?.events.push({
      tick: context.tick,
      type: 'world_notice',
      code: 'army_food_delivered',
      messageKey: 'alert.army_food_delivered',
      handId: reservation.handId,
    });
  }
  return next;
}

export function activeArmyFoodReservations(world: WorldState): readonly Reservation[] {
  return (world.domain?.reservations ?? []).filter(
    (reservation) =>
      reservation.target.startsWith('army_food:') && reservation.status === 'reserved',
  );
}
