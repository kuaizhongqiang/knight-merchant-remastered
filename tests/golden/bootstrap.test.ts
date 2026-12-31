import { describe, expect, it } from 'vitest';
import { createSimulation, HASH_INTERVAL_TICKS, hashWorld } from '../../src/core/index.ts';

/** 空地图固定 tick 哈希，显式声明仅启用 command_validation 槽位子集。 */
describe('黄金场景：空地图 bootstrap', () => {
  const scenario = () =>
    createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      enabledSlots: ['command_validation'],
    });

  it('固定种子与命令序列产生稳定状态哈希', () => {
    let simulation = scenario();
    for (let tick = 0; tick < 10; tick += 1) {
      simulation = simulation.step();
    }
    expect(simulation.world.tick).toBe(10);
    // N4: 哈希改为每 HASH_INTERVAL_TICKS=32 tick 全量重算；首个偏离 tick=1，
    // tick 10 保留 tick 0 的权威哈希 04704a64b5f7fd13（原逐 tick 哈希为 8ce0fc213a80a050）。
    expect(simulation.stateHash).toBe('04704a64b5f7fd13');
    for (let tick = 10; tick < HASH_INTERVAL_TICKS; tick += 1) {
      simulation = simulation.step();
    }
    expect(simulation.world.tick).toBe(HASH_INTERVAL_TICKS);
    expect(simulation.stateHash).toBe(hashWorld(simulation.world));
  });

  it('两次独立运行哈希一致', () => {
    const left = scenario().step().step().step();
    const right = scenario().step().step().step();
    expect(left.stateHash).toBe(right.stateHash);
  });
});
