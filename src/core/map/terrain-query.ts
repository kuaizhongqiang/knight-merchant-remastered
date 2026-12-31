/** 地形通行与可建造查询：只读内容定义，不写权威状态。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { TerrainInfo } from '../data.ts';
import type { MapState } from '../domain.ts';
import { getTile, inBounds } from './tile-map.ts';

export function isPassable(
  map: MapState,
  x: number,
  y: number,
  terrains: ReadonlyMap<ContentId, TerrainInfo>,
): boolean {
  const tile = getTile(map, x, y);
  if (tile === undefined) return false;
  const info = terrains.get(tile);
  return info !== undefined && info.walkable;
}

export function isBuildable(
  map: MapState,
  x: number,
  y: number,
  terrains: ReadonlyMap<ContentId, TerrainInfo>,
): boolean {
  const tile = getTile(map, x, y);
  if (tile === undefined) return false;
  const info = terrains.get(tile);
  return info !== undefined && info.buildable;
}

export function isInsideMap(map: MapState, x: number, y: number): boolean {
  return inBounds(x, y, map.width, map.height);
}
