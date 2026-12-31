import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('M4-05 bench:sim 可运行性冒烟（Issue #145）', () => {
  it('--smoke 模式退出码 0 且输出完整基准报告，领域字段与 DomainState 同步', () => {
    const stdout = execFileSync(process.execPath, ['tools/bench-sim.mjs', '--smoke'], {
      cwd: resolve(process.cwd()),
      encoding: 'utf8',
      timeout: 30_000,
    });
    const report = JSON.parse(stdout) as {
      scenario: {
        units: number;
        buildings: number;
        roads: number;
        roadCells: number;
        entitiesInState: number;
      };
      finalTick: number;
      ticks: number;
      p50Ms: number;
      p95Ms: number;
      p99Ms: number;
      heapDeltaKb: number;
      finalHash: string;
      budgetMs: number;
      withinBudget: boolean;
    };
    expect(report.scenario.units).toBe(50);
    expect(report.scenario.buildings).toBe(10);
    expect(report.scenario.roads).toBe(100);
    expect(report.scenario.roadCells).toBe(100);
    expect(report.scenario.entitiesInState).toBe(50 + 10 + 100 + 64 * 64);
    expect(report.finalTick).toBe(38);
    expect(report.ticks).toBe(5);
    expect(report.p50Ms).toBeGreaterThanOrEqual(0);
    expect(report.p95Ms).toBeGreaterThanOrEqual(report.p50Ms);
    expect(report.p99Ms).toBeGreaterThanOrEqual(report.p95Ms);
    expect(report.heapDeltaKb).toBeGreaterThan(-1_000_000);
    expect(report.finalHash).toMatch(/^[0-9a-f]{16}$/);
    expect(report.budgetMs).toBe(8);
    expect(report.withinBudget).toBe(true);
  }, 30_000);
});
