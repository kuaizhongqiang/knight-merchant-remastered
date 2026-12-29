/** 整数与定点结算工具（ADR-0004 第 5 条）：规则不使用浮点超越函数。 */

export const FIXED_SCALE = 1000;

export function assertNonNegativeInt(value: number, label = '数值'): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} 必须是非负安全整数`);
  }
}

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isSafeInteger(value) || !Number.isSafeInteger(min) || !Number.isSafeInteger(max)) {
    throw new RangeError('clampInt 仅接受安全整数');
  }
  if (min > max) {
    throw new RangeError('clampInt 的下界不得大于上界');
  }
  return value < min ? min : value > max ? max : value;
}

export function toFixed(value: number): number {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError('toFixed 仅接受安全整数');
  }
  return value * FIXED_SCALE;
}

export function fromFixed(value: number): number {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError('fromFixed 仅接受安全整数');
  }
  return Math.trunc(value / FIXED_SCALE);
}

/** 定点乘法：a、b 均为放大 FIXED_SCALE 倍的整数，结果回到同一尺度。 */
export function mulFixed(a: number, b: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
    throw new RangeError('mulFixed 仅接受安全整数');
  }
  return Math.trunc((a * b) / FIXED_SCALE);
}

/** 整数百分比向下取整，用于产量、税率与消耗结算。 */
export function percentOf(value: number, percent: number): number {
  assertNonNegativeInt(value, 'value');
  assertNonNegativeInt(percent, 'percent');
  return Math.trunc((value * percent) / 100);
}
