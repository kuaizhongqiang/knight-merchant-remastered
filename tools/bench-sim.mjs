#!/usr/bin/env node
/** M4-05 物流性能与长稳基准：1,000 活动单位 / 150 建筑 / 2,000 格道路（ADR-0007 直接 import core 公开入口）。 */
import {
  computeRoadConnectivity,
  createFlowCache,
  createSimulation,
  createSlotRegistry,
  getCachedComponents,
  getCachedPath,
  getFlowField,
  registerSystem,
  SYSTEM_SLOTS,
} from '../src/core/index.ts';
import { LOCAL_PLAYER_HAND_ID } from '../src/contracts/index.ts';

const SMOKE = process.argv.includes('--smoke');
const SCENARIO = {
  seed: 20261229,
  width: 64,
  height: 64,
  units: SMOKE ? 50 : 1000,
  buildings: SMOKE ? 10 : 150,
  roads: SMOKE ? 100 : 2000,
  warmupTicks: SMOKE ? 33 : 10,
  measuredTicks: SMOKE ? 5 : 60,
  p95BudgetMs: 8,
};

function buildRoadPoints() {
  const points = [];
  const seen = new Set();
  // 连通路网：每 3 行一条东西主干道 + 每 4 列一条南北支路，截取到 2,000 格。
  for (let y = 0; y < SCENARIO.height && points.length < SCENARIO.roads; y += 1) {
    for (let x = 0; x < SCENARIO.width && points.length < SCENARIO.roads; x += 1) {
      if (y % 3 !== 1 && x % 4 !== 0) continue;
      const key = `${x}:${y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      points.push({ x, y });
    }
  }
  return points;
}

function buildDomain(roads) {
  const roadCells = roads.map(({ x, y }) => ({
    x,
    y,
    handId: LOCAL_PLAYER_HAND_ID,
    status: 'complete',
    progress: 1,
    requiredTicks: 1,
    materials: [],
  }));
  const buildings = Array.from({ length: SCENARIO.buildings }, (_, index) => ({
    id: index + 1,
    buildingId: 'bench:workshop',
    handId: LOCAL_PLAYER_HAND_ID,
    x: roads[index % roads.length].x,
    y: roads[index % roads.length].y,
    width: 2,
    height: 2,
    entrance: { x: roads[index % roads.length].x, y: roads[index % roads.length].y },
    status: 'complete',
    requiredTicks: 10,
    progress: 10,
    delivered: [],
    stallReason: null,
    productionProgress: index % 10,
    inputStock: [{ goodId: 'bench:input', quantity: 2 }],
    outputStock: [],
    foodStock: 0,
    foodCapacity: 0,
  }));
  const units = Array.from({ length: SCENARIO.units }, (_, index) => {
    const start = roads[index % roads.length];
    return {
      id: index + 1,
      unitId: 'bench:carrier',
      handId: LOCAL_PLAYER_HAND_ID,
      x: start.x,
      y: start.y,
      satiety: 24000,
      status: 'hauling',
      task: {
        kind: 'haul',
        phase: 'to_destination',
        goodId: 'bench:input',
        quantity: 1,
        origin: start,
        destination: start,
        targetId: 0,
        reservationId: null,
      },
      carriedGood: 'bench:input',
      carriedQuantity: 1,
      path: [],
      pathIndex: 0,
      waitTicks: 0,
      equipmentId: null,
    };
  });
  return {
    map: {
      width: SCENARIO.width,
      height: SCENARIO.height,
      tiles: Array.from({ length: SCENARIO.width * SCENARIO.height }, () => 'bench:grass'),
      resourceNodes: [],
      visibility: [],
    },
    roads: {
      cells: roadCells,
      ...computeRoadConnectivity(SCENARIO.width, SCENARIO.height, roadCells),
      version: 0,
    },
    buildings,
    units,
    reservations: [],
    recruitQueue: [],
    trainingQueue: [],
    squads: [],
  };
}

const flowCache = createFlowCache();
const roadPoints = buildRoadPoints();
const flowTarget = roadPoints[0];
const pathFrom = roadPoints[0];
const pathTo = roadPoints[roadPoints.length - 1];

function createScenario() {
  let registry = createSlotRegistry();
  registry = registerSystem(registry, 'logistics', (world, context) => {
    const domain = world.domain;
    if (domain === undefined) return;
    // 1) 连通缓存按道路代数复用
    const components = getCachedComponents(world, flowCache);
    // 2) 多源流场缓存（首 tick 建一次，后续命中）
    const field = getFlowField(world, flowCache, flowTarget);
    // 3) 路径缓存命中查询
    for (let index = 0; index < 20; index += 1) {
      getCachedPath(world, flowCache, pathFrom, pathTo);
    }
    // 4) 建筑生产推进（150 建筑原地结算）
    for (let index = 0; index < domain.buildings.length; index += 1) {
      const building = domain.buildings[index];
      building.productionProgress = (building.productionProgress + 1) % 10;
      if (building.productionProgress === 0) {
        building.outputStock = [{ goodId: 'bench:output', quantity: 1 }];
      }
    }
    // 5) 1,000 活动单位沿流场下降方向移动（批量原地更新）
    const width = SCENARIO.width;
    for (let index = 0; index < domain.units.length; index += 1) {
      const unit = domain.units[index];
      const currentIndex = unit.y * width + unit.x;
      const currentDistance = field[currentIndex] ?? -1;
      if (currentDistance <= 0) continue;
      const direction = (index + context.tick) % 4;
      const nextX = unit.x + (direction === 0 ? 1 : direction === 1 ? -1 : 0);
      const nextY = unit.y + (direction === 2 ? 1 : direction === 3 ? -1 : 0);
      if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= SCENARIO.height) continue;
      const nextIndex = nextY * width + nextX;
      const nextDistance = field[nextIndex] ?? -1;
      if (nextDistance < 0 || nextDistance >= currentDistance) continue;
      if (nextDistance !== currentDistance - 1) continue;
      unit.x = nextX;
      unit.y = nextY;
      unit.waitTicks = (unit.waitTicks + 1) % 4;
    }
    world.nextEntityId = 1 + (context.tick % 7);
    void components;
  });
  return createSimulation({
    seed: SCENARIO.seed,
    enabledSlots: [...SYSTEM_SLOTS],
    initialStock: [
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'bench:input', quantity: 500, locked: false },
    ],
    domain: buildDomain(roadPoints),
    slotRegistry: registry,
  });
}

function percentile(sortedValues, fraction) {
  const index = Math.min(sortedValues.length - 1, Math.ceil(sortedValues.length * fraction) - 1);
  return sortedValues[index] ?? 0;
}

let simulation = createScenario();
const initialHash = simulation.stateHash;
const initialHeap = process.memoryUsage().heapUsed;
for (let tick = 0; tick < SCENARIO.warmupTicks; tick += 1) {
  simulation = simulation.step();
}

const durationsMs = [];
const heapSamples = [];
for (let tick = 0; tick < SCENARIO.measuredTicks; tick += 1) {
  const start = process.hrtime.bigint();
  simulation = simulation.step();
  const end = process.hrtime.bigint();
  durationsMs.push(Number(end - start) / 1e6);
  if (tick % 10 === 0) {
    heapSamples.push(Number((process.memoryUsage().heapUsed / 1024).toFixed(1)));
  }
}
durationsMs.sort((left, right) => left - right);

const expectedTicks = SCENARIO.warmupTicks + SCENARIO.measuredTicks;
if (simulation.world.tick !== expectedTicks) {
  console.error(`物流基准未推进模拟：期望 tick ${expectedTicks}，实际 ${simulation.world.tick}`);
  process.exitCode = 1;
}
if (simulation.stateHash === initialHash) {
  console.error('物流基准状态哈希未变化，模拟未真实推进');
  process.exitCode = 1;
}

const p50 = percentile(durationsMs, 0.5);
const p95 = percentile(durationsMs, 0.95);
const p99 = percentile(durationsMs, 0.99);
const finalHeap = process.memoryUsage().heapUsed;
const report = {
  scenario: {
    ...SCENARIO,
    entitiesInState:
      SCENARIO.units + SCENARIO.buildings + SCENARIO.roads + SCENARIO.width * SCENARIO.height,
    activeUnits: SCENARIO.units,
    buildings: SCENARIO.buildings,
    roadCells: simulation.world.domain.roads.cells.length,
    flowCache: {
      pathsCached: flowCache.paths.size,
      flowFields: flowCache.flowFields.size,
      hits: flowCache.hits,
      misses: flowCache.misses,
    },
  },
  node: process.version,
  ticks: durationsMs.length,
  finalTick: simulation.world.tick,
  p50Ms: Number(p50.toFixed(3)),
  p95Ms: Number(p95.toFixed(3)),
  p99Ms: Number(p99.toFixed(3)),
  heapDeltaKb: Number(((finalHeap - initialHeap) / 1024).toFixed(1)),
  heapSamplesKb: heapSamples,
  finalHash: simulation.stateHash,
  budgetMs: SCENARIO.p95BudgetMs,
  withinBudget: p95 <= SCENARIO.p95BudgetMs,
};

console.log(JSON.stringify(report, null, 2));
if (!report.withinBudget) {
  console.error(`物流 tick p95 ${report.p95Ms} ms 超出预算 ${SCENARIO.p95BudgetMs} ms`);
  process.exitCode = 1;
}
