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
  // 以纯整数循环模拟 M3-M5 系统负载，度量槽位编排、PRNG 与状态哈希开销。
  registry = registerSystem(registry, 'production', (world, context) => {
    let accumulator = 0;
    for (let index = 0; index < SCENARIO.units; index += 1) {
      accumulator = (accumulator + context.drawRandom() + index) % 10007;
    }
    for (let index = 0; index < SCENARIO.roads; index += 1) {
      accumulator = (accumulator + index) % 10007;
    }
    world.nextEntityId = accumulator + 1;
  });
  return createSimulation({
    seed: SCENARIO.seed,
    enabledSlots: [...SYSTEM_SLOTS],
    initialStock: stock,
    slotRegistry: registry,
  });
}

function percentile(sortedValues, fraction) {
  const index = Math.min(sortedValues.length - 1, Math.ceil(sortedValues.length * fraction) - 1);
  return sortedValues[index] ?? 0;
}

const simulation = generateScenario();
const initialHeap = process.memoryUsage().heapUsed;
for (let tick = 0; tick < SCENARIO.warmupTicks; tick += 1) {
  simulation.step();
}

const durationsMs = [];
for (let tick = 0; tick < SCENARIO.measuredTicks; tick += 1) {
  const start = process.hrtime.bigint();
  simulation.step();
  const end = process.hrtime.bigint();
  durationsMs.push(Number(end - start) / 1e6);
}
durationsMs.sort((left, right) => left - right);

const p50 = percentile(durationsMs, 0.5);
const p95 = percentile(durationsMs, 0.95);
const p99 = percentile(durationsMs, 0.99);
const heapDeltaKb = (process.memoryUsage().heapUsed - initialHeap) / 1024;
const report = {
  scenario: { ...SCENARIO, stockEntries: SCENARIO.buildings * 4 },
  node: process.version,
  ticks: durationsMs.length,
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
