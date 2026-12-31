/** M3–M5 核心测试夹具：领域状态、内容定义与系统注册的最小装配。 */

import type { ContentId } from '../../src/contracts/ids.ts';
import type { StockView } from '../../src/contracts/snapshot.ts';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID, type HandId } from '../../src/contracts/world.ts';
import type {
  BuildingInfo,
  GameData,
  RecipeInfo,
  TerrainInfo,
  UnitInfo,
} from '../../src/core/data.ts';
import type { BuildingState, DomainState, MapState, StockItem } from '../../src/core/domain.ts';
import { createMapState, type MapDataSource } from '../../src/core/map/tile-map.ts';
import { computeRoadConnectivity } from '../../src/core/roads/connectivity.ts';
import { withCompleteRoads } from '../../src/core/roads/road-system.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { createSimulation, type Simulation } from '../../src/core/simulation.ts';
import type { StockEntry, SystemSlot } from '../../src/core/systems/slots.ts';

export const TEST_TERRAINS: readonly TerrainInfo[] = [
  { id: 'base:grass', walkable: true, buildable: true },
  { id: 'base:rock', walkable: true, buildable: true },
  { id: 'base:water', walkable: false, buildable: false },
  { id: 'base:forest', walkable: true, buildable: false },
];

export const TEST_BUILDINGS: readonly BuildingInfo[] = [
  {
    id: 'base:warehouse',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [],
    buildTicks: 10,
    unlockAfter: [],
    role: 'warehouse',
    visionRadius: 4,
  },
  {
    id: 'base:school',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 6 },
      { goodId: 'base:stone', quantity: 5 },
    ],
    buildTicks: 20,
    unlockAfter: ['base:warehouse'],
    role: 'school',
    visionRadius: 3,
  },
  {
    id: 'base:canteen',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 6 },
      { goodId: 'base:stone', quantity: 5 },
    ],
    buildTicks: 20,
    unlockAfter: ['base:warehouse'],
    role: 'canteen',
    visionRadius: 3,
    foodCapacity: 100,
  },
  {
    id: 'base:barracks',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 6 },
      { goodId: 'base:stone', quantity: 6 },
    ],
    buildTicks: 20,
    unlockAfter: ['base:school'],
    role: 'barracks',
    visionRadius: 3,
  },
  {
    id: 'base:sawmill',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'sawmill',
    visionRadius: 3,
  },
  {
    id: 'base:mill',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'mill',
    visionRadius: 3,
  },
  {
    id: 'base:bakery',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:mill'],
    role: 'bakery',
    visionRadius: 3,
  },
  {
    id: 'base:mint',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'mint',
    visionRadius: 3,
  },
  {
    id: 'base:woodcutter_hut',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 3 },
      { goodId: 'base:stone', quantity: 2 },
    ],
    buildTicks: 10,
    unlockAfter: ['base:warehouse'],
    role: 'woodcutter',
    visionRadius: 3,
  },
  {
    id: 'base:farm',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'farm',
    visionRadius: 3,
  },
  {
    id: 'base:quarry',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 3 },
      { goodId: 'base:stone', quantity: 2 },
    ],
    buildTicks: 10,
    unlockAfter: ['base:warehouse'],
    role: 'quarry',
    visionRadius: 3,
  },
  {
    id: 'base:gold_mine',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 3 },
      { goodId: 'base:stone', quantity: 2 },
    ],
    buildTicks: 10,
    unlockAfter: ['base:warehouse'],
    role: 'gold_mine',
    visionRadius: 3,
  },
  {
    id: 'base:smelter',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'smelter',
    visionRadius: 3,
  },
];

export const TEST_RECIPES: readonly RecipeInfo[] = [
  {
    id: 'base:plank_recipe',
    buildingId: 'base:sawmill',
    inputs: [{ goodId: 'base:wood', quantity: 1 }],
    outputs: [{ goodId: 'base:plank', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:flour_recipe',
    buildingId: 'base:mill',
    inputs: [{ goodId: 'base:wheat', quantity: 1 }],
    outputs: [{ goodId: 'base:flour', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:bread_recipe',
    buildingId: 'base:bakery',
    inputs: [{ goodId: 'base:flour', quantity: 1 }],
    outputs: [{ goodId: 'base:bread', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:gold_recipe',
    buildingId: 'base:mint',
    inputs: [{ goodId: 'base:gold_ore', quantity: 1 }],
    outputs: [{ goodId: 'base:gold', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:iron_recipe',
    buildingId: 'base:smelter',
    inputs: [{ goodId: 'base:iron_ore', quantity: 1 }],
    outputs: [{ goodId: 'base:iron', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:weapon_recipe',
    buildingId: 'base:smelter',
    inputs: [{ goodId: 'base:iron', quantity: 1 }],
    outputs: [{ goodId: 'base:weapon', quantity: 1 }],
    ticks: 10,
  },
];

export const TEST_UNITS: readonly UnitInfo[] = [
  { id: 'base:carrier', role: 'carrier', recruitCost: 1, ticksPerTile: 2, visionRadius: 2 },
  { id: 'base:builder', role: 'builder', recruitCost: 1, ticksPerTile: 2, visionRadius: 2 },
  { id: 'base:woodcutter', role: 'woodcutter', recruitCost: 1, ticksPerTile: 2, visionRadius: 2 },
  { id: 'base:farmer', role: 'farmer', recruitCost: 1, ticksPerTile: 2, visionRadius: 2 },
  { id: 'base:miner', role: 'miner', recruitCost: 1, ticksPerTile: 2, visionRadius: 2 },
  { id: 'base:recruit', role: 'recruit', recruitCost: 1, ticksPerTile: 2, visionRadius: 2 },
  {
    id: 'base:soldier',
    role: 'soldier',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 3,
    attack: 4,
    defense: 2,
    health: 20,
    equipment: ['base:weapon'],
  },
  {
    id: 'base:archer',
    role: 'archer',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 4,
    attack: 5,
    defense: 1,
    health: 16,
    equipment: ['base:weapon'],
  },
  {
    id: 'base:knight',
    role: 'knight',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 3,
    attack: 7,
    defense: 4,
    health: 24,
    equipment: ['base:weapon'],
  },
];

export const TEST_GOODS: readonly ContentId[] = [
  'base:wood',
  'base:stone',
  'base:plank',
  'base:wheat',
  'base:flour',
  'base:bread',
  'base:gold_ore',
  'base:gold',
  'base:iron_ore',
  'base:iron',
  'base:weapon',
];

export function createTestGameData(): GameData {
  return {
    terrains: new Map(TEST_TERRAINS.map((info) => [info.id, info])),
    buildings: new Map(TEST_BUILDINGS.map((info) => [info.id, info])),
    recipes: TEST_RECIPES,
    units: new Map(TEST_UNITS.map((info) => [info.id, info])),
    goods: TEST_GOODS,
    roadCost: [{ goodId: 'base:stone', quantity: 1 }],
    roadTicks: 3,
  };
}

export const testMapSource: MapDataSource = {
  width: 10,
  height: 10,
  tiles: Array.from({ length: 100 }, () => 'base:grass' as ContentId),
  resourceNodes: [
    {
      x: 7,
      y: 1,
      resourceId: 'base:tree',
      goodId: 'base:wood',
      remaining: 20,
      max: 20,
      regrowPerTick: 1,
    },
    {
      x: 7,
      y: 2,
      resourceId: 'base:wheat_field',
      goodId: 'base:wheat',
      remaining: 20,
      max: 20,
      regrowPerTick: 1,
    },
    {
      x: 8,
      y: 1,
      resourceId: 'base:stone_deposit',
      goodId: 'base:stone',
      remaining: 20,
      max: 20,
      regrowPerTick: 0,
    },
    {
      x: 8,
      y: 2,
      resourceId: 'base:gold_deposit',
      goodId: 'base:gold_ore',
      remaining: 20,
      max: 20,
      regrowPerTick: 0,
    },
  ],
};

export function createTestDomain(
  source: MapDataSource = testMapSource,
  hands: readonly HandId[] = [LOCAL_PLAYER_HAND_ID, AI_HAND_ID],
): DomainState {
  return {
    map: createMapState(source, hands),
    roads: {
      cells: [],
      ...computeRoadConnectivity(source.width, source.height, []),
      version: 0,
    },
    buildings: [],
    units: [],
    reservations: [],
    recruitQueue: [],
    trainingQueue: [],
    squads: [],
  };
}

export function createTestSimulation(
  options: {
    readonly domain?: DomainState;
    readonly initialStock?: readonly StockEntry[];
    readonly enabledSlots?: readonly SystemSlot[];
    readonly seed?: number;
  } = {},
): Simulation {
  return createSimulation({
    seed: options.seed ?? 20261229,
    mapId: 'versus-01',
    contentVersion: 'base-0.1.0',
    enabledSlots: options.enabledSlots ?? ['command_validation'],
    knownGoods: TEST_GOODS,
    initialStock: options.initialStock ?? [
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:stone', quantity: 100, locked: false },
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 100, locked: false },
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:plank', quantity: 100, locked: false },
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:gold', quantity: 20, locked: false },
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:bread', quantity: 20, locked: false },
    ],
    ...(options.domain !== undefined ? { domain: options.domain } : {}),
  });
}

/** 建立一座已完工仓库及其入口连通道路，供建筑/施工/物流测试复用。 */
export function createSettlementWorld(
  options: {
    readonly domain?: DomainState;
    readonly warehouseX?: number;
    readonly warehouseY?: number;
    readonly handId?: HandId;
    readonly data?: GameData;
  } = {},
): Simulation['world'] {
  const data = options.data ?? createTestGameData();
  const handId = options.handId ?? LOCAL_PLAYER_HAND_ID;
  const x = options.warehouseX ?? 1;
  const y = options.warehouseY ?? 1;
  const domain = options.domain ?? createTestDomain();
  const warehouse: BuildingState = {
    id: 1,
    buildingId: 'base:warehouse',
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
  };
  let world = createTestSimulation({ domain }).world;
  world = {
    ...world,
    nextEntityId: 2,
    domain: { ...domain, buildings: [warehouse] },
  };
  const roadPoints = [
    { x, y: y + 3 },
    { x: x + 1, y: y + 3 },
    { x: x + 2, y: y + 3 },
    { x: x + 3, y: y + 3 },
    { x: x + 4, y: y + 3 },
    { x, y: y + 4 },
  ];
  return withCompleteRoads(world, roadPoints, handId, data);
}

export function createSettlementWithUnits(
  options: {
    readonly data?: GameData;
    readonly carrierId?: number;
    readonly builderId?: number;
  } = {},
): Simulation['world'] {
  const data = options.data ?? createTestGameData();
  const world = createSettlementWorld({ data });
  const carrier = createUnit(options.carrierId ?? 2, 'base:carrier', LOCAL_PLAYER_HAND_ID, 2, 4);
  const builder = createUnit(options.builderId ?? 3, 'base:builder', LOCAL_PLAYER_HAND_ID, 1, 5);
  return {
    ...world,
    nextEntityId: 4,
    domain: { ...world.domain!, units: [carrier, builder] },
  };
}

/** 直接放置一座已完工建筑（含入口连接检查），用于生产/军事测试。 */
export function addCompleteBuilding(
  world: Simulation['world'],
  buildingId: ContentId,
  x: number,
  y: number,
  data: GameData,
  patch: Partial<BuildingState> = {},
): Simulation['world'] {
  const info = data.buildings.get(buildingId);
  if (info === undefined || world.domain === undefined) return world;
  const id = world.nextEntityId;
  const building: BuildingState = {
    id,
    buildingId,
    handId: LOCAL_PLAYER_HAND_ID,
    x,
    y,
    width: info.width,
    height: info.height,
    entrance: { x: x + info.entranceOffset.x, y: y + info.entranceOffset.y },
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
    ...patch,
  };
  return {
    ...world,
    nextEntityId: id + 1,
    domain: { ...world.domain, buildings: [...world.domain.buildings, building] },
  };
}

export function createGatherWorld(
  units: readonly {
    readonly id: number;
    readonly unitId: ContentId;
    readonly x?: number;
    readonly y?: number;
  }[] = [{ id: 2, unitId: 'base:woodcutter' }],
): Simulation['world'] {
  const data = createTestGameData();
  const mapSource: MapDataSource = {
    width: 10,
    height: 6,
    tiles: Array.from({ length: 60 }, () => 'base:grass' as ContentId),
    resourceNodes: [
      {
        x: 3,
        y: 1,
        resourceId: 'base:tree',
        goodId: 'base:wood',
        remaining: 5,
        max: 5,
        regrowPerTick: 0,
      },
      {
        x: 4,
        y: 1,
        resourceId: 'base:wheat_field',
        goodId: 'base:wheat',
        remaining: 5,
        max: 5,
        regrowPerTick: 1,
      },
      {
        x: 5,
        y: 1,
        resourceId: 'base:stone_deposit',
        goodId: 'base:stone',
        remaining: 5,
        max: 5,
        regrowPerTick: 0,
      },
      {
        x: 6,
        y: 1,
        resourceId: 'base:gold_deposit',
        goodId: 'base:gold_ore',
        remaining: 5,
        max: 5,
        regrowPerTick: 0,
      },
    ],
  };
  const domain = createTestDomain(mapSource);
  let world = createTestSimulation({ domain }).world;
  const warehouse: BuildingState = {
    id: 1,
    buildingId: 'base:warehouse',
    handId: LOCAL_PLAYER_HAND_ID,
    x: 1,
    y: 0,
    width: 2,
    height: 2,
    entrance: { x: 1, y: 2 },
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
  };
  world = {
    ...world,
    nextEntityId: 2,
    domain: { ...domain, buildings: [warehouse] },
  };
  const roads = [
    { x: 1, y: 2 },
    { x: 2, y: 2 },
    { x: 3, y: 2 },
    { x: 4, y: 2 },
    { x: 5, y: 2 },
    { x: 6, y: 2 },
  ];
  world = withCompleteRoads(world, roads, LOCAL_PLAYER_HAND_ID, data);
  const created = units.map((spec, index) =>
    createUnit(spec.id, spec.unitId, LOCAL_PLAYER_HAND_ID, spec.x ?? 2 + (index % 5), spec.y ?? 2),
  );
  return {
    ...world,
    nextEntityId: 2 + created.length,
    domain: { ...world.domain!, units: created },
  };
}

export function stockOf(simulation: Simulation, handId = LOCAL_PLAYER_HAND_ID): StockView[] {
  return simulation.world.stock
    .filter((entry) => entry.handId === handId && entry.quantity > 0)
    .map((entry) => ({ handId: entry.handId, goodId: entry.goodId, quantity: entry.quantity }));
}

export function quantityOf(
  simulation: Simulation,
  goodId: ContentId,
  handId = LOCAL_PLAYER_HAND_ID,
): number {
  return quantityOfWorld(simulation.world, goodId, handId);
}

export function quantityOfWorld(
  world: Pick<Simulation['world'], 'stock'>,
  goodId: ContentId,
  handId = LOCAL_PLAYER_HAND_ID,
): number {
  return (
    world.stock.find((entry) => entry.handId === handId && entry.goodId === goodId)?.quantity ?? 0
  );
}

export function sumStockItems(items: readonly StockItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function mapOf(domain: DomainState): MapState {
  return domain.map;
}
