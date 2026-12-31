/** 货物预留：按阵营与目标登记预留，同一货物不可重复预留，取消与完成释放占用（复用 contracts/reservations.ts）。 */

import type { ContentId } from '../../contracts/ids.ts';
import type {
  Reservation,
  ReservationId,
  ReservationStatus,
} from '../../contracts/reservations.ts';
import type { HandId } from '../../contracts/world.ts';
import { getStockQuantity, totalStock } from '../inventory/inventory.ts';
import type { WorldState } from '../systems/slots.ts';

export interface ReservationInput {
  readonly handId: HandId;
  readonly goodId: ContentId;
  readonly quantity: number;
  readonly source: string;
  readonly target: string;
  readonly createdTick?: number;
}

export function activeReservations(world: WorldState): readonly Reservation[] {
  return (world.domain?.reservations ?? []).filter(
    (reservation) => reservation.status === 'reserved',
  );
}

export function reservedQuantity(world: WorldState, handId: HandId, goodId: ContentId): number {
  return activeReservations(world)
    .filter((reservation) => reservation.handId === handId && reservation.goodId === goodId)
    .reduce((sum, reservation) => sum + reservation.quantity, 0);
}

export function reservedForTarget(world: WorldState, target: string, goodId: ContentId): number {
  return activeReservations(world)
    .filter((reservation) => reservation.target === target && reservation.goodId === goodId)
    .reduce((sum, reservation) => sum + reservation.quantity, 0);
}

export function availableStock(world: WorldState, handId: HandId, goodId: ContentId): number {
  const entry = world.stock.find((item) => item.handId === handId && item.goodId === goodId);
  const floor = entry?.locked === true ? Math.max(0, entry.lockedQuantity ?? 0) : 0;
  return Math.max(
    0,
    getStockQuantity(world, handId, goodId) - floor - reservedQuantity(world, handId, goodId),
  );
}

export function nextReservationId(world: WorldState): ReservationId {
  const list = world.domain?.reservations ?? [];
  return `res:${list.length + 1}` as ReservationId;
}

export type ReservationRejection =
  'no_domain' | 'invalid_quantity' | 'already_reserved' | 'no_stock' | 'warehouse_full';

export function createReservation(
  world: WorldState,
  input: ReservationInput,
): {
  readonly world: WorldState;
  readonly reservation: Reservation | null;
  readonly reason: ReservationRejection | null;
} {
  const domain = world.domain;
  if (domain === undefined) return { world, reservation: null, reason: 'no_domain' };
  if (!Number.isSafeInteger(input.quantity) || input.quantity <= 0) {
    return { world, reservation: null, reason: 'invalid_quantity' };
  }
  const existing = activeReservations(world).find(
    (reservation) =>
      reservation.handId === input.handId &&
      reservation.goodId === input.goodId &&
      reservation.target === input.target,
  );
  if (existing !== undefined) {
    return { world, reservation: null, reason: 'already_reserved' };
  }
  const available = availableStock(world, input.handId, input.goodId);
  if (available < input.quantity) {
    return { world, reservation: null, reason: 'no_stock' };
  }
  const reservation: Reservation = {
    id: nextReservationId(world),
    goodId: input.goodId,
    quantity: input.quantity,
    handId: input.handId,
    source: input.source,
    target: input.target,
    status: 'reserved',
    createdTick: input.createdTick ?? 0,
  };
  return {
    world: { ...world, domain: { ...domain, reservations: [...domain.reservations, reservation] } },
    reservation,
    reason: null,
  };
}

function setReservationStatus(
  world: WorldState,
  reservationId: ReservationId | string,
  status: ReservationStatus,
): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  return {
    ...world,
    domain: {
      ...domain,
      reservations: domain.reservations.map((reservation) =>
        reservation.id === reservationId && reservation.status === 'reserved'
          ? { ...reservation, status }
          : reservation,
      ),
    },
  };
}

export function releaseReservation(world: WorldState, reservationId: string): WorldState {
  return setReservationStatus(world, reservationId, 'cancelled');
}

export function fulfillReservation(world: WorldState, reservationId: string): WorldState {
  return setReservationStatus(world, reservationId, 'fulfilled');
}

export function releaseReservationsForTarget(world: WorldState, target: string): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  return {
    ...world,
    domain: {
      ...domain,
      reservations: domain.reservations.map((reservation) =>
        reservation.target === target && reservation.status === 'reserved'
          ? { ...reservation, status: 'cancelled' as const }
          : reservation,
      ),
    },
  };
}

/** 预留不变量检查：返回违反项列表（空数组表示满足）。 */
export function checkReservationInvariants(world: WorldState): readonly string[] {
  const failures: string[] = [];
  const domain = world.domain;
  if (domain === undefined) return failures;
  const seenTargets = new Set<string>();
  const seenIds = new Set<string>();
  for (const reservation of domain.reservations) {
    if (seenIds.has(reservation.id)) failures.push(`重复预留 ID：${reservation.id}`);
    seenIds.add(reservation.id);
    if (reservation.status !== 'reserved') continue;
    if (reservation.quantity <= 0) failures.push(`非正预留数量：${reservation.id}`);
    const key = `${reservation.handId}|${reservation.goodId}|${reservation.target}`;
    if (seenTargets.has(key)) failures.push(`同一目标重复预留：${key}`);
    seenTargets.add(key);
    if (
      reservation.target.startsWith('building:') &&
      !domain.buildings.some((building) => `building:${building.id}` === reservation.target)
    ) {
      failures.push(`预留目标建筑不存在：${reservation.id}`);
    }
    if (reservation.target.startsWith('army_food:')) {
      const squadId = Number(reservation.target.slice('army_food:'.length));
      if (!domain.squads.some((squad) => squad.id === squadId)) {
        failures.push(`预留目标小队不存在：${reservation.id}`);
      }
    }
  }
  for (const unit of domain.units) {
    if (unit.status === 'dead') continue;
    const reservationId = unit.task?.reservationId;
    if (reservationId === null || reservationId === undefined) continue;
    const reservation = domain.reservations.find((item) => item.id === reservationId);
    if (reservation === undefined || reservation.status !== 'reserved') {
      failures.push(`单位任务引用无效预留：${unit.id} ${reservationId}`);
    }
  }
  const handIds = [...new Set(domain.reservations.map((reservation) => reservation.handId))];
  const goods = [...new Set(domain.reservations.map((reservation) => reservation.goodId))];
  const aliveUnits = domain.units.filter((unit) => unit.status !== 'dead');
  const carried = (handId: HandId, goodId: ContentId): number =>
    aliveUnits
      .filter((unit) => unit.handId === handId && unit.carriedGood === goodId)
      .reduce((sum, unit) => sum + unit.carriedQuantity, 0);
  for (const handId of handIds) {
    for (const goodId of goods) {
      const stock = getStockQuantity(world, handId, goodId);
      const reserved = reservedQuantity(world, handId, goodId);
      const inTransit = carried(handId, goodId);
      if (reserved > stock + inTransit) {
        failures.push(`预留超过库存：${handId} ${goodId} ${reserved}>${stock}+${inTransit}`);
      }
    }
    const reservedTotal = activeReservations(world)
      .filter((reservation) => reservation.handId === handId)
      .reduce((sum, reservation) => sum + reservation.quantity, 0);
    const carriedTotal = aliveUnits
      .filter((unit) => unit.handId === handId)
      .reduce((sum, unit) => sum + unit.carriedQuantity, 0);
    if (reservedTotal > totalStock(world, handId) + carriedTotal) {
      failures.push(`预留总量超过仓库库存：${handId}`);
    }
  }
  return failures;
}
