import { describe, expect, it } from 'vitest';
import { createPrng } from '../../src/core/prng.ts';
import { hashWorld, serializeCanonical } from '../../src/core/state-hash.ts';

describe('状态哈希与规范化序列化', () => {
  it('键序无关，数组顺序敏感', () => {
    const left = { b: 2, a: { y: 1, x: 0 }, list: [1, 2] };
    const right = { list: [1, 2], a: { x: 0, y: 1 }, b: 2 };
    expect(serializeCanonical(left)).toBe(serializeCanonical(right));
    expect(hashWorld(left)).toBe(hashWorld(right));
    expect(hashWorld({ ...left, list: [2, 1] })).not.toBe(hashWorld(left));
  });

  it('RNG 状态、阵营归属与作弊开关变化均触发哈希变化', () => {
    const rng = createPrng(100);
    const base = {
      tick: 10,
      rng: rng.getState(),
      hands: [{ id: 'hand:player', role: 'player' }],
      cheatModeEnabled: false,
      stock: [{ handId: 'hand:player', goodId: 'base:wood', quantity: 5 }],
    };
    const initial = hashWorld(base);
    rng.nextUint32();
    expect(hashWorld({ ...base, rng: rng.getState() })).not.toBe(initial);
    expect(hashWorld({ ...base, cheatModeEnabled: true })).not.toBe(initial);
    expect(
      hashWorld({
        ...base,
        stock: [{ handId: 'hand:ai', goodId: 'base:wood', quantity: 5 }],
      }),
    ).not.toBe(initial);
  });

  it('输出固定 16 位十六进制摘要并拒绝不可序列化值', () => {
    expect(hashWorld({})).toMatch(/^[0-9a-f]{16}$/);
    expect(() => hashWorld({ bad: () => 1 })).toThrow(TypeError);
    expect(() => hashWorld({ bad: Number.NaN })).toThrow(TypeError);
  });

  it('双 32 位 FNV-1a 实现与 64 位 BigInt 参考实现逐位等价', () => {
    const reference = (text: string): string => {
      let hash = 0xcbf29ce484222325n;
      for (let index = 0; index < text.length; index += 1) {
        hash ^= BigInt(text.charCodeAt(index));
        hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
      }
      return hash.toString(16).padStart(16, '0');
    };
    for (const size of [0, 1, 7, 64, 513]) {
      let text = '';
      for (let index = 0; index < size; index += 1) {
        text += String.fromCharCode((index * 37 + size * 13) % 65536);
      }
      expect(hashWorld(text)).toBe(reference(serializeCanonical(text)));
    }
  });
});
