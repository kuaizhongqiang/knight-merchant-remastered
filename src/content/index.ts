/** 内容层公开入口：加载时不产生副作用，由 app 组合根调用 getContentPack。 */

import { baseContentPack } from './pack.ts';
import { createRegistryFromEntries, listByFamily } from './registry.ts';
import type { ContentPack } from './validate.ts';
import type { MapDef } from './maps/versus-01.ts';

export * from './registry.ts';
export * from './validate.ts';
export { baseContentPack } from './pack.ts';
export { getMessage, zhCN } from './i18n/zh-CN.ts';
export type {
  MapDef,
  MapResourceNodeDef,
  MapStartingBuilding,
  MapStartingRoad,
  MapStartingStock,
  MapStartingUnit,
} from './maps/versus-01.ts';
export { BUILDINGS, getBuilding, type BuildingDef } from './buildings.ts';
export { GOODS, getGood, type GoodDef } from './goods.ts';
export { RECIPES, getRecipe, type RecipeDef } from './recipes.ts';
export { UNITS, getUnit, type UnitDef } from './units.ts';
export { TERRAIN, type TerrainDef } from './terrain.ts';
export { versus01Map } from './maps/versus-01.ts';
export {
  MISSIONS,
  tutorial01Mission,
  type MissionDef,
  type MissionObjective,
} from './missions/tutorial-01.ts';

export function getContentPack(): ContentPack {
  return baseContentPack;
}

/** 按 mapId 从已校验内容包中查找地图定义，不硬编码实体或开局库存。 */
export function findMap(pack: ContentPack, mapId: string): MapDef | undefined {
  const registry = createRegistryFromEntries(pack.entries);
  return listByFamily<MapDef>(registry, 'maps').find((map) => map.mapId === mapId);
}
