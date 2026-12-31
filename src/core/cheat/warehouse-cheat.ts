/** 官方修改器仓库数量操作：设置/增减，非法值直接拒绝，不产生负库存或超上限。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import { MAX_STOCK_QUANTITY } from '../command-queue.ts';
import type { WorldState } from '../systems/slots.ts';

export type WarehouseCheatReason = 'invalid_quantity';

function compareStockOrder(
  leftHand: HandId,
  leftGood: ContentId,
  rightHand: HandId,
  rightGood: ContentId,
): number {
  if (leftHand !== rightHand) return leftHand < rightHand ? -1 : 1;
  if (leftGood !== rightGood) return leftGood < rightGood ? -1 : 1;
  return 0;
}

function validQuantity(quantity: number): boolean {
  return Number.isSafeInteger(quantity) && quantity >= 0 && quantity <= MAX_STOCK_QUANTITY;
}

/** 直接设置库存数量（仅修改器命令可直接改锁定值）；已锁定时同步更新锁定下限。 */
export function setStockQuantity(
  world: WorldState,
  handId: HandId,
  goodId: ContentId,
  quantity: number,
): { readonly world: WorldState; readonly reason: WarehouseCheatReason | null } {
  if (!validQuantity(quantity)) return { world, reason: 'invalid_quantity' };
  const index = world.stock.findIndex((item) => item.handId === handId && item.goodId === goodId);
  const stock = world.stock.map((entry) => ({ ...entry }));
  if (index < 0) {
    stock.push({ handId, goodId, quantity, locked: false });
  } else {
    const previous = stock[index]!;
    stock[index] = {
      ...previous,
      quantity,
      ...(previous.locked ? { lockedQuantity: quantity } : {}),
    };
  }
  stock.sort((left, right) =>
    compareStockOrder(left.handId, left.goodId, right.handId, right.goodId),
  );
  return { world: { ...world, stock }, reason: null };
}

/** 增减库存数量；结果必须仍在合法区间，否则拒绝整笔操作。 */
export function adjustStockQuantity(
  world: WorldState,
  handId: HandId,
  goodId: ContentId,
  delta: number,
): { readonly world: WorldState; readonly reason: WarehouseCheatReason | null } {
  if (!Number.isSafeInteger(delta)) return { world, reason: 'invalid_quantity' };
  const current =
    world.stock.find((item) => item.handId === handId && item.goodId === goodId)?.quantity ?? 0;
  const next = current + delta;
  if (!validQuantity(next)) return { world, reason: 'invalid_quantity' };
  return setStockQuantity(world, handId, goodId, next);
}
