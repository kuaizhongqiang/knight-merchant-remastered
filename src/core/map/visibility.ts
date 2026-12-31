/** Q-06=B 战争迷雾：0=未探索、1=已探索、2=当前可见；按阵营与确定性视野源更新。 */

import type { HandId } from '../../contracts/world.ts';
import type { GridPoint, HandVisibility, MapState, VisibilityLevel } from '../domain.ts';
import { tileIndex } from './tile-map.ts';

export interface VisionSource {
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export function getVisibility(
  map: MapState,
  handId: HandId,
  x: number,
  y: number,
): VisibilityLevel {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return 0;
  const entry = map.visibility.find((item) => item.handId === handId);
  if (entry === undefined) return 0;
  return entry.cells[tileIndex(x, y, map.width)] ?? 0;
}

export function isVisibleTo(map: MapState, handId: HandId, x: number, y: number): boolean {
  return getVisibility(map, handId, x, y) === 2;
}

export function isExploredBy(map: MapState, handId: HandId, x: number, y: number): boolean {
  return getVisibility(map, handId, x, y) >= 1;
}

/** 视野半径按曼哈顿距离（等距 4 向网格）；已探索永不回退为未探索。 */
export function updateVisibility(
  map: MapState,
  hands: readonly HandId[],
  sources: readonly VisionSource[],
): MapState {
  const size = map.width * map.height;
  const visibility: HandVisibility[] = [];
  for (const handId of [...hands].sort()) {
    const existing = map.visibility.find((entry) => entry.handId === handId)?.cells;
    const cells: VisibilityLevel[] = Array.from({ length: size }, (_, index) => {
      const previous = existing?.[index] ?? 0;
      return previous >= 1 ? 1 : 0;
    });
    for (const source of sources) {
      if (source.handId !== handId || source.radius < 0) continue;
      for (let y = 0; y < map.height; y += 1) {
        for (let x = 0; x < map.width; x += 1) {
          if (Math.abs(x - source.x) + Math.abs(y - source.y) > source.radius) continue;
          cells[tileIndex(x, y, map.width)] = 2;
        }
      }
    }
    visibility.push({ handId, cells });
  }
  return { ...map, visibility };
}

export function visibleTiles(map: MapState, handId: HandId): readonly GridPoint[] {
  const points: GridPoint[] = [];
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      if (isVisibleTo(map, handId, x, y)) points.push({ x, y });
    }
  }
  return points;
}
