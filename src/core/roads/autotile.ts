/** 4 向自动拼接掩码：N=1、E=2、S=4、W=8；斜向走阶梯式，不直连对角。 */

import type { MapState, RoadCell } from '../domain.ts';

export const ROAD_N = 1;
export const ROAD_E = 2;
export const ROAD_S = 4;
export const ROAD_W = 8;

export type RoadMask = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

function isRoad(x: number, y: number, cellsByKey: ReadonlyMap<string, RoadCell>): boolean {
  return cellsByKey.has(`${x}:${y}`);
}

export function computeRoadMask(x: number, y: number, cells: readonly RoadCell[]): RoadMask {
  const byKey = new Map(cells.map((cell) => [`${cell.x}:${cell.y}`, cell]));
  if (!isRoad(x, y, byKey)) return 0;
  let mask = 0;
  if (isRoad(x, y - 1, byKey)) mask |= ROAD_N;
  if (isRoad(x + 1, y, byKey)) mask |= ROAD_E;
  if (isRoad(x, y + 1, byKey)) mask |= ROAD_S;
  if (isRoad(x - 1, y, byKey)) mask |= ROAD_W;
  return mask as RoadMask;
}

export function computeAllRoadMasks(
  map: MapState,
  cells: readonly RoadCell[],
): readonly RoadMask[] {
  const byKey = new Map(cells.map((cell) => [`${cell.x}:${cell.y}`, cell]));
  return Array.from({ length: map.width * map.height }, (_, index) => {
    const x = index % map.width;
    const y = Math.floor(index / map.width);
    if (!isRoad(x, y, byKey)) return 0;
    let mask = 0;
    if (isRoad(x, y - 1, byKey)) mask |= ROAD_N;
    if (isRoad(x + 1, y, byKey)) mask |= ROAD_E;
    if (isRoad(x, y + 1, byKey)) mask |= ROAD_S;
    if (isRoad(x - 1, y, byKey)) mask |= ROAD_W;
    return mask as RoadMask;
  });
}
