/** 命名空间内容注册表（ADR-0005、Q-19=A）：只增不覆盖，重复 ID 立即抛错。 */

import { isValidContentId, type ContentId } from '../contracts/ids.ts';

export const CONTENT_FAMILIES = [
  'goods',
  'recipes',
  'units',
  'buildings',
  'terrain',
  'maps',
  'missions',
] as const;

export type ContentFamily = (typeof CONTENT_FAMILIES)[number];

export interface ContentEntry {
  readonly id: ContentId;
  readonly family: ContentFamily;
}

export interface ContentRegistry {
  readonly frozen: boolean;
  readonly entries: ReadonlyMap<ContentId, ContentEntry>;
  readonly order: readonly ContentId[];
}

export function createRegistry(): ContentRegistry {
  return { frozen: false, entries: new Map(), order: [] };
}

export function register<T extends ContentEntry>(
  registry: ContentRegistry,
  entry: T,
): ContentRegistry {
  if (registry.frozen) {
    throw new Error(`内容注册表已冻结，无法登记 ${entry.id}`);
  }
  if (!isValidContentId(entry.id)) {
    throw new RangeError(`非法内容 ID：${entry.id}`);
  }
  if (registry.entries.has(entry.id)) {
    throw new Error(`内容 ID 重复登记（只增不覆盖）：${entry.id}`);
  }
  const entries = new Map(registry.entries);
  entries.set(entry.id, entry);
  return {
    frozen: false,
    entries,
    order: [...registry.order, entry.id],
  };
}

export function get<T extends ContentEntry = ContentEntry>(
  registry: ContentRegistry,
  id: ContentId,
): T | undefined {
  return registry.entries.get(id) as T | undefined;
}

export function listByFamily<T extends ContentEntry = ContentEntry>(
  registry: ContentRegistry,
  family: ContentFamily,
): readonly T[] {
  return registry.order
    .map((id) => registry.entries.get(id))
    .filter((entry): entry is ContentEntry => entry !== undefined && entry.family === family)
    .map((entry) => entry as T);
}

export function freeze(registry: ContentRegistry): ContentRegistry {
  return { ...registry, frozen: true };
}

export function createRegistryFromEntries(entries: readonly ContentEntry[]): ContentRegistry {
  let registry = createRegistry();
  for (const entry of entries) {
    registry = register(registry, entry);
  }
  return freeze(registry);
}
