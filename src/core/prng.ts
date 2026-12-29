/** 显式播种的确定性 PRNG（ADR-0004 第 4 条）。 */

export interface PrngState {
  readonly seed: number;
  readonly value: number;
  readonly draws: number;
}

export interface Prng {
  nextUint32(): number;
  getState(): PrngState;
  setState(state: PrngState): void;
}

function assertUint32(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) {
    throw new RangeError(`${label} 必须是 uint32 整数`);
  }
}

export function nextUint32(state: PrngState): {
  readonly state: PrngState;
  readonly value: number;
} {
  assertUint32(state.seed, 'seed');
  assertUint32(state.value, 'state.value');
  if (!Number.isSafeInteger(state.draws) || state.draws < 0) {
    throw new RangeError('draws 必须是非负安全整数');
  }
  // mulberry32：仅使用整数位运算与无符号加法，跨平台一致。
  const mixed = (state.value + 0x6d2b79f5) >>> 0;
  let temp = mixed;
  temp = Math.imul(temp ^ (temp >>> 15), temp | 1) >>> 0;
  temp ^= (temp + Math.imul(temp ^ (temp >>> 7), temp | 61)) >>> 0;
  const value = (temp ^ (temp >>> 14)) >>> 0;
  return {
    state: { seed: state.seed, value: mixed, draws: state.draws + 1 },
    value,
  };
}

export function createPrng(seed: number): Prng {
  assertUint32(seed, 'seed');
  let state: PrngState = { seed, value: seed, draws: 0 };
  return {
    nextUint32(): number {
      const result = nextUint32(state);
      state = result.state;
      return result.value;
    },
    getState(): PrngState {
      return { ...state };
    },
    setState(next: PrngState): void {
      assertUint32(next.seed, 'seed');
      assertUint32(next.value, 'state.value');
      state = { ...next };
    },
  };
}
