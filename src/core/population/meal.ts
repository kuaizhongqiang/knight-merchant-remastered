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

/** 为低饱食小队生成送粮需求：从所属阵营仓库派发面包搬运至小队所在/附近的完工道路格（Q-25，Issue #163）。 */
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
  // 优先使用小队重心所在道路格；重心不在路格（离路/分散）时选择最近的完工道路格，
  // 使军队送粮在非道路格小队也能送达，而不是无声断粮。
  const destinations = domain.roads.cells
    .filter((cell) => cell.status === 'complete' && cell.handId === squad.handId)
    .map((cell) => ({ x: cell.x, y: cell.y }))
    .sort((left, right) => {
      const leftDistance = Math.abs(left.x - squad.x) + Math.abs(left.y - squad.y);
      const rightDistance = Math.abs(right.x - squad.x) + Math.abs(right.y - squad.y);
      if (leftDistance !== rightDistance) return leftDistance - rightDistance;
      return left.y !== right.y ? left.y - right.y : left.x - right.x;
    });
  if (destinations.length === 0) return world;
  for (const destination of destinations) {
    const dispatched = dispatchHaulTo(
      world,
      squad.handId,
      CANTEEN_FOOD_GOOD,
      destination,
      data,
      target,
    );
    if (dispatched.reason === null) return dispatched.world;
  }
  return world;
}

export function squadHasActiveArmyFoodReservation(world: WorldState, squadId: number): boolean {
  const target = armyFoodTarget(squadId);
  return (world.domain?.reservations ?? []).some(
    (reservation) =>
      reservation.target === target &&
      (reservation.status === 'reserved' ||
        reservation.status === 'pending' ||
        reservation.status === 'fulfilled'),
  );
}

/** 小队成员是否正在等待军队送粮；无有效送粮需求时应回退平民进食规则，避免饿死。 */
export function unitAwaitsArmyFood(world: WorldState, unitId: number): boolean {
  const squad = (world.domain?.squads ?? []).find((item) => item.unitIds.includes(unitId));
  return squad !== undefined && squadHasActiveArmyFoodReservation(world, squad.id);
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
