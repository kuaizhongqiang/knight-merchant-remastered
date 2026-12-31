/** 运输需求优先级：施工材料优先于生产输入，预留食堂补货与军队送粮（M5-02）。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GridPoint } from '../domain.ts';

export type DemandKind = 'construction' | 'production_input' | 'army_food' | 'canteen_replenish';

export interface Demand {
  readonly kind: DemandKind;
  readonly handId: HandId;
  readonly goodId: ContentId;
  readonly target: string;
  readonly destination: GridPoint;
  readonly remaining: number;
  /** 建筑类需求的送达目标实体 ID（食堂补货/生产输入/工地）；军队送粮为 0。 */
  readonly buildingId?: number;
}

const DEMAND_PRIORITY: Readonly<Record<DemandKind, number>> = {
  construction: 3,
  production_input: 2,
  army_food: 1,
  canteen_replenish: 1,
};

export function demandPriority(kind: DemandKind): number {
  return DEMAND_PRIORITY[kind];
}

export function compareDemands(left: Demand, right: Demand): number {
  const priority = demandPriority(right.kind) - demandPriority(left.kind);
  if (priority !== 0) return priority;
  if (left.target !== right.target) return left.target < right.target ? -1 : 1;
  if (left.goodId !== right.goodId) return left.goodId < right.goodId ? -1 : 1;
  return left.destination.y - right.destination.y || left.destination.x - right.destination.x;
}

export function sortDemands(demands: readonly Demand[]): readonly Demand[] {
  return [...demands].sort(compareDemands);
}
