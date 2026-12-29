/** 建筑最小内容：本工作包只登记地图初始仓库，占地/入口/解锁字段由 M3-03 补全。 */

import type { ContentId } from '../contracts/ids.ts';
import type { ContentEntry } from './registry.ts';

export interface BuildingDef extends ContentEntry {
  readonly family: 'buildings';
  readonly nameKey: string;
}

export const BUILDINGS: readonly BuildingDef[] = [
  { id: 'base:warehouse', family: 'buildings', nameKey: 'content.building.warehouse' },
];

export function getBuilding(id: ContentId): BuildingDef | undefined {
  return BUILDINGS.find((building) => building.id === id);
}
