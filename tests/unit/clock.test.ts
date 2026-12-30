import { describe, expect, it } from 'vitest';
import {
  advanceTicks,
  createClock,
  setClockSpeed,
  SIMULATION_HZ,
  TICK_MS,
  ticksToMilliseconds,
} from '../../src/core/clock.ts';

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

  it('1× 速度下按 50 ms 累加固定步长并保留余数', () => {
    const clock = createClock();
    const first = advanceTicks(clock, 120);
    expect(first.ticks).toBe(2);
    expect(first.clock.accumulatorMs).toBe(20);
    const second = advanceTicks(first.clock, 80);
    expect(second.ticks).toBe(2);
    expect(second.clock.accumulatorMs).toBe(0);
  });

  it('暂停不推进 tick 也不改变累加器', () => {
    const paused = setClockSpeed(createClock(), 0);
    const result = advanceTicks(paused, 1000);
    expect(result.ticks).toBe(0);
    expect(result.clock).toEqual(paused);
  });

  it.each([
    [1, 100, 2],
    [2, 100, 4],
    [4, 100, 8],
  ] as const)('%i× 速度每 100 ms 执行 %i ticks', (speed, elapsed, expected) => {
    expect(advanceTicks(setClockSpeed(createClock(), speed), elapsed).ticks).toBe(expected);
  });

  it('调速不改变单 tick 规则长度', () => {
    expect(TICK_MS).toBe(50);
    expect(advanceTicks(setClockSpeed(createClock(), 4), 50).ticks).toBe(4);
  });

  it('保留小数帧间隔，60 Hz 与 120 Hz 不因取整产生速度漂移', () => {
    let clock60 = createClock();
    let clock120 = createClock();
    let ticks60 = 0;
    let ticks120 = 0;
    for (let frame = 0; frame < 60; frame += 1) {
      const result = advanceTicks(clock60, 1000 / 60);
      clock60 = result.clock;
      ticks60 += result.ticks;
    }
    for (let frame = 0; frame < 120; frame += 1) {
      const result = advanceTicks(clock120, 1000 / 120);
      clock120 = result.clock;
      ticks120 += result.ticks;
    }
    expect(ticks60).toBe(20);
    expect(ticks120).toBe(20);
  });

  it('拒绝非法速度档与经过时间', () => {
    expect(() => createClock(3 as 1)).toThrow(RangeError);
    expect(() => advanceTicks(createClock(), -1)).toThrow(RangeError);
  });
});
