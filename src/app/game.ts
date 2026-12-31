/** Composition root game wiring: content definitions to core GameData, initial domain and system slots. */

import type { HandId } from '../contracts/world.ts';
import type { ContentPack, MapDef } from '../content/index.ts';
import { BUILDINGS, GOODS, MISSIONS, RECIPES, TERRAIN, UNITS } from '../content/index.ts';
import type { GameData, GridPoint, RoadCell, SlotRegistry } from '../core/index.ts';
import {
  computeRoadConnectivity,
  createBuildingSystem,
  createCombatSystem,
  createConstructionSystem,
  createMissionSystem,
  createGatherSystem,
  createHungerSystem,
  createMapState,
  dispatchBuilderTasks,
  createProductionSystem,
  createRecruitSystem,
  createRoadSystem,
  createSlotRegistry,
  createTrainingSystem,
  createTransportSystem,
  createUnit,
  createUnitSystem,
  createVictorySystem,
  instantCompleteConstruction,
  instantCompleteProduction,
  registerSystem,
  updateVisibility,
} from '../core/index.ts';
import type { BuildingState, DomainState, UnitState, WorldState } from '../core/index.ts';

/** Initial pre-set humanoid unit counts (P-4/M0 pending lock; placeholders for now). */
export const INITIAL_CARRIER_COUNT = 2;
export const INITIAL_BUILDER_COUNT = 1;
export const GAME_ROAD_TICKS = 3;
export const GAME_ROAD_COST = [{ goodId: 'base:stone' as const, quantity: 1 }];

export function createGameData(pack?: ContentPack): GameData {
  void pack;
  return {
    terrains: new Map(TERRAIN.map((terrain) => [terrain.id, terrain])),
    buildings: new Map(BUILDINGS.map((building) => [building.id, building])),
    recipes: RECIPES.map((recipe) => ({
      id: recipe.id,
      buildingId: recipe.buildingId,
      inputs: recipe.inputs,
      outputs: recipe.outputs,
      ticks: recipe.ticks,
    })),
    units: new Map(UNITS.map((unit) => [unit.id, unit])),
    goods: GOODS.map((good) => good.id),
    roadCost: GAME_ROAD_COST,
    roadTicks: GAME_ROAD_TICKS,
    missions: new Map(MISSIONS.map((mission) => [mission.missionId, mission])),
  };
}

function entranceRoadCandidates(
  entrance: GridPoint,
  mapWidth: number,
  mapHeight: number,
): GridPoint[] {
  const candidates: GridPoint[] = [
    { x: entrance.x, y: entrance.y + 1 },
    { x: entrance.x + 1, y: entrance.y },
    { x: entrance.x, y: entrance.y - 1 },
    { x: entrance.x - 1, y: entrance.y },
  ];
  return candidates.filter(
    (point) => point.x >= 0 && point.y >= 0 && point.x < mapWidth && point.y < mapHeight,
  );
}

export function createInitialDomain(
  map: MapDef,
  data: GameData,
  hands: readonly HandId[],
): DomainState {
  const mapState = createMapState(
    {
      width: map.width,
      height: map.height,
      tiles: map.tiles,
      resourceNodes: map.resourceNodes.map((node) => ({
        x: node.x,
        y: node.y,
        resourceId: node.goodId,
        goodId: node.goodId,
        remaining: 20,
        max: 20,
        regrowPerTick: 0,
      })),
    },
    hands,
  );
  const buildings: BuildingState[] = [];
  const roadEntries: { readonly point: GridPoint; readonly handId: HandId }[] = [];
  let nextEntityId = 1;
  for (const starting of map.startingBuildings) {
    const info = data.buildings.get(starting.buildingId);
    if (info === undefined) continue;
    const entrance = {
      x: starting.x + info.entranceOffset.x,
      y: starting.y + info.entranceOffset.y,
    };
    buildings.push({
      id: nextEntityId,
      buildingId: starting.buildingId,
      handId: starting.handId,
      x: starting.x,
      y: starting.y,
      width: info.width,
      height: info.height,
      entrance,
      status: 'complete',
      requiredTicks: info.buildTicks,
      progress: info.buildTicks,
      delivered: [],
      stallReason: null,
      productionProgress: 0,
      inputStock: [],
      outputStock: [],
      foodStock: 0,
      foodCapacity: info.foodCapacity ?? 0,
    });
    nextEntityId += 1;
    const candidates = entranceRoadCandidates(entrance, map.width, map.height);
    for (const point of candidates.slice(0, 2)) {
      roadEntries.push({ point, handId: starting.handId });
    }
  }
  const roadOwners = new Map<string, { readonly point: GridPoint; readonly handId: HandId }>();
  for (const starting of map.startingRoads ?? []) {
    const point = { x: starting.x, y: starting.y };
    roadOwners.set(`${point.x}:${point.y}`, { point, handId: starting.handId });
  }
  for (const entry of roadEntries) {
    const key = `${entry.point.x}:${entry.point.y}`;
    if (!roadOwners.has(key)) roadOwners.set(key, entry);
  }
  const uniqueRoadEntries = [...roadOwners.values()].sort((left, right) =>
    left.point.y !== right.point.y ? left.point.y - right.point.y : left.point.x - right.point.x,
  );
  const cells: RoadCell[] = uniqueRoadEntries.map(({ point, handId }) => ({
    x: point.x,
    y: point.y,
    handId,
    status: 'complete',
    progress: GAME_ROAD_TICKS,
    requiredTicks: GAME_ROAD_TICKS,
    materials: [],
  }));
  const connectivity = computeRoadConnectivity(mapState.width, mapState.height, cells);
  const roadPointsByHand = new Map<HandId, GridPoint[]>();
  for (const entry of uniqueRoadEntries) {
    const list = roadPointsByHand.get(entry.handId) ?? [];
    list.push(entry.point);
    roadPointsByHand.set(entry.handId, list);
  }
  const units: UnitState[] = [];
  for (const handId of hands) {
    const points = roadPointsByHand.get(handId) ?? [];
    if (points.length === 0) continue;
    let placed = 0;
    for (let index = 0; index < INITIAL_CARRIER_COUNT; index += 1) {
      const point = points[placed % points.length]!;
      units.push(createUnit(nextEntityId, 'base:carrier', handId, point.x, point.y));
      nextEntityId += 1;
      placed += 1;
    }
    for (let index = 0; index < INITIAL_BUILDER_COUNT; index += 1) {
      const point = points[placed % points.length]!;
      units.push(createUnit(nextEntityId, 'base:builder', handId, point.x, point.y));
      nextEntityId += 1;
      placed += 1;
    }
  }
  for (const starting of map.startingUnits ?? []) {
    const info = data.units.get(starting.unitId);
    if (info === undefined) continue;
    const baseUnit = createUnit(
      nextEntityId,
      starting.unitId,
      starting.handId,
      starting.x,
      starting.y,
    );
    units.push({
      ...baseUnit,
      ...(info.health !== undefined ? { health: info.health } : {}),
      ...(info.equipment?.[0] !== undefined ? { equipmentId: info.equipment[0] } : {}),
    });
    nextEntityId += 1;
  }
  const visionSources = [
    ...buildings.map((building) => ({
      handId: building.handId,
      x: building.entrance.x,
      y: building.entrance.y,
      radius: data.buildings.get(building.buildingId)?.visionRadius ?? 3,
    })),
    ...units.map((unit) => ({
      handId: unit.handId,
      x: unit.x,
      y: unit.y,
      radius: data.units.get(unit.unitId)?.visionRadius ?? 2,
    })),
  ];
  const visibleMap = updateVisibility(mapState, hands, visionSources);
  return {
    map: visibleMap,
    roads: { cells, ...connectivity, version: 1 },
    buildings,
    units,
    reservations: [],
    recruitQueue: [],
    trainingQueue: [],
    squads: [],
  };
}

export function initialNextEntityId(domain: DomainState): number {
  const ids = [
    ...domain.buildings.map((building) => building.id),
    ...domain.units.map((unit) => unit.id),
  ];
  return (ids.length === 0 ? 0 : Math.max(...ids)) + 1;
}

export function refreshVisibility(world: WorldState, data: GameData): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  const hands = world.hands.map((hand) => hand.id);
  const sources = [
    ...domain.buildings.map((building) => ({
      handId: building.handId,
      x: building.entrance.x,
      y: building.entrance.y,
      radius: data.buildings.get(building.buildingId)?.visionRadius ?? 3,
    })),
    ...domain.units
      .filter((unit) => unit.status !== 'dead')
      .map((unit) => ({
        handId: unit.handId,
        x: unit.x,
        y: unit.y,
        radius: data.units.get(unit.unitId)?.visionRadius ?? 2,
      })),
  ];
  const map = updateVisibility(domain.map, hands, sources);
  return { ...world, domain: { ...domain, map } };
}

export function createGameSlotRegistry(data: GameData): SlotRegistry {
  const roadSystem = createRoadSystem(data);
  const buildingSystem = createBuildingSystem(data);
  const constructionSystem = createConstructionSystem(data);
  const productionSystem = createProductionSystem(data);
  const gatherSystem = createGatherSystem(data);
  const transportSystem = createTransportSystem(data);
  const unitSystem = createUnitSystem(data);
  const recruitSystem = createRecruitSystem(data);
  const hungerSystem = createHungerSystem(data);
  const trainingSystem = createTrainingSystem(data);
  const combatSystem = createCombatSystem(data);
  let registry = createSlotRegistry();
  registry = registerSystem(registry, 'command_validation', (world) => {
    Object.assign(world, refreshVisibility(world, data));
  });
  registry = registerSystem(registry, 'roads_construction', (world, context) => {
    const afterRoads = roadSystem.handleCommands(world, context);
    Object.assign(world, afterRoads);
    const afterBuildings = buildingSystem.handleCommands(world, context);
    Object.assign(world, afterBuildings);
    for (const command of context.acceptedCommands) {
      if (command.type === 'CHEAT_COMPLETE_TICK') {
        Object.assign(
          world,
          instantCompleteConstruction(world, command.payload.targetHandId, data, context),
        );
      }
    }
    const afterConstruction = constructionSystem.handleTick(world, context);
    Object.assign(world, afterConstruction);
    const afterDispatch = dispatchBuilderTasks(world, data);
    Object.assign(world, afterDispatch);
  });
  registry = registerSystem(registry, 'production', (world, context) => {
    for (const command of context.acceptedCommands) {
      if (command.type === 'CHEAT_COMPLETE_TICK') {
        Object.assign(world, instantCompleteProduction(world, command.payload.targetHandId, data));
      }
    }
    const afterProduction = productionSystem.handleTick(world, context);
    Object.assign(world, afterProduction);
    const afterGather = gatherSystem.handleTick(world, context);
    Object.assign(world, afterGather);
  });
  registry = registerSystem(registry, 'logistics', (world, context) => {
    const afterRecruit = recruitSystem.handleTick(world, context);
    Object.assign(world, afterRecruit);
    const afterHunger = hungerSystem.handleTick(world, context);
    Object.assign(world, afterHunger);
    const afterTraining = trainingSystem.handleTick(world, context);
    Object.assign(world, afterTraining);
    const afterTransport = transportSystem.handleTick(world, context);
    Object.assign(world, afterTransport);
  });
  registry = registerSystem(registry, 'movement', (world, context) => {
    const afterUnits = unitSystem.handleTick(world, context);
    Object.assign(world, afterUnits);
  });
  registry = registerSystem(registry, 'combat', (world, context) => {
    const afterCombat = combatSystem.handleTick(world, context);
    Object.assign(world, afterCombat);
  });
  const missionSystem = createMissionSystem(data);
  registry = registerSystem(registry, 'victory', (world, context) => {
    const afterMission = missionSystem.handleTick(world, context);
    Object.assign(world, afterMission);
    const afterVictory = createVictorySystem(data).handleTick(world, context);
    Object.assign(world, afterVictory);
  });
  return registry;
}
