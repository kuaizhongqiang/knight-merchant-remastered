/** AI 可见性受限观察（Q-06=B）：只暴露己方状态与当前可见的敌方/已探索资源点。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { Reservation } from '../../contracts/reservations.ts';
import type {
  BuildingState,
  GridPoint,
  RecruitQueueEntry,
  RoadCell,
  SquadState,
  TrainingQueueEntry,
  UnitState,
} from '../domain.ts';
import { isExploredBy, isVisibleTo } from '../map/visibility.ts';
import type { WorldState } from '../systems/slots.ts';

export interface ObservedStock {
  readonly goodId: ContentId;
  readonly quantity: number;
  readonly locked: boolean;
  readonly lockedQuantity?: number;
}

export interface ObservedEnemyBuilding {
  readonly id: number;
  readonly buildingId: ContentId;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly entrance: GridPoint;
  readonly status: BuildingState['status'];
}

export interface ObservedEnemyUnit {
  readonly id: number;
  readonly unitId: ContentId;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
  readonly status: UnitState['status'];
}

export interface ObservedEnemySquad {
  readonly id: number;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
  readonly formation: SquadState['formation'];
  readonly morale: number;
  readonly visibleUnitCount: number;
}

export interface ObservedResourceNode {
  readonly x: number;
  readonly y: number;
  readonly goodId: ContentId;
  readonly remaining: number;
}

export interface AiObservation {
  readonly tick: number;
  readonly handId: HandId;
  readonly mapWidth: number;
  readonly mapHeight: number;
  /** 静态地形可建造性（不包含任何敌方动态信息）。 */
  readonly buildable: readonly boolean[];
  readonly ownStock: readonly ObservedStock[];
  readonly ownBuildings: readonly BuildingState[];
  readonly ownUnits: readonly UnitState[];
  readonly ownRoads: readonly RoadCell[];
  readonly ownSquads: readonly SquadState[];
  readonly ownRecruitQueue: readonly RecruitQueueEntry[];
  readonly ownTrainingQueue: readonly TrainingQueueEntry[];
  readonly ownReservations: readonly Reservation[];
  readonly knownResourceNodes: readonly ObservedResourceNode[];
  readonly visibleEnemyBuildings: readonly ObservedEnemyBuilding[];
  readonly visibleEnemyUnits: readonly ObservedEnemyUnit[];
  readonly visibleEnemySquads: readonly ObservedEnemySquad[];
  readonly visibleEnemyRoads: readonly RoadCell[];
}

export function createAiObservation(
  world: WorldState,
  handId: HandId,
  data: GameData,
): AiObservation {
  const domain = world.domain;
  const map = domain?.map;
  const width = map?.width ?? 0;
  const height = map?.height ?? 0;
  const buildable: boolean[] = [];
  for (let index = 0; index < width * height; index += 1) {
    const tile = map?.tiles[index];
    const terrain = tile === undefined ? undefined : data.terrains.get(tile);
    buildable.push(terrain?.buildable === true);
  }
  if (domain === undefined || map === undefined) {
    return {
      tick: world.tick,
      handId,
      mapWidth: width,
      mapHeight: height,
      buildable,
      ownStock: [],
      ownBuildings: [],
      ownUnits: [],
      ownRoads: [],
      ownSquads: [],
      ownRecruitQueue: [],
      ownTrainingQueue: [],
      ownReservations: [],
      knownResourceNodes: [],
      visibleEnemyBuildings: [],
      visibleEnemyUnits: [],
      visibleEnemySquads: [],
      visibleEnemyRoads: [],
    };
  }
  const ownBuildings = domain.buildings
    .filter((building) => building.handId === handId)
    .map((building) => ({
      ...building,
      entrance: { ...building.entrance },
      delivered: [...building.delivered],
      inputStock: [...building.inputStock],
      outputStock: [...building.outputStock],
    }));
  const ownUnits = domain.units
    .filter((unit) => unit.handId === handId)
    .map((unit) => ({ ...unit, path: [...unit.path] }));
  const ownSquads = domain.squads
    .filter((squad) => squad.handId === handId)
    .map((squad) => ({ ...squad, unitIds: [...squad.unitIds] }));

  const visibleEnemyUnits: ObservedEnemyUnit[] = domain.units
    .filter((unit) => unit.handId !== handId && isVisibleTo(map, handId, unit.x, unit.y))
    .map((unit) => ({
      id: unit.id,
      unitId: unit.unitId,
      handId: unit.handId,
      x: unit.x,
      y: unit.y,
      status: unit.status,
    }));
  const visibleEnemyUnitIds = new Set(visibleEnemyUnits.map((unit) => unit.id));
  const visibleEnemySquads: ObservedEnemySquad[] = domain.squads
    .filter((squad) => squad.handId !== handId)
    .map((squad) => {
      const visibleUnitCount = squad.unitIds.filter((unitId) =>
        visibleEnemyUnitIds.has(unitId),
      ).length;
      return {
        id: squad.id,
        handId: squad.handId,
        x: squad.x,
        y: squad.y,
        formation: squad.formation,
        morale: squad.morale,
        visibleUnitCount,
      };
    })
    .filter((squad) => squad.visibleUnitCount > 0);
  const visibleEnemyBuildings: ObservedEnemyBuilding[] = domain.buildings
    .filter(
      (building) =>
        building.handId !== handId &&
        (isVisibleTo(map, handId, building.entrance.x, building.entrance.y) ||
          isVisibleTo(map, handId, building.x, building.y)),
    )
    .map((building) => ({
      id: building.id,
      buildingId: building.buildingId,
      handId: building.handId,
      x: building.x,
      y: building.y,
      width: building.width,
      height: building.height,
      entrance: { ...building.entrance },
      status: building.status,
    }));

  return {
    tick: world.tick,
    handId,
    mapWidth: width,
    mapHeight: height,
    buildable,
    ownStock: world.stock
      .filter((entry) => entry.handId === handId)
      .map((entry) => ({
        goodId: entry.goodId,
        quantity: entry.quantity,
        locked: entry.locked,
        ...(entry.lockedQuantity !== undefined ? { lockedQuantity: entry.lockedQuantity } : {}),
      })),
    ownBuildings,
    ownUnits,
    ownRoads: domain.roads.cells.filter((cell) => cell.handId === handId),
    ownSquads,
    ownRecruitQueue: domain.recruitQueue.filter((entry) => entry.handId === handId),
    ownTrainingQueue: domain.trainingQueue.filter((entry) => entry.handId === handId),
    ownReservations: domain.reservations.filter((reservation) => reservation.handId === handId),
    knownResourceNodes: map.resourceNodes
      .filter((node) => isExploredBy(map, handId, node.x, node.y))
      .map((node) => ({
        x: node.x,
        y: node.y,
        goodId: node.goodId,
        remaining: node.remaining,
      })),
    visibleEnemyBuildings,
    visibleEnemyUnits,
    visibleEnemySquads,
    visibleEnemyRoads: domain.roads.cells
      .filter((cell) => cell.handId !== handId && isVisibleTo(map, handId, cell.x, cell.y))
      .map((cell) => ({ ...cell, materials: [...cell.materials] })),
  };
}

export function observedStockQuantity(observation: AiObservation, goodId: ContentId): number {
  const entry = observation.ownStock.find((item) => item.goodId === goodId);
  if (entry === undefined) return 0;
  const floor = entry.locked ? Math.max(0, entry.lockedQuantity ?? 0) : 0;
  return Math.max(0, entry.quantity - floor);
}

export function observedUnitCount(
  observation: AiObservation,
  predicate: (unit: UnitState) => boolean,
): number {
  return observation.ownUnits.filter((unit) => unit.status !== 'dead' && predicate(unit)).length;
}
