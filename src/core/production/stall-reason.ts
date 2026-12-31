/** 生产停工原因（S3 启用的缺料/缺工/断路/满仓；食物相关原因由 M5-02 扩展，Q-25=A）。 */

import type { StallReason } from '../domain.ts';

export interface ProductionStallContext {
  readonly hasRoad: boolean;
  readonly hasInputs: boolean;
  readonly hasWorker: boolean;
  readonly warehouseFull: boolean;
}

/** 按优先级返回停工原因；无停工返回 null。 */
export function productionStallReason(context: ProductionStallContext): StallReason | null {
  if (!context.hasRoad) return 'no_road';
  if (context.warehouseFull) return 'warehouse_full';
  if (!context.hasInputs) return 'no_input';
  if (!context.hasWorker) return 'no_worker';
  return null;
}

export function isFoodStallReason(reason: StallReason | null): boolean {
  return reason === 'no_food' || reason === 'workers_eating';
}
