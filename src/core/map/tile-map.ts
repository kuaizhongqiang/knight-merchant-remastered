/** 地块网格与地图加载：统一以行优先 (y * width + x) 索引，边界外查询返回 undefined。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { MapState, ResourceNodeState } from '../domain.ts';

export interface ResourceNodeSource {
  readonly x: number;
  readonly y: number;
  readonly resourceId: ContentId;
  readonly goodId: ContentId;
  readonly remaining: number;
  readonly max?: number;
  readonly regrowPerTick?: number;
}

export interface MapDataSource {
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly ContentId[];
  readonly resourceNodes?: readonly ResourceNodeSource[];
}

export function tileIndex(x: number, y: number, width: number): number {
  return y * width + x;
}

export function inBounds(x: number, y: number, width: number, height: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < width && y < height;
}

export function getTile(map: MapState, x: number, y: number): ContentId | undefined {
  if (!inBounds(x, y, map.width, map.height)) return undefined;
  return map.tiles[tileIndex(x, y, map.width)];
}

export function setTile(map: MapState, x: number, y: number, terrainId: ContentId): MapState {
  if (!inBounds(x, y, map.width, map.height)) return map;
  const tiles = [...map.tiles];
  tiles[tileIndex(x, y, map.width)] = terrainId;
  return { ...map, tiles };
}

export function createMapState(source: MapDataSource, hands: readonly HandId[] = []): MapState {
  const tiles = [...source.tiles];
  const resourceNodes: ResourceNodeState[] = (source.resourceNodes ?? [])
    .map((node) => {
      const max = node.max ?? node.remaining;
      return {
        id: `node:${node.x}:${node.y}`,
        x: node.x,
        y: node.y,
        resourceId: node.resourceId,
        goodId: node.goodId,
        remaining: node.remaining,
        max,
        regrowPerTick: node.regrowPerTick ?? 0,
      };
    })
    .sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
  const visibility = hands.map((handId) => ({
    handId,
    cells: Array.from({ length: source.width * source.height }, () => 0 as const),
  }));
  return {
    width: source.width,
    height: source.height,
    tiles,
    resourceNodes,
    visibility,
  };
}

/** 确定性遍历资源点：按坐标 (y, x) 稳定排序。 */
export function sortedResourceNodes(map: MapState): readonly ResourceNodeState[] {
  return [...map.resourceNodes].sort((left, right) =>
    left.y !== right.y ? left.y - right.y : left.x - right.x,
  );
}
