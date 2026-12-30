/** 权威状态的规范化序列化与确定性哈希（ADR-0004 第 8 条）。 */

export function serializeCanonical(value: unknown): string {
  const parts: string[] = [];
  writeCanonical(value, parts);
  return parts.join('');
}

function writeCanonical(value: unknown, parts: string[]): void {
  if (value === null) {
    parts.push('null');
    return;
  }
  switch (typeof value) {
    case 'string':
      parts.push(JSON.stringify(value));
      return;
    case 'number':
      if (!Number.isFinite(value)) {
        throw new TypeError('权威状态不得包含非有限数值');
      }
      parts.push(Object.is(value, -0) ? '0' : String(value));
      return;
    case 'boolean':
      parts.push(value ? 'true' : 'false');
      return;
    case 'undefined':
      parts.push('null');
      return;
    case 'object': {
      if (Array.isArray(value)) {
        parts.push('[');
        value.forEach((item, index) => {
          if (index > 0) parts.push(',');
          writeCanonical(item, parts);
        });
        parts.push(']');
        return;
      }
      const record = value as Record<string, unknown>;
      const keys = Object.keys(record)
        .filter((key) => record[key] !== undefined)
        .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
      parts.push('{');
      keys.forEach((key, index) => {
        if (index > 0) parts.push(',');
        parts.push(JSON.stringify(key), ':');
        writeCanonical(record[key], parts);
      });
      parts.push('}');
      return;
    }
    default:
      throw new TypeError(`权威状态包含不可序列化类型：${typeof value}`);
  }
}

/**
 * FNV-1a 64 位哈希，返回 16 位小写十六进制字符串。
 * 用双 32 位通道（Math.imul）实现，与 BigInt 逐字符乘法逐位等价，避免每字符 BigInt 分配。
 */
export function hashWorld(world: unknown): string {
  const canonical = serializeCanonical(world);
  let lo = 0x84222325;
  let hi = 0xcbf29ce4;
  for (let index = 0; index < canonical.length; index += 1) {
    lo = (lo ^ canonical.charCodeAt(index)) >>> 0;
    // prime = 0x100000001b3 = hiPrime * 2^32 + loPrime
    const loProduct = lo * 0x1b3;
    const carry = Math.floor(loProduct / 0x100000000);
    hi = (Math.imul(hi, 0x1b3) + carry + lo * 0x100) >>> 0;
    lo = Math.imul(lo, 0x1b3) >>> 0;
  }
  return hi.toString(16).padStart(8, '0') + lo.toString(16).padStart(8, '0');
}
