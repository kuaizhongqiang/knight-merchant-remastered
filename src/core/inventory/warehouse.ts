/** 仓库与阵营库存上限：合计容量 500（Q-26=A 按阵营独立；Q-20=C 金币占普通容量）。 */

import type { HandId } from '../../contracts/world.ts';
import type { WorldState } from '../systems/slots.ts';
import { totalStock } from './inventory.ts';

/** 原版合法核验值待实机核对；当前按已确认草案 500 件/阵营。 */
export const WAREHOUSE_CAPACITY_PER_HAND = 500;

export function warehouseCapacity(): number {
  return WAREHOUSE_CAPACITY_PER_HAND;
}

export function warehouseUsed(world: WorldState, handId: HandId): number {
  return totalStock(world, handId);
}

export function warehouseFree(world: WorldState, handId: HandId): number {
  return Math.max(0, warehouseCapacity() - warehouseUsed(world, handId));
}

export function hasCompleteWarehouse(world: WorldState, handId: HandId): boolean {
  return (world.domain?.buildings ?? []).some(
    (building) =>
      building.handId === handId &&
      building.status === 'complete' &&
      building.buildingId === 'base:warehouse',
  );
}
