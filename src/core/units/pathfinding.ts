/** 道路图 BFS 寻路（4 向、确定性顺序、按 roads.version 失效缓存）。 */

import type { GridPoint, RoadState } from '../domain.ts';
import { ROAD_DIRECTIONS } from '../roads/road-graph.ts';

export interface PathCache {
  version: number;
  readonly paths: Map<string, readonly GridPoint[]>;
}

export function createPathCache(): PathCache {
  return { version: -1, paths: new Map() };
}

export function pathKey(from: GridPoint, to: GridPoint): string {
  return `${from.x}:${from.y}->${to.x}:${to.y}`;
}

/** 仅沿完工道路 4 向寻路；起终点需为道路格，返回包含起终点的路径。 */
export function findRoadPath(
  roads: RoadState,
  from: GridPoint,
  to: GridPoint,
  cache?: PathCache,
): readonly GridPoint[] | null {
  if (cache !== undefined && cache.version === roads.version) {
    const cached = cache.paths.get(pathKey(from, to));
    if (cached !== undefined) return cached;
  }
  const complete = new Set(
    roads.cells.filter((cell) => cell.status === 'complete').map((cell) => `${cell.x}:${cell.y}`),
  );
  if (!complete.has(`${from.x}:${from.y}`) || !complete.has(`${to.x}:${to.y}`)) return null;
  const start = `${from.x}:${from.y}`;
  const goal = `${to.x}:${to.y}`;
  const parent = new Map<string, string | null>([[start, null]]);
  const points = new Map<string, GridPoint>([[start, from]]);
  const queue: GridPoint[] = [from];
  let found = false;
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head]!;
    const currentKey = `${current.x}:${current.y}`;
    if (currentKey === goal) {
      found = true;
      break;
    }
    for (const direction of ROAD_DIRECTIONS) {
      const next: GridPoint = { x: current.x + direction.x, y: current.y + direction.y };
      const nextKey = `${next.x}:${next.y}`;
      if (!complete.has(nextKey) || parent.has(nextKey)) continue;
      parent.set(nextKey, currentKey);
      points.set(nextKey, next);
      queue.push(next);
    }
  }
  if (!found) return null;
  const path: GridPoint[] = [];
  let cursor: string | null = goal;
  while (cursor !== null) {
    path.push(points.get(cursor)!);
    cursor = parent.get(cursor) ?? null;
  }
  path.reverse();
  if (cache !== undefined) {
    if (cache.version !== roads.version) {
      cache.paths.clear();
      cache.version = roads.version;
    }
    cache.paths.set(pathKey(from, to), path);
  }
  return path;
}

/** 避开被占用格的 4 向寻路；终点被占用时允许进入终点以完成送达。 */
export function findRoadPathAvoiding(
  roads: RoadState,
  from: GridPoint,
  to: GridPoint,
  blocked: ReadonlySet<string>,
): readonly GridPoint[] | null {
  const complete = new Set(
    roads.cells.filter((cell) => cell.status === 'complete').map((cell) => `${cell.x}:${cell.y}`),
  );
  if (!complete.has(`${from.x}:${from.y}`) || !complete.has(`${to.x}:${to.y}`)) return null;
  const start = `${from.x}:${from.y}`;
  const goal = `${to.x}:${to.y}`;
  const parent = new Map<string, string | null>([[start, null]]);
  const points = new Map<string, GridPoint>([[start, from]]);
  const queue: GridPoint[] = [from];
  let found = false;
  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head]!;
    const currentKey = `${current.x}:${current.y}`;
    if (currentKey === goal) {
      found = true;
      break;
    }
    for (const direction of ROAD_DIRECTIONS) {
      const next: GridPoint = { x: current.x + direction.x, y: current.y + direction.y };
      const nextKey = `${next.x}:${next.y}`;
      if (!complete.has(nextKey) || parent.has(nextKey)) continue;
      if (nextKey !== goal && blocked.has(nextKey)) continue;
      parent.set(nextKey, currentKey);
      points.set(nextKey, next);
      queue.push(next);
    }
  }
  if (!found) return null;
  const path: GridPoint[] = [];
  let cursor: string | null = goal;
  while (cursor !== null) {
    path.push(points.get(cursor)!);
    cursor = parent.get(cursor) ?? null;
  }
  path.reverse();
  return path;
}

export function pathLength(path: readonly GridPoint[]): number {
  return Math.max(0, path.length - 1);
}
