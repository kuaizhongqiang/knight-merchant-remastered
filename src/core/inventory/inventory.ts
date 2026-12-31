/** 库存单一事实来源：按阵营隔离、非负整数、锁定值下限与满仓拒绝。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import { compareStock } from '../simulation.ts';
import type { WorldState } from '../systems/slots.ts';

export function getStockQuantity(world: WorldState, handId: HandId, goodId: ContentId): number {
  return (
    world.stock.find((entry) => entry.handId === handId && entry.goodId === goodId)?.quantity ?? 0
  );
}

export function isStockLocked(world: WorldState, handId: HandId, goodId: ContentId): boolean {
  return (
    world.stock.find((entry) => entry.handId === handId && entry.goodId === goodId)?.locked ?? false
  );
}

export function totalStock(world: WorldState, handId: HandId): number {
  return world.stock
    .filter((entry) => entry.handId === handId)
    .reduce((sum, entry) => sum + entry.quantity, 0);
}

function upsert(
  world: WorldState,
  handId: HandId,
  goodId: ContentId,
  quantity: number,
  locked: boolean,
): WorldState {
  const stock = world.stock.map((entry) => ({ ...entry }));
  const index = stock.findIndex((entry) => entry.handId === handId && entry.goodId === goodId);
  if (index >= 0) {
    const previous = stock[index]!;
    stock[index] = {
      ...previous,
      quantity,
      locked: locked || previous.locked,
      ...(previous.lockedQuantity !== undefined ? { lockedQuantity: previous.lockedQuantity } : {}),
    };
  } else {
    stock.push({ handId, goodId, quantity, locked });
  }
  stock.sort(compareStock);
  return { ...world, stock };
}

/** 增加库存；超容量时返回 warehouse_full，不写部分增量。 */
export function addGoods(
  world: WorldState,
  handId: HandId,
  goodId: ContentId,
  quantity: number,
  capacity: number,
): { readonly world: WorldState; readonly reason: 'invalid_quantity' | 'warehouse_full' | null } {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    return { world, reason: 'invalid_quantity' };
  }
  if (totalStock(world, handId) + quantity > capacity) {
    return { world, reason: 'warehouse_full' };
  }
  return {
    world: upsert(world, handId, goodId, getStockQuantity(world, handId, goodId) + quantity, false),
    reason: null,
  };
}

/** 扣减库存；不足或低于锁定下限时返回原因，不修改状态。 */
export function removeGoods(
  world: WorldState,
  handId: HandId,
  goodId: ContentId,
  quantity: number,
): {
  readonly world: WorldState;
  readonly reason: 'invalid_quantity' | 'no_stock' | 'stock_locked' | null;
} {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    return { world, reason: 'invalid_quantity' };
  }
  const current = getStockQuantity(world, handId, goodId);
  if (current < quantity) return { world, reason: 'no_stock' };
  const remaining = current - quantity;
  const entry = world.stock.find((row) => row.handId === handId && row.goodId === goodId);
  const floor = entry?.lockedQuantity ?? 0;
  if (entry?.locked === true && remaining < floor) {
    return { world, reason: 'stock_locked' };
  }
  return { world: upsert(world, handId, goodId, remaining, false), reason: null };
}

export function canAffordGoods(
  world: WorldState,
  handId: HandId,
  items: readonly { readonly goodId: ContentId; readonly quantity: number }[],
): boolean {
  return items.every((item) => {
    if (item.quantity <= 0) return true;
    if (isStockLocked(world, handId, item.goodId)) return false;
    return getStockQuantity(world, handId, item.goodId) >= item.quantity;
  });
}

export function transferGoods(
  world: WorldState,
  handId: HandId,
  items: readonly { readonly goodId: ContentId; readonly quantity: number }[],
  capacity: number,
): { readonly world: WorldState; readonly reason: string | null } {
  const total = items.reduce((sum, item) => sum + item.quantity, 0);
  if (totalStock(world, handId) + total > capacity) {
    return { world, reason: 'warehouse_full' };
  }
  let next = world;
  for (const item of items) {
    const result = removeGoods(next, handId, item.goodId, item.quantity);
    if (result.reason !== null) return { world, reason: result.reason };
    next = result.world;
  }
  return { world: next, reason: null };
}
