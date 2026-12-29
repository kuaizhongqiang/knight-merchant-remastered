import { describe, expect, it } from 'vitest';
import { createPrng, nextUint32 } from '../../src/core/prng.ts';

describe('种子 PRNG', () => {
  it('同种子产生相同序列', () => {
    const first = createPrng(20261229);
    const second = createPrng(20261229);
    const firstSequence = Array.from({ length: 32 }, () => first.nextUint32());
    const secondSequence = Array.from({ length: 32 }, () => second.nextUint32());
    expect(firstSequence).toEqual(secondSequence);
    expect(new Set(firstSequence).size).toBeGreaterThan(16);
    expect(
      firstSequence.every((value) => Number.isInteger(value) && value >= 0 && value <= 0xffffffff),
    ).toBe(true);
  });

  it('不同种子产生不同序列', () => {
    expect(createPrng(1).nextUint32()).not.toBe(createPrng(2).nextUint32());
  });

  it('getState/setState 可完整复原后续序列', () => {
    const first = createPrng(42);
    first.nextUint32();
    first.nextUint32();
    const saved = first.getState();
    const expected = [first.nextUint32(), first.nextUint32(), first.nextUint32()];

    const restored = createPrng(999);
    restored.setState(saved);
    expect(restored.getState()).toEqual(saved);
    expect([restored.nextUint32(), restored.nextUint32(), restored.nextUint32()]).toEqual(expected);
  });

  it('纯函数 nextUint32 不修改输入状态', () => {
    const state = { seed: 7, value: 7, draws: 0 };
    const result = nextUint32(state);
    expect(state).toEqual({ seed: 7, value: 7, draws: 0 });
    expect(result.state.draws).toBe(1);
    expect(result.value).toBe(createPrng(7).nextUint32());
  });

  it('拒绝非法种子与状态', () => {
    expect(() => createPrng(-1)).toThrow(RangeError);
    expect(() => createPrng(0x100000000)).toThrow(RangeError);
    expect(() => createPrng(1.5)).toThrow(RangeError);
  });
});
