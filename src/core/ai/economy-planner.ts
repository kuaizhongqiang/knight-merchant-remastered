/** AI 经济规划：放置建筑并选择入口接入己方完工路网的合法地块。 */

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

function tileInBounds(observation: AiObservation, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < observation.mapWidth && y < observation.mapHeight;
}

function isBuildable(observation: AiObservation, x: number, y: number): boolean {
  if (!tileInBounds(observation, x, y)) return false;
  return observation.buildable[y * observation.mapWidth + x] === true;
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
        occupied.add(`${building.x + dx}:${building.y + dy}`);
      }
    }
  }
  for (const building of observation.visibleEnemyBuildings) {
    for (let dy = 0; dy < building.height; dy += 1) {
      for (let dx = 0; dx < building.width; dx += 1) {
        occupied.add(`${building.x + dx}:${building.y + dy}`);
      }
    }
  }
  for (const road of observation.ownRoads) occupied.add(`${road.x}:${road.y}`);
  for (const road of observation.visibleEnemyRoads) occupied.add(`${road.x}:${road.y}`);
  for (const node of observation.knownResourceNodes) occupied.add(`${node.x}:${node.y}`);
  for (let dy = 0; dy < height; dy += 1) {
    for (let dx = 0; dx < width; dx += 1) {
      if (occupied.has(`${x + dx}:${y + dy}`)) return false;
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

export function findBuildingSite(
  observation: AiObservation,
  data: GameData,
  buildingId: ContentId,
): { readonly x: number; readonly y: number } | null {
  const info = data.buildings.get(buildingId);
  if (info === undefined) return null;
  for (let y = 0; y < observation.mapHeight; y += 1) {
    for (let x = 0; x < observation.mapWidth; x += 1) {
      const entrance = { x: x + info.entranceOffset.x, y: y + info.entranceOffset.y };
      if (!tileInBounds(observation, entrance.x, entrance.y)) continue;
      let allBuildable = true;
      for (let dy = 0; dy < info.height && allBuildable; dy += 1) {
        for (let dx = 0; dx < info.width; dx += 1) {
          if (!isBuildable(observation, x + dx, y + dy)) {
            allBuildable = false;
            break;
          }
        }
      }
      if (!allBuildable) continue;
      if (!isSiteFree(observation, x, y, info.width, info.height)) continue;
      if (!entranceConnectedToOwnRoad(observation, entrance)) continue;
      return { x, y };
    }
  }
  return null;
}

export function planEconomy(observation: AiObservation, data: GameData): readonly AiAction[] {
  const target = nextBuildTarget(observation, data);
  if (target === null) return [];
  const site = findBuildingSite(observation, data, target);
  if (site === null) return [];
  return [{ type: 'PLACE_BUILDING', payload: { buildingId: target, x: site.x, y: site.y } }];
}
