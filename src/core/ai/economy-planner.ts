/** AI 经济规划：放置建筑并选择入口接入己方完工路网的合法地块；无地块时规划扩展道路。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { GameData } from '../data.ts';
import type { AiAction } from './actions.ts';
import { nextBuildTarget } from './build-order.ts';
import type { AiObservation } from './observation.ts';

const ROAD_NEIGHBORS = [
  { x: 0, y: 1 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: -1, y: 0 },
] as const;

const BFS_NEIGHBORS = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
] as const;

interface GridSite {
  readonly x: number;
  readonly y: number;
}

function tileKey(x: number, y: number): string {
  return `${x}:${y}`;
}

function tileInBounds(observation: AiObservation, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < observation.mapWidth && y < observation.mapHeight;
}

function isBuildable(observation: AiObservation, x: number, y: number): boolean {
  if (!tileInBounds(observation, x, y)) return false;
  return observation.buildable[y * observation.mapWidth + x] === true;
}

function footprintBlocked(observation: AiObservation): Set<string> {
  const blocked = new Set<string>();
  for (const building of observation.ownBuildings) {
    for (let dy = 0; dy < building.height; dy += 1) {
      for (let dx = 0; dx < building.width; dx += 1) {
        blocked.add(tileKey(building.x + dx, building.y + dy));
      }
    }
  }
  for (const building of observation.visibleEnemyBuildings) {
    for (let dy = 0; dy < building.height; dy += 1) {
      for (let dx = 0; dx < building.width; dx += 1) {
        blocked.add(tileKey(building.x + dx, building.y + dy));
      }
    }
  }
  for (const road of observation.ownRoads) blocked.add(tileKey(road.x, road.y));
  for (const road of observation.visibleEnemyRoads) blocked.add(tileKey(road.x, road.y));
  for (const node of observation.knownResourceNodes) blocked.add(tileKey(node.x, node.y));
  return blocked;
}

/** 检查建筑占地不覆盖已知道路、建筑与资源点；资源点不是障碍但避免与采集点重叠影响可达性。 */
export function isSiteFree(
  observation: AiObservation,
  x: number,
  y: number,
  width: number,
  height: number,
): boolean {
  const occupied = new Set<string>();
  for (const building of observation.ownBuildings) {
    for (let dy = 0; dy < building.height; dy += 1) {
      for (let dx = 0; dx < building.width; dx += 1) {
        occupied.add(tileKey(building.x + dx, building.y + dy));
      }
    }
  }
  for (const building of observation.visibleEnemyBuildings) {
    for (let dy = 0; dy < building.height; dy += 1) {
      for (let dx = 0; dx < building.width; dx += 1) {
        occupied.add(tileKey(building.x + dx, building.y + dy));
      }
    }
  }
  for (const road of observation.ownRoads) occupied.add(tileKey(road.x, road.y));
  for (const road of observation.visibleEnemyRoads) occupied.add(tileKey(road.x, road.y));
  for (const node of observation.knownResourceNodes) occupied.add(tileKey(node.x, node.y));
  for (let dy = 0; dy < height; dy += 1) {
    for (let dx = 0; dx < width; dx += 1) {
      if (occupied.has(tileKey(x + dx, y + dy))) return false;
    }
  }
  return true;
}

function entranceConnectedToOwnRoad(
  observation: AiObservation,
  entrance: { readonly x: number; readonly y: number },
): boolean {
  return ROAD_NEIGHBORS.some((offset) =>
    observation.ownRoads.some(
      (road) =>
        road.status === 'complete' &&
        road.x === entrance.x + offset.x &&
        road.y === entrance.y + offset.y,
    ),
  );
}

function siteFits(
  observation: AiObservation,
  data: GameData,
  buildingId: ContentId,
  x: number,
  y: number,
): {
  readonly entrance: GridSite;
  readonly info: NonNullable<ReturnType<GameData['buildings']['get']>>;
} | null {
  const info = data.buildings.get(buildingId);
  if (info === undefined) return null;
  const entrance = { x: x + info.entranceOffset.x, y: y + info.entranceOffset.y };
  if (!tileInBounds(observation, entrance.x, entrance.y)) return null;
  for (let dy = 0; dy < info.height; dy += 1) {
    for (let dx = 0; dx < info.width; dx += 1) {
      if (!isBuildable(observation, x + dx, y + dy)) return null;
    }
  }
  if (!isSiteFree(observation, x, y, info.width, info.height)) return null;
  return { entrance, info };
}

export function findBuildingSite(
  observation: AiObservation,
  data: GameData,
  buildingId: ContentId,
  blockedSites?: ReadonlySet<string>,
): GridSite | null {
  const info = data.buildings.get(buildingId);
  if (info === undefined) return null;
  for (let y = 0; y < observation.mapHeight; y += 1) {
    for (let x = 0; x < observation.mapWidth; x += 1) {
      if (blockedSites?.has(tileKey(x, y)) === true) continue;
      const fit = siteFits(observation, data, buildingId, x, y);
      if (fit === null) continue;
      if (!entranceConnectedToOwnRoad(observation, fit.entrance)) continue;
      return { x, y };
    }
  }
  return null;
}

/**
 * 计算从己方道路链（含在建道路）向外每格可建道路的最短新路路径；
 * 仅使用己方信息与静态可建造性，不读取迷雾隐藏内容。
 */
function computeRoadPaths(
  observation: AiObservation,
  blockedRoadTiles: ReadonlySet<string> | undefined,
): ReadonlyMap<string, readonly GridSite[]> {
  const blocked = footprintBlocked(observation);
  const ownRoads = [...observation.ownRoads]
    .map((road) => ({ x: road.x, y: road.y }))
    .sort((left, right) => (left.y !== right.y ? left.y - right.y : left.x - right.x));
  for (const road of ownRoads) blocked.add(tileKey(road.x, road.y));
  const freeForRoad = (x: number, y: number): boolean =>
    isBuildable(observation, x, y) &&
    !blocked.has(tileKey(x, y)) &&
    !blockedRoadTiles?.has(tileKey(x, y));
  const paths = new Map<string, readonly GridSite[]>();
  const queue: GridSite[] = [];
  for (const road of ownRoads) {
    for (const offset of BFS_NEIGHBORS) {
      const x = road.x + offset.x;
      const y = road.y + offset.y;
      const key = tileKey(x, y);
      if (!freeForRoad(x, y) || paths.has(key)) continue;
      paths.set(key, [{ x, y }]);
      queue.push({ x, y });
    }
  }
  for (let head = 0; head < queue.length; head += 1) {
    const cell = queue[head]!;
    const path = paths.get(tileKey(cell.x, cell.y))!;
    for (const offset of BFS_NEIGHBORS) {
      const x = cell.x + offset.x;
      const y = cell.y + offset.y;
      const key = tileKey(x, y);
      if (!freeForRoad(x, y) || paths.has(key)) continue;
      paths.set(key, [...path, { x, y }]);
      queue.push({ x, y });
    }
  }
  return paths;
}

/**
 * 当没有可直接接入路网的工地时，寻找一个可建造场地并给出接入其入口的
 * 最短新路路径（按路径长度、再按场地 y/x 稳定排序）；返回路径首格供逐 tick 扩展。
 */
export function planRoadExtension(
  observation: AiObservation,
  data: GameData,
  buildingId: ContentId,
  blockedSites?: ReadonlySet<string>,
  blockedRoadTiles?: ReadonlySet<string>,
): { readonly site: GridSite; readonly road: GridSite } | null {
  const info = data.buildings.get(buildingId);
  if (info === undefined) return null;
  const paths = computeRoadPaths(observation, blockedRoadTiles);
  let best: { readonly site: GridSite; readonly path: readonly GridSite[] } | null = null;
  for (let y = 0; y < observation.mapHeight; y += 1) {
    for (let x = 0; x < observation.mapWidth; x += 1) {
      if (blockedSites?.has(tileKey(x, y)) === true) continue;
      const fit = siteFits(observation, data, buildingId, x, y);
      if (fit === null) continue;
      const footprint = new Set<string>();
      for (let dy = 0; dy < info.height; dy += 1) {
        for (let dx = 0; dx < info.width; dx += 1) {
          footprint.add(tileKey(x + dx, y + dy));
        }
      }
      let sitePath: readonly GridSite[] | null = null;
      for (const offset of ROAD_NEIGHBORS) {
        const goalX = fit.entrance.x + offset.x;
        const goalY = fit.entrance.y + offset.y;
        const path = paths.get(tileKey(goalX, goalY));
        if (path === undefined) continue;
        if (path.some((cell) => footprint.has(tileKey(cell.x, cell.y)))) continue;
        if (sitePath === null || path.length < sitePath.length) sitePath = path;
      }
      if (sitePath === null) continue;
      if (best === null || sitePath.length < best.path.length) {
        best = { site: { x, y }, path: sitePath };
      }
    }
  }
  if (best === null) return null;
  const first = best.path[0]!;
  return { site: best.site, road: { x: first.x, y: first.y } };
}

export interface EconomyPlanOptions {
  /** 历史被权威层拒绝的选址原点（如迷雾中的不可见占位），用于改选下一个候选地块。 */
  readonly blockedSites?: ReadonlySet<string>;
  /** 历史被权威层拒绝的道路格，路网扩展时绕开。 */
  readonly blockedRoadTiles?: ReadonlySet<string>;
}

export function planEconomy(
  observation: AiObservation,
  data: GameData,
  options: EconomyPlanOptions = {},
): readonly AiAction[] {
  const target = nextBuildTarget(observation, data);
  if (target === null) return [];
  const site = findBuildingSite(observation, data, target, options.blockedSites);
  if (site !== null) {
    return [{ type: 'PLACE_BUILDING', payload: { buildingId: target, x: site.x, y: site.y } }];
  }
  const extension = planRoadExtension(
    observation,
    data,
    target,
    options.blockedSites,
    options.blockedRoadTiles,
  );
  if (extension === null) return [];
  return [{ type: 'PLACE_ROAD', payload: { x: extension.road.x, y: extension.road.y } }];
}
