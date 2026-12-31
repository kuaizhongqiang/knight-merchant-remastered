/** 建筑内容定义：M3-03 仅补全已有 base:warehouse 的占地/入口/解锁字段，其余建筑由后续工作包首次登记。 */

import type { ContentId } from '../contracts/ids.ts';
import type { ContentEntry } from './registry.ts';

export type BuildingRole =
  | 'warehouse'
  | 'school'
  | 'canteen'
  | 'barracks'
  | 'sawmill'
  | 'mill'
  | 'bakery'
  | 'mint'
  | 'woodcutter'
  | 'farm'
  | 'quarry'
  | 'gold_mine'
  | 'iron_mine'
  | 'watchtower';

export interface BuildingCostItem {
  readonly goodId: ContentId;
  readonly quantity: number;
}

export interface BuildingDef extends ContentEntry {
  readonly family: 'buildings';
  readonly nameKey: string;
  readonly width: number;
  readonly height: number;
  readonly entranceOffset: { readonly x: number; readonly y: number };
  readonly cost: readonly BuildingCostItem[];
  readonly buildTicks: number;
  readonly unlockAfter: readonly ContentId[];
  readonly role: BuildingRole;
  readonly visionRadius: number;
  readonly foodCapacity?: number;
}

export const BUILDINGS: readonly BuildingDef[] = [
  {
    id: 'base:warehouse',
    family: 'buildings',
    nameKey: 'content.building.warehouse',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [],
    buildTicks: 0,
    unlockAfter: [],
    role: 'warehouse',
    visionRadius: 4,
  },
];

export function getBuilding(id: ContentId): BuildingDef | undefined {
  return BUILDINGS.find((building) => building.id === id);
}
