/** 建筑占地与重叠校验：越界、地形不可建造、与其他建筑或道路重叠均拒绝。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { BuildingState, GridPoint } from '../domain.ts';
import type { WorldState } from '../systems/slots.ts';

export function footprint(
  x: number,
  y: number,
  width: number,
  height: number,
): readonly GridPoint[] {
  const points: GridPoint[] = [];
  for (let dy = 0; dy < height; dy += 1) {
    for (let dx = 0; dx < width; dx += 1) {
      points.push({ x: x + dx, y: y + dy });
    }
  }
  return points;
}

export function overlaps(
  a: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
  b: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export type PlacementRejection =
  'out_of_bounds' | 'invalid_terrain' | 'occupancy_conflict' | 'unknown_building';

export function validatePlacement(
  world: WorldState,
  buildingId: ContentId,
  x: number,
  y: number,
  data: GameData,
): PlacementRejection | null {
  const info = data.buildings.get(buildingId);
  if (info === undefined) return 'unknown_building';
  const domain = world.domain;
  if (domain === undefined) return 'out_of_bounds';
  const { map, roads, buildings } = domain;
  for (const point of footprint(x, y, info.width, info.height)) {
    if (point.x < 0 || point.y < 0 || point.x >= map.width || point.y >= map.height) {
      return 'out_of_bounds';
    }
    const tile = map.tiles[point.y * map.width + point.x];
    const terrain = tile === undefined ? undefined : data.terrains.get(tile);
    if (terrain === undefined || !terrain.buildable) return 'invalid_terrain';
    if (
      roads.cells.some(
        (cell) => cell.x === point.x && cell.y === point.y && cell.status === 'complete',
      )
    ) {
      return 'occupancy_conflict';
    }
    if (
      buildings.some((building) =>
        overlaps({ x, y, width: info.width, height: info.height }, building),
      )
    ) {
      return 'occupancy_conflict';
    }
  }
  return null;
}

export function getBuildingAt(
  buildings: readonly BuildingState[],
  x: number,
  y: number,
): BuildingState | undefined {
  return buildings.find((building) => overlaps(building, { x, y, width: 1, height: 1 }));
}

export function canPlaceBuilding(
  world: WorldState,
  buildingId: ContentId,
  x: number,
  y: number,
  _handId: HandId,
  data: GameData,
): PlacementRejection | null {
  return validatePlacement(world, buildingId, x, y, data);
}
