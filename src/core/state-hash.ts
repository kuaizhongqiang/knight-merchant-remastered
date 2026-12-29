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

/** FNV-1a 64 位哈希，返回 16 位小写十六进制字符串。 */
export function hashWorld(world: unknown): string {
  const canonical = serializeCanonical(world);
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < canonical.length; index += 1) {
    hash ^= BigInt(canonical.charCodeAt(index));
    hash = (hash * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, '0');
}
