/** 建筑入口与道路邻接：建筑必须经入口接入仓库所在路网方可施工与运转。 */

import type { GameData } from '../data.ts';
import type { BuildingState, GridPoint } from '../domain.ts';
import { areRoadsConnected, getComponentAt } from '../roads/connectivity.ts';
import { ROAD_DIRECTIONS } from '../roads/road-graph.ts';
import type { WorldState } from '../systems/slots.ts';

export function entrancePoint(building: Pick<BuildingState, 'x' | 'y' | 'entrance'>): GridPoint {
  return building.entrance;
}

/** 入口 4 邻域内的完工道路格。 */
export function entranceRoadCells(
  world: WorldState,
  building: Pick<BuildingState, 'entrance'>,
): readonly GridPoint[] {
  const domain = world.domain;
  if (domain === undefined) return [];
  const result: GridPoint[] = [];
  for (const direction of ROAD_DIRECTIONS) {
    const x = building.entrance.x + direction.x;
    const y = building.entrance.y + direction.y;
    const cell = domain.roads.cells.find(
      (road) => road.x === x && road.y === y && road.status === 'complete',
    );
    if (cell !== undefined) result.push({ x, y });
  }
  return result.sort((left, right) => (left.y !== right.y ? left.y - right.y : left.x - right.x));
}

/** 入口是否接入任一已完工仓库所在的连通路网。 */
export function isEntranceConnected(
  world: WorldState,
  building: Pick<BuildingState, 'entrance'> & { readonly handId?: BuildingState['handId'] },
  data: GameData,
): boolean {
  const domain = world.domain;
  if (domain === undefined) return false;
  const width = domain.map.width;
  const myRoads = entranceRoadCells(world, building);
  if (myRoads.length === 0) return false;
  for (const warehouse of domain.buildings) {
    if (warehouse.status !== 'complete') continue;
    if (data.buildings.get(warehouse.buildingId)?.role !== 'warehouse') continue;
    if (building.handId !== undefined && warehouse.handId !== building.handId) continue;
    for (const warehouseRoad of entranceRoadCells(world, warehouse)) {
      if (areRoadsConnected(domain.roads, width, myRoads[0]!, warehouseRoad)) return true;
    }
  }
  return false;
}

export function entranceComponentId(
  world: WorldState,
  building: Pick<BuildingState, 'entrance'>,
): number {
  const domain = world.domain;
  if (domain === undefined) return -1;
  const roads = entranceRoadCells(world, building);
  return roads.length === 0
    ? -1
    : getComponentAt(domain.roads, domain.map.width, roads[0]!.x, roads[0]!.y);
}
