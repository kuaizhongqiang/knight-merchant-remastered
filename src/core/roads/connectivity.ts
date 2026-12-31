/** 道路连通分量唯一权威模块：4 向连接、脏区域增量更新与确定性分量编号。 */

import type { GridPoint, RoadCell, RoadState } from '../domain.ts';
import { ROAD_DIRECTIONS, roadKey } from './road-graph.ts';

export interface RoadConnectivity {
  readonly components: readonly number[];
  readonly componentCount: number;
}

function neighborsOf(index: number, width: number, height: number): number[] {
  const x = index % width;
  const y = Math.floor(index / width);
  const result: number[] = [];
  for (const direction of ROAD_DIRECTIONS) {
    const nx = x + direction.x;
    const ny = y + direction.y;
    if (nx >= 0 && ny >= 0 && nx < width && ny < height) result.push(ny * width + nx);
  }
  return result;
}

/** 按 (y, x) 扫描顺序分配分量 ID，保证与插入顺序无关。 */
export function computeRoadConnectivity(
  width: number,
  height: number,
  cells: readonly RoadCell[],
): RoadConnectivity {
  const size = width * height;
  const complete = new Set(
    cells.filter((cell) => cell.status === 'complete').map((cell) => cell.y * width + cell.x),
  );
  const components = Array.from({ length: size }, () => -1);
  let componentCount = 0;
  for (let index = 0; index < size; index += 1) {
    if (!complete.has(index) || components[index] !== -1) continue;
    const id = componentCount;
    componentCount += 1;
    const queue = [index];
    components[index] = id;
    for (let head = 0; head < queue.length; head += 1) {
      for (const neighbor of neighborsOf(queue[head]!, width, height)) {
        if (complete.has(neighbor) && components[neighbor] === -1) {
          components[neighbor] = id;
          queue.push(neighbor);
        }
      }
    }
  }
  return { components, componentCount };
}

/** 规范化分量 ID：按首次出现的格子顺序重编号，增量与全量结果完全一致。 */
function canonicalize(components: number[]): RoadConnectivity {
  const remap = new Map<number, number>();
  let nextId = 0;
  const normalized = components.map((id) => {
    if (id === -1) return -1;
    let mapped = remap.get(id);
    if (mapped === undefined) {
      mapped = nextId;
      nextId += 1;
      remap.set(id, mapped);
    }
    return mapped;
  });
  return { components: normalized, componentCount: nextId };
}

/** 脏区域增量更新：只重算受影响的旧分量及新增道路邻域，再规范化编号。 */
export function updateConnectivity(
  roads: RoadState,
  width: number,
  height: number,
  dirty: readonly GridPoint[],
): RoadState {
  const size = width * height;
  const complete = new Set(
    roads.cells.filter((cell) => cell.status === 'complete').map((cell) => cell.y * width + cell.x),
  );
  if (
    dirty.length === 0 &&
    roads.components.length === size &&
    roads.componentCount === computeRoadConnectivity(width, height, roads.cells).componentCount
  ) {
    return roads;
  }
  const components =
    roads.components.length === size
      ? [...roads.components]
      : Array.from({ length: size }, () => -1);
  const affected = new Set<number>();
  for (const point of dirty) {
    if (point.x < 0 || point.y < 0 || point.x >= width || point.y >= height) continue;
    const index = point.y * width + point.x;
    affected.add(index);
    for (const neighbor of neighborsOf(index, width, height)) {
      affected.add(neighbor);
    }
  }
  // 桥接可能连接多个旧分量：把受影响邻域触及的旧分量整体纳入重算区域。
  const affectedIds = new Set<number>();
  for (const index of affected) {
    if (components[index] !== -1) affectedIds.add(components[index]!);
  }
  for (let index = 0; index < size; index += 1) {
    if (affectedIds.has(components[index]!)) affected.add(index);
  }
  for (const index of affected) components[index] = -1;

  let provisionalId = Math.max(-1, ...components) + 1;
  const indices = [...affected].sort((left, right) => left - right);
  for (const index of indices) {
    if (!complete.has(index) || components[index] !== -1) continue;
    const id = provisionalId;
    provisionalId += 1;
    const queue = [index];
    components[index] = id;
    for (let head = 0; head < queue.length; head += 1) {
      for (const neighbor of neighborsOf(queue[head]!, width, height)) {
        if (complete.has(neighbor) && components[neighbor] === -1) {
          components[neighbor] = id;
          queue.push(neighbor);
        }
      }
    }
  }
  const canonical = canonicalize(components);
  return {
    ...roads,
    components: canonical.components,
    componentCount: canonical.componentCount,
    version: roads.version + 1,
  };
}

export function getComponentAt(roads: RoadState, width: number, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= width) return -1;
  return roads.components[y * width + x] ?? -1;
}

export function areRoadsConnected(
  roads: RoadState,
  width: number,
  from: GridPoint,
  to: GridPoint,
): boolean {
  const a = getComponentAt(roads, width, from.x, from.y);
  const b = getComponentAt(roads, width, to.x, to.y);
  return a !== -1 && a === b;
}

export { roadKey };
