/** 物流流场与路径缓存：按道路代数（roads.version）失效，派生数据不进入权威哈希。 */

import type { GridPoint, RoadCell, RoadState } from '../domain.ts';
import type { WorldState } from '../systems/slots.ts';
import { computeRoadConnectivity } from './connectivity.ts';
import { findRoadPath } from '../units/pathfinding.ts';

export interface FlowCache {
  version: number;
  cellsRef: readonly RoadCell[] | null;
  componentCount: number;
  components: readonly number[];
  paths: Map<string, readonly GridPoint[] | null>;
  flowFields: Map<string, Int32Array>;
  hits: number;
  misses: number;
}

export function createFlowCache(): FlowCache {
  return {
    version: -1,
    cellsRef: null,
    componentCount: 0,
    components: [],
    paths: new Map(),
    flowFields: new Map(),
    hits: 0,
    misses: 0,
  };
}

function ensureVersion(cache: FlowCache, roads: RoadState, width: number, height: number): void {
  if (
    cache.version === roads.version &&
    cache.cellsRef === roads.cells &&
    cache.components.length === width * height
  ) {
    return;
  }
  const connectivity = computeRoadConnectivity(width, height, roads.cells);
  cache.version = roads.version;
  cache.cellsRef = roads.cells;
  cache.componentCount = connectivity.componentCount;
  cache.components = connectivity.components;
  cache.paths.clear();
  cache.flowFields.clear();
}

/** 获取以目标格为源的多源流场（4 向 BFS 距离），按道路代数与目标缓存。 */
export function getFlowField(
  world: Pick<WorldState, 'domain'>,
  cache: FlowCache,
  target: GridPoint,
): Int32Array {
  if (world.domain === undefined) return new Int32Array(0);
  const { map, roads } = world.domain;
  ensureVersion(cache, roads, map.width, map.height);
  const size = map.width * map.height;
  const key = `${target.x}:${target.y}`;
  const cached = cache.flowFields.get(key);
  if (cached !== undefined) {
    cache.hits += 1;
    return cached;
  }
  cache.misses += 1;
  const distances = new Int32Array(size);
  distances.fill(-1);
  const complete = new Set<number>();
  for (const cell of roads.cells) {
    if (cell.status === 'complete') complete.add(cell.y * map.width + cell.x);
  }
  const start = target.y * map.width + target.x;
  if (complete.has(start)) {
    distances[start] = 0;
    const queue: number[] = [start];
    for (let head = 0; head < queue.length; head += 1) {
      const index = queue[head]!;
      const x = index % map.width;
      const y = Math.floor(index / map.width);
      const nextDistance = distances[index]! + 1;
      const neighbors = [
        y > 0 ? index - map.width : -1,
        x + 1 < map.width ? index + 1 : -1,
        y + 1 < map.height ? index + map.width : -1,
        x > 0 ? index - 1 : -1,
      ];
      for (const neighbor of neighbors) {
        if (neighbor < 0 || !complete.has(neighbor) || distances[neighbor] !== -1) continue;
        distances[neighbor] = nextDistance;
        queue.push(neighbor);
      }
    }
  }
  cache.flowFields.set(key, distances);
  return distances;
}

/** 读取（必要时重算）连通分量缓存。 */
export function getCachedComponents(
  world: Pick<WorldState, 'domain'>,
  cache: FlowCache,
): readonly number[] {
  if (world.domain === undefined) return [];
  const { map, roads } = world.domain;
  ensureVersion(cache, roads, map.width, map.height);
  return cache.components;
}

/** 读取（必要时重算）路径缓存；同一版本内重复查询命中缓存。 */
export function getCachedPath(
  world: Pick<WorldState, 'domain'>,
  cache: FlowCache,
  from: GridPoint,
  to: GridPoint,
): readonly GridPoint[] | null {
  if (world.domain === undefined) return null;
  const { map, roads } = world.domain;
  ensureVersion(cache, roads, map.width, map.height);
  const key = `${from.x},${from.y}->${to.x},${to.y}`;
  if (cache.paths.has(key)) {
    cache.hits += 1;
    return cache.paths.get(key) ?? null;
  }
  cache.misses += 1;
  const path = findRoadPath(roads, from, to);
  cache.paths.set(key, path);
  return path;
}

export function invalidateFlowCache(cache: FlowCache): void {
  cache.version = -1;
  cache.cellsRef = null;
  cache.components = [];
  cache.componentCount = 0;
  cache.paths.clear();
  cache.flowFields.clear();
}

export function flowCacheStats(cache: FlowCache): {
  readonly version: number;
  readonly paths: number;
  readonly flowFields: number;
  readonly hits: number;
  readonly misses: number;
  readonly componentCount: number;
} {
  return {
    version: cache.version,
    paths: cache.paths.size,
    flowFields: cache.flowFields.size,
    hits: cache.hits,
    misses: cache.misses,
    componentCount: cache.componentCount,
  };
}
