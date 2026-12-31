/** M5-05 联动验收夹具：经济—人口—军事完整闭环地图与固定命令序列。 */

import type { ContentId } from '../../../src/contracts/ids.ts';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID, type HandId } from '../../../src/contracts/world.ts';
import type { GameData } from '../../../src/core/data.ts';
import type {
  BuildingState,
  DomainState,
  MapState,
  RoadCell,
  UnitState,
} from '../../../src/core/domain.ts';
import type { SlotRegistry, WorldState } from '../../../src/core/systems/slots.ts';
import {
  assignBuilderTask,
  computeRoadConnectivity,
  createBuildingSystem,
  createCombatSystem,
  createConstructionSystem,
  createGatherSystem,
  createHungerSystem,
  createMapState,
  createProductionSystem,
  createRecruitSystem,
  createRoadSystem,
  createSlotRegistry,
  createTrainingSystem,
  createTransportSystem,
  createUnit,
  createUnitSystem,
  formSquad,
  materialsComplete,
  registerSystem,
  setSquadTarget,
  updateVisibility,
} from '../../../src/core/index.ts';
import { createTestGameData } from '../../helpers/game.ts';

export const MAP_WIDTH = 18;
export const MAP_HEIGHT = 6;
export const SCENARIO_TICKS = 480;

export interface MilitaryEconomySetup {
  readonly data: GameData;
  readonly domain: DomainState;
  readonly stock: WorldState['stock'];
  readonly playerSquadId: number;
  readonly aiSquadId: number;
  readonly farmX: number;
  readonly farmY: number;
  readonly schoolId: number;
}

/** 集成场景调度胶水：为未完工建筑派发空闲建筑工（生产系统本身不含自动派工）。 */
function assignIdleBuilders(world: WorldState, data: GameData): WorldState {
  let next = world;
  const buildings = (next.domain?.buildings ?? [])
    .filter((building) => building.status !== 'complete' && materialsComplete(building, data))
    .sort((left, right) => left.id - right.id);
  for (const building of buildings) {
    const hasBuilder = (next.domain?.units ?? []).some(
      (unit) => unit.task?.kind === 'build' && unit.task.targetId === building.id,
    );
    if (hasBuilder) continue;
    const builder = (next.domain?.units ?? [])
      .filter(
        (unit) =>
          unit.handId === building.handId &&
          unit.status === 'idle' &&
          unit.task === null &&
          data.units.get(unit.unitId)?.role === 'builder',
      )
      .sort((left, right) => left.id - right.id)[0];
    if (builder === undefined) continue;
    next = assignBuilderTask(next, builder.id, building.id);
  }
  return next;
}

export function createMilitaryEconomyRegistry(data: GameData): SlotRegistry {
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
  registry = registerSystem(registry, 'roads_construction', (world, context) => {
    Object.assign(world, roadSystem.handleCommands(world, context));
    Object.assign(world, buildingSystem.handleCommands(world, context));
    const ticked = constructionSystem.handleTick(world, context);
    Object.assign(world, assignIdleBuilders(ticked, data));
  });
  registry = registerSystem(registry, 'production', (world, context) => {
    Object.assign(world, productionSystem.handleTick(world, context));
    Object.assign(world, gatherSystem.handleTick(world, context));
  });
  registry = registerSystem(registry, 'logistics', (world, context) => {
    Object.assign(world, recruitSystem.handleTick(world, context));
    Object.assign(world, hungerSystem.handleTick(world, context));
    Object.assign(world, trainingSystem.handleTick(world, context));
    Object.assign(world, transportSystem.handleTick(world, context));
  });
  registry = registerSystem(registry, 'movement', (world, context) => {
    Object.assign(world, unitSystem.handleTick(world, context));
  });
  registry = registerSystem(registry, 'combat', (world, context) => {
    Object.assign(world, combatSystem.handleTick(world, context));
  });
  return registry;
}

function building(
  id: number,
  buildingId: ContentId,
  handId: HandId,
  x: number,
  y: number,
  patch: Partial<BuildingState> = {},
): BuildingState {
  return {
    id,
    buildingId,
    handId,
    x,
    y,
    width: 2,
    height: 2,
    entrance: { x, y: y + 2 },
    status: 'complete',
    requiredTicks: 0,
    progress: 0,
    delivered: [],
    stallReason: null,
    productionProgress: 0,
    inputStock: [],
    outputStock: [],
    foodStock: 0,
    foodCapacity: 0,
    ...patch,
  };
}

export function createMilitaryEconomySetup(): MilitaryEconomySetup {
  const data = createTestGameData();
  const hands: readonly HandId[] = [LOCAL_PLAYER_HAND_ID, AI_HAND_ID];
  const tiles: ContentId[] = Array.from({ length: MAP_WIDTH * MAP_HEIGHT }, () => 'base:grass');
  const map = createMapState(
    {
      width: MAP_WIDTH,
      height: MAP_HEIGHT,
      tiles,
      resourceNodes: [
        {
          x: 3,
          y: 4,
          resourceId: 'base:tree',
          goodId: 'base:wood',
          remaining: 20,
          max: 20,
          regrowPerTick: 0,
        },
        {
          x: 4,
          y: 4,
          resourceId: 'base:wheat_field',
          goodId: 'base:wheat',
          remaining: 20,
          max: 20,
          regrowPerTick: 0,
        },
        {
          x: 5,
          y: 4,
          resourceId: 'base:stone_deposit',
          goodId: 'base:stone',
          remaining: 20,
          max: 20,
          regrowPerTick: 0,
        },
        {
          x: 6,
          y: 4,
          resourceId: 'base:gold_deposit',
          goodId: 'base:gold_ore',
          remaining: 20,
          max: 20,
          regrowPerTick: 0,
        },
      ],
    },
    hands,
  );
  const roadCells: RoadCell[] = [];
  for (const y of [2, 3]) {
    for (let x = 1; x <= 17; x += 1) {
      roadCells.push({
        x,
        y,
        handId: LOCAL_PLAYER_HAND_ID,
        status: 'complete',
        progress: 3,
        requiredTicks: 3,
        materials: [],
      });
    }
  }
  const connectivity = computeRoadConnectivity(MAP_WIDTH, MAP_HEIGHT, roadCells);
  const buildings: BuildingState[] = [
    building(1, 'base:warehouse', LOCAL_PLAYER_HAND_ID, 1, 0),
    building(2, 'base:school', LOCAL_PLAYER_HAND_ID, 3, 0),
    building(3, 'base:canteen', LOCAL_PLAYER_HAND_ID, 5, 0, { foodStock: 20, foodCapacity: 100 }),
    building(4, 'base:smelter', LOCAL_PLAYER_HAND_ID, 7, 0),
    building(5, 'base:mint', LOCAL_PLAYER_HAND_ID, 9, 0),
    building(6, 'base:sawmill', LOCAL_PLAYER_HAND_ID, 11, 0),
    building(7, 'base:barracks', LOCAL_PLAYER_HAND_ID, 13, 0),
  ];
  const units: readonly UnitState[] = [
    { ...createUnit(101, 'base:woodcutter', LOCAL_PLAYER_HAND_ID, 3, 2), satiety: 6008 },
    { ...createUnit(102, 'base:farmer', LOCAL_PLAYER_HAND_ID, 4, 2), satiety: 6008 },
    { ...createUnit(103, 'base:miner', LOCAL_PLAYER_HAND_ID, 5, 2), satiety: 6008 },
    { ...createUnit(104, 'base:miner', LOCAL_PLAYER_HAND_ID, 6, 2), satiety: 6008 },
    { ...createUnit(105, 'base:carrier', LOCAL_PLAYER_HAND_ID, 2, 2), satiety: 6008 },
    { ...createUnit(106, 'base:carrier', LOCAL_PLAYER_HAND_ID, 8, 2), satiety: 6008 },
    { ...createUnit(107, 'base:builder', LOCAL_PLAYER_HAND_ID, 1, 2), satiety: 24000 },
    { ...createUnit(109, 'base:carrier', LOCAL_PLAYER_HAND_ID, 9, 2), satiety: 6008 },
    { ...createUnit(110, 'base:carrier', LOCAL_PLAYER_HAND_ID, 12, 2), satiety: 6008 },
    {
      ...createUnit(108, 'base:soldier', LOCAL_PLAYER_HAND_ID, 14, 2),
      satiety: 6005,
      health: 20,
      equipmentId: 'base:weapon',
    },
    {
      ...createUnit(201, 'base:soldier', AI_HAND_ID, 16, 2),
      satiety: 24000,
      health: 20,
      equipmentId: 'base:weapon',
    },
    {
      ...createUnit(202, 'base:soldier', AI_HAND_ID, 17, 2),
      satiety: 24000,
      health: 20,
      equipmentId: 'base:weapon',
    },
  ];
  let stock: WorldState['stock'] = [
    { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:stone', quantity: 20, locked: false },
    { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 10, locked: false },
    { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:plank', quantity: 20, locked: false },
    { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:bread', quantity: 20, locked: false },
    { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:gold', quantity: 5, locked: false },
    { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:weapon', quantity: 1, locked: false },
    { handId: AI_HAND_ID, goodId: 'base:bread', quantity: 10, locked: false },
  ];
  const visibleMap = updateVisibility(
    map,
    hands,
    buildings.map((item) => ({
      handId: item.handId,
      x: item.entrance.x,
      y: item.entrance.y,
      radius: 4,
    })),
  );
  let world: WorldState = {
    schemaVersion: 1,
    contentVersion: 'base-0.1.0',
    mapId: 'military-economy',
    seed: 20261229,
    tick: 0,
    hands: hands.map((id) => ({
      id,
      role: id === AI_HAND_ID ? 'ai' : 'player',
      isLocalPlayer: id === LOCAL_PLAYER_HAND_ID,
      label: id,
    })),
    cheatModeEnabled: false,
    rngState: { seed: 20261229, value: 0, draws: 0 },
    enabledSlots: ['command_validation'],
    stock,
    nextEntityId: 300,
    domain: {
      map: visibleMap as MapState,
      roads: { cells: roadCells, ...connectivity, version: 1 },
      buildings,
      units,
      reservations: [],
      recruitQueue: [],
      trainingQueue: [],
      squads: [],
    },
  };
  const playerSquad = formSquad(world, LOCAL_PLAYER_HAND_ID, [108], 'wedge', data);
  world = playerSquad.world;
  const aiSquad = formSquad(world, AI_HAND_ID, [201, 202], 'line', data);
  world = aiSquad.world;
  const ordered = setSquadTarget(
    world,
    LOCAL_PLAYER_HAND_ID,
    playerSquad.squad!.id,
    aiSquad.squad!.id,
  );
  world = ordered.world;
  stock = world.stock;
  const school = buildings.find((item) => item.buildingId === 'base:school')!;
  return {
    data,
    domain: world.domain!,
    stock,
    playerSquadId: playerSquad.squad!.id,
    aiSquadId: aiSquad.squad!.id,
    farmX: 15,
    farmY: 0,
    schoolId: school.id,
  };
}
