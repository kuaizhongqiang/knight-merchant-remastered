import { describe, expect, it } from 'vitest';
import { SIMULATION_HZ, TICK_MS, ticksToMilliseconds } from '../../src/core/clock.ts';

describe('模拟时钟', () => {
  it('采用 20 Hz 固定步长', () => {
    expect(SIMULATION_HZ).toBe(20);
    expect(TICK_MS).toBe(50);
  });

  it('把 ticks 换算为毫秒', () => {
    expect(ticksToMilliseconds(0)).toBe(0);
    expect(ticksToMilliseconds(20)).toBe(1000);
  });

  it.each([-1, 1.5, Number.NaN])('拒绝非法 ticks: %s', (value) => {
    expect(() => ticksToMilliseconds(value)).toThrow(RangeError);
  });
});
