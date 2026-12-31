/** 施工材料预留、逐件送达与取消返还（复用 src/contracts/reservations.ts 共享类型）。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { Reservation, ReservationId } from '../../contracts/reservations.ts';
import type { GameData } from '../data.ts';
import type { BuildingState, StockItem } from '../domain.ts';
import { addGoods, removeGoods } from '../inventory/inventory.ts';
import { warehouseCapacity } from '../inventory/warehouse.ts';
import type { WorldState } from '../systems/slots.ts';

/** CON-Q1 取消返还比例暂定断言值（100% 返还已送达材料），待维护者拍板后调整。 */
export const CONSTRUCTION_REFUND_RATIO = 1;

export function requiredMaterials(
  building: Pick<BuildingState, 'buildingId'>,
  data: GameData,
): readonly StockItem[] {
  return data.buildings.get(building.buildingId)?.cost ?? [];
}

function quantityOf(items: readonly StockItem[], goodId: ContentId): number {
  return items.find((item) => item.goodId === goodId)?.quantity ?? 0;
}

export function remainingMaterials(
  building: Pick<BuildingState, 'buildingId' | 'delivered'>,
  data: GameData,
): readonly StockItem[] {
  return requiredMaterials(building, data)
    .map((item) => ({
      goodId: item.goodId,
      quantity: Math.max(0, item.quantity - quantityOf(building.delivered, item.goodId)),
    }))
    .filter((item) => item.quantity > 0);
}

export function materialsComplete(
  building: Pick<BuildingState, 'buildingId' | 'delivered'>,
  data: GameData,
): boolean {
  return remainingMaterials(building, data).length === 0;
}

/** 模拟材料送达（M3-04 不依赖搬运工实体）：从仓库扣减并登记到工地待料库存。 */
export function deliverMaterials(
  world: WorldState,
  buildingEntityId: number,
  goodId: ContentId,
  quantity: number,
  data: GameData,
): { readonly world: WorldState; readonly reason: string | null } {
  const domain = world.domain;
  const index = domain?.buildings.findIndex((building) => building.id === buildingEntityId) ?? -1;
  if (domain === undefined || index < 0) return { world, reason: 'unknown_entity' };
  const building = domain.buildings[index]!;
  const needed = quantityOf(remainingMaterials(building, data), goodId);
  if (needed <= 0 || quantity > needed) return { world, reason: 'invalid_quantity' };
  const removed = removeGoods(world, building.handId, goodId, quantity);
  if (removed.reason !== null) return { world, reason: removed.reason };
  const delivered = [...building.delivered];
  const deliveredIndex = delivered.findIndex((item) => item.goodId === goodId);
  if (deliveredIndex >= 0) {
    delivered[deliveredIndex] = {
      ...delivered[deliveredIndex]!,
      quantity: delivered[deliveredIndex]!.quantity + quantity,
    };
  } else {
    delivered.push({ goodId, quantity });
  }
  const buildings = domain.buildings.map((item, currentIndex) =>
    currentIndex === index ? { ...item, delivered } : item,
  );
  return { world: { ...removed.world, domain: { ...domain, buildings } }, reason: null };
}

export function reserveConstructionMaterials(
  world: WorldState,
  building: BuildingState,
  goodId: ContentId,
  quantity: number,
  reservationId: ReservationId,
  data: GameData,
): {
  readonly world: WorldState;
  readonly reservation: Reservation | null;
  readonly reason: string | null;
} {
  const domain = world.domain;
  if (domain === undefined) return { world, reservation: null, reason: 'unknown_entity' };
  const alreadyReserved = domain.reservations
    .filter((item) => item.status === 'reserved' && item.target === `building:${building.id}`)
    .reduce((sum, item) => sum + (item.goodId === goodId ? item.quantity : 0), 0);
  const remaining = quantityOf(remainingMaterials(building, data), goodId);
  if (alreadyReserved + quantity > remaining) {
    return { world, reservation: null, reason: 'no_materials' };
  }
  const reservation: Reservation = {
    id: reservationId,
    goodId,
    quantity,
    handId: building.handId,
    source: `warehouse:${building.handId}`,
    target: `building:${building.id}`,
    status: 'reserved',
    createdTick: 0,
  };
  return {
    world: { ...world, domain: { ...domain, reservations: [...domain.reservations, reservation] } },
    reservation,
    reason: null,
  };
}

/** 释放某施工目标的全部预留。 */
export function releaseConstructionReservations(
  world: WorldState,
  buildingEntityId: number,
): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  return {
    ...world,
    domain: {
      ...domain,
      reservations: domain.reservations.map((item) =>
        item.target === `building:${buildingEntityId}` && item.status === 'reserved'
          ? { ...item, status: 'cancelled' as const }
          : item,
      ),
    },
  };
}

/** 取消建造返还已送达材料；容量不足时以独立原因拒绝取消以保证不丢货。 */
export function refundDeliveredMaterials(
  world: WorldState,
  building: BuildingState,
): {
  readonly world: WorldState;
  readonly refunded: readonly StockItem[];
  readonly reason: string | null;
} {
  const refunded = building.delivered
    .map((item) => ({
      goodId: item.goodId,
      quantity: Math.floor(item.quantity * CONSTRUCTION_REFUND_RATIO),
    }))
    .filter((item) => item.quantity > 0);
  const capacity = warehouseCapacity();
  const currentTotal = world.stock
    .filter((entry) => entry.handId === building.handId)
    .reduce((sum, entry) => sum + entry.quantity, 0);
  if (currentTotal + refunded.reduce((sum, item) => sum + item.quantity, 0) > capacity) {
    return { world, refunded: [], reason: 'refund_warehouse_full' };
  }
  let next = world;
  for (const item of refunded) {
    const added = addGoods(next, building.handId, item.goodId, item.quantity, capacity);
    if (added.reason !== null) return { world, refunded: [], reason: added.reason };
    next = added.world;
  }
  return { world: next, refunded, reason: null };
}
