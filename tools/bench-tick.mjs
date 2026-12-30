#!/usr/bin/env node
/** B1 单 tick 性能基准（ADR-0007：直接 import core 公开入口）。 */
import {
  createSimulation,
  createSlotRegistry,
  registerSystem,
  SYSTEM_SLOTS,
} from '../src/core/index.ts';
import { LOCAL_PLAYER_HAND_ID } from '../src/contracts/index.ts';

const SCENARIO = {
  seed: 20261229,
  buildings: 150,
  units: 1000,
  roads: 2000,
  warmupTicks: 20,
  measuredTicks: 200,
  p95BudgetMs: 8,
};

function generateScenario() {
  const stock = [];
  for (let building = 0; building < SCENARIO.buildings; building += 1) {
    for (let good = 0; good < 4; good += 1) {
      stock.push({
        handId: LOCAL_PLAYER_HAND_ID,
        goodId: `base:ware_${good}`,
        quantity: building + good,
        locked: false,
      });
    }
  }
  let registry = createSlotRegistry();
  // 简化实体结构进入权威状态并参与每 tick 哈希与确定性更新。
  registry = registerSystem(registry, 'production', (world, context) => {
    let accumulator = 0;
    for (let index = 0; index < world.units.length; index += 1) {
      const unit = world.units[index];
      unit.tileX = (unit.tileX + 1 + Math.floor(context.drawRandom() % 3)) % 64;
      accumulator = (accumulator + tileChecksum(unit.tileX, unit.tileY)) % 10007;
    }
    for (let index = 0; index < world.roads.length; index += 1) {
      const road = world.roads[index];
      accumulator = (accumulator + road.x * 31 + road.y + index) % 10007;
    }
    for (let index = 0; index < world.buildings.length; index += 1) {
      const building = world.buildings[index];
      building.stockTick = context.tick;
    }
    world.nextEntityId = accumulator + 1;
  });
  const simulation = createSimulation({
    seed: SCENARIO.seed,
    enabledSlots: [...SYSTEM_SLOTS],
    initialStock: stock,
    slotRegistry: registry,
  });
  simulation.world.buildings = Array.from({ length: SCENARIO.buildings }, (_, index) => ({
    id: `building_${index}`,
    tileX: index % 64,
    tileY: Math.floor(index / 64),
    stockTick: 0,
  }));
  simulation.world.units = Array.from({ length: SCENARIO.units }, (_, index) => ({
    id: `unit_${index}`,
    tileX: index % 64,
    tileY: Math.floor(index / 64) % 64,
  }));
  simulation.world.roads = Array.from({ length: SCENARIO.roads }, (_, index) => ({
    id: `road_${index}`,
    x: index % 64,
    y: Math.floor(index / 64) % 64,
  }));
  return simulation;
}

function tileChecksum(x, y) {
  return x * 131 + y * 17;
}

function percentile(sortedValues, fraction) {
  const index = Math.min(sortedValues.length - 1, Math.ceil(sortedValues.length * fraction) - 1);
  return sortedValues[index] ?? 0;
}

let simulation = generateScenario();
const initialHash = simulation.stateHash;
const initialHeap = process.memoryUsage().heapUsed;
for (let tick = 0; tick < SCENARIO.warmupTicks; tick += 1) {
  simulation = simulation.step();
}

const durationsMs = [];
for (let tick = 0; tick < SCENARIO.measuredTicks; tick += 1) {
  const start = process.hrtime.bigint();
  simulation = simulation.step();
  const end = process.hrtime.bigint();
  durationsMs.push(Number(end - start) / 1e6);
}
durationsMs.sort((left, right) => left - right);

const expectedTicks = SCENARIO.warmupTicks + SCENARIO.measuredTicks;
if (simulation.world.tick !== expectedTicks) {
  console.error(`B1 基准未推进模拟：期望 tick ${expectedTicks}，实际 ${simulation.world.tick}`);
  process.exitCode = 1;
}
if (simulation.stateHash === initialHash) {
  console.error('B1 基准状态哈希未变化，模拟未真实推进');
  process.exitCode = 1;
}

const p50 = percentile(durationsMs, 0.5);
const p95 = percentile(durationsMs, 0.95);
const p99 = percentile(durationsMs, 0.99);
const heapDeltaKb = (process.memoryUsage().heapUsed - initialHeap) / 1024;
const report = {
  scenario: {
    ...SCENARIO,
    stockEntries: SCENARIO.buildings * 4,
    entitiesInState: SCENARIO.buildings + SCENARIO.units + SCENARIO.roads,
  },
  node: process.version,
  ticks: durationsMs.length,
  finalTick: simulation.world.tick,
  p50Ms: Number(p50.toFixed(3)),
  p95Ms: Number(p95.toFixed(3)),
  p99Ms: Number(p99.toFixed(3)),
  heapDeltaKb: Number(heapDeltaKb.toFixed(1)),
  finalHash: simulation.stateHash,
  budgetMs: SCENARIO.p95BudgetMs,
  withinBudget: p95 <= SCENARIO.p95BudgetMs,
};

console.log(JSON.stringify(report, null, 2));
if (!report.withinBudget) {
  console.error(`B1 tick p95 ${report.p95Ms} ms 超出预算 ${SCENARIO.p95BudgetMs} ms`);
  process.exitCode = 1;
}
