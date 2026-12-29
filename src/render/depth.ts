/** 稳定深度排序：等距投影深度 + 层序号 + 稳定 ID，保证同帧与跨帧顺序确定。 */
import type { TileCoordinate } from './iso.ts';

export interface DepthEntry {
  readonly id: string;
  readonly tile: TileCoordinate;
  readonly layerOrder?: number;
}

export function depthOf(tile: TileCoordinate): number {
  return tile.x + tile.y;
}

function compareText(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

export function compareDepth(left: DepthEntry, right: DepthEntry): number {
  const depthDelta = depthOf(left.tile) - depthOf(right.tile);
  if (depthDelta !== 0) return depthDelta;
  const layerDelta = (left.layerOrder ?? 0) - (right.layerOrder ?? 0);
  if (layerDelta !== 0) return layerDelta;
  return compareText(left.id, right.id);
}

export function sortByDepth<T extends DepthEntry>(items: readonly T[]): T[] {
  return [...items].sort(compareDepth);
}
