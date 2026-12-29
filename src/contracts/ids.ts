/** 内容命名空间与内容 ID 的共享契约（ADR-0005、Q-19=A）。 */

export type NamespaceId = string;
export type ContentName = string;
export type ContentId = `${NamespaceId}:${ContentName}`;

export const BASE_NAMESPACE = 'base' as const;
export const SEGMENT_PATTERN = /^[a-z][a-z0-9_]*$/;
export const RESERVED_NAMESPACES: readonly string[] = [BASE_NAMESPACE];

export function isValidSegment(value: string): boolean {
  return SEGMENT_PATTERN.test(value);
}

export function isValidNamespace(value: string): boolean {
  return isValidSegment(value);
}

export function isValidContentName(value: string): boolean {
  return isValidSegment(value);
}

export function parseContentId(
  value: string,
): { readonly namespace: NamespaceId; readonly name: ContentName } | null {
  const separator = value.indexOf(':');
  if (separator <= 0 || value.indexOf(':', separator + 1) !== -1) {
    return null;
  }
  const namespace = value.slice(0, separator);
  const name = value.slice(separator + 1);
  if (!isValidNamespace(namespace) || !isValidContentName(name)) {
    return null;
  }
  return { namespace, name };
}

export function isValidContentId(value: string): value is ContentId {
  return parseContentId(value) !== null;
}

export function makeContentId(namespace: NamespaceId, name: ContentName): ContentId {
  if (!isValidNamespace(namespace)) {
    throw new RangeError(`非法命名空间：${namespace}`);
  }
  if (!isValidContentName(name)) {
    throw new RangeError(`非法内容名称：${name}`);
  }
  return `${namespace}:${name}`;
}

export function assertBaseNamespace(id: ContentId): void {
  const parsed = parseContentId(id);
  if (parsed === null) {
    throw new RangeError(`非法内容 ID：${id}`);
  }
  if (parsed.namespace !== BASE_NAMESPACE) {
    throw new RangeError(`本体内容必须使用保留命名空间 ${BASE_NAMESPACE}：${id}`);
  }
}

export function assertNonBaseNamespace(id: ContentId): void {
  const parsed = parseContentId(id);
  if (parsed === null) {
    throw new RangeError(`非法内容 ID：${id}`);
  }
  if (RESERVED_NAMESPACES.includes(parsed.namespace)) {
    throw new RangeError(`模组不得占用保留命名空间 ${parsed.namespace}：${id}`);
  }
}
