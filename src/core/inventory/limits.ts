/** 库存上限与溢出策略：超容量整批拒绝并输出 warehouse_full，不产生部分增减。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import { addGoods, totalStock } from './inventory.ts';
import { warehouseCapacity } from './warehouse.ts';
import type { WorldState } from '../systems/slots.ts';

export function canAcceptGoods(
  world: WorldState,
  handId: HandId,
  items: readonly { readonly goodId: ContentId; readonly quantity: number }[],
): boolean {
  const total = items.reduce((sum, item) => sum + item.quantity, 0);
  return totalStock(world, handId) + total <= warehouseCapacity();
}

export function depositWithLimit(
  world: WorldState,
  handId: HandId,
  goodId: ContentId,
  quantity: number,
): { readonly world: WorldState; readonly reason: 'warehouse_full' | 'invalid_quantity' | null } {
  return addGoods(world, handId, goodId, quantity, warehouseCapacity());
}
