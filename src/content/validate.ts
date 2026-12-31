/** 内容包与引用完整性校验（ADR-0005、Q-19=A）。 */

import {
  BASE_NAMESPACE,
  isValidContentId,
  isValidNamespace,
  parseContentId,
  type ContentId,
  type NamespaceId,
} from '../contracts/ids.ts';
import { CONTENT_FAMILIES, type ContentEntry, type ContentFamily } from './registry.ts';

export interface ContentReference {
  readonly from: ContentId;
  readonly family: ContentFamily;
  readonly to: ContentId;
  readonly toFamily?: ContentFamily;
}

export interface ContentPack {
  /** 内容包自身命名空间：本体包必须为 base，模组包必须为非保留命名空间。 */
  readonly namespace: NamespaceId;
  readonly contentVersion: string;
  readonly entries: readonly ContentEntry[];
  readonly references?: readonly ContentReference[];
}

export function validateContentPack(pack: ContentPack): string[] {
  const failures: string[] = [];
  if (typeof pack.namespace !== 'string' || !isValidNamespace(pack.namespace)) {
    failures.push(`namespace 非法：${String(pack.namespace)}`);
  }
  if (typeof pack.contentVersion !== 'string' || pack.contentVersion.length === 0) {
    failures.push('contentVersion 必须是非空字符串');
  }
  if (!Array.isArray(pack.entries)) {
    return [...failures, 'entries 必须是数组'];
  }
  const seen = new Set<string>();
  pack.entries.forEach((entry, index) => {
    const label = `entries[${index}]`;
    if (entry === null || typeof entry !== 'object') {
      failures.push(`${label}：条目必须是对象`);
      return;
    }
    if (!isValidContentId(entry.id)) {
      failures.push(`${label}.id：非法内容 ID ${String(entry.id)}`);
      return;
    }
    if (!CONTENT_FAMILIES.includes(entry.family)) {
      failures.push(`${label}.family：未知内容族 ${String(entry.family)}`);
    }
    if (seen.has(entry.id)) {
      failures.push(`${label}.id：重复内容 ID ${entry.id}`);
    }
    seen.add(entry.id);
    if (entry.family === 'recipes') {
      const recipe = entry as unknown as Record<string, unknown>;
      if (!isValidContentId(String(recipe.buildingId))) {
        failures.push(`${label}.buildingId：配方建筑 ID 非法`);
      }
      if (
        typeof recipe.ticks !== 'number' ||
        !Number.isSafeInteger(recipe.ticks) ||
        recipe.ticks < 1
      ) {
        failures.push(`${label}.ticks：配方耗时必须是正整数`);
      }
      for (const field of ['inputs', 'outputs'] as const) {
        const items = recipe[field];
        if (!Array.isArray(items) || items.length === 0) {
          failures.push(`${label}.${field}：至少需要一项且必须为数组`);
          continue;
        }
        items.forEach((item: unknown, itemIndex: number) => {
          if (item === null || typeof item !== 'object') {
            failures.push(`${label}.${field}[${itemIndex}]：必须是对象`);
            return;
          }
          const cost = item as Record<string, unknown>;
          if (!isValidContentId(String(cost.goodId))) {
            failures.push(`${label}.${field}[${itemIndex}].goodId：货物 ID 非法`);
          }
          if (
            typeof cost.quantity !== 'number' ||
            !Number.isSafeInteger(cost.quantity) ||
            cost.quantity < 1
          ) {
            failures.push(`${label}.${field}[${itemIndex}].quantity：必须是正整数`);
          }
        });
      }
    }
    const parsed = parseContentId(entry.id);
    if (parsed !== null && parsed.namespace !== pack.namespace) {
      if (parsed.namespace === BASE_NAMESPACE) {
        failures.push(`${label}.id：模组不得占用保留命名空间 ${BASE_NAMESPACE}：${entry.id}`);
      } else {
        failures.push(
          `${label}.id：命名空间 ${parsed.namespace} 与内容包命名空间 ${String(pack.namespace)} 不一致：${entry.id}`,
        );
      }
    }
  });
  failures.push(...validateReferences(pack));
  return failures;
}

export function validateReferences(pack: ContentPack): string[] {
  const failures: string[] = [];
  if (!Array.isArray(pack.entries) || !Array.isArray(pack.references)) {
    return failures;
  }
  const familyById = new Map<ContentId, ContentFamily>();
  for (const entry of pack.entries) {
    if (isValidContentId(entry.id) && !familyById.has(entry.id)) {
      familyById.set(entry.id, entry.family);
    }
  }
  pack.references.forEach((reference, index) => {
    const label = `references[${index}]`;
    if (!isValidContentId(reference.from) || familyById.get(reference.from) !== reference.family) {
      failures.push(`${label}.from：来源条目不存在或内容族不匹配 ${String(reference.from)}`);
    }
    const expectedToFamily = reference.toFamily ?? reference.family;
    const targetFamily = familyById.get(reference.to);
    if (targetFamily === undefined) {
      failures.push(`${label}.to：未知引用 ${String(reference.to)}`);
    } else if (targetFamily !== expectedToFamily) {
      failures.push(
        `${label}.to：引用内容族不匹配 ${reference.to}（期望 ${expectedToFamily}，实际 ${targetFamily}）`,
      );
    }
  });
  return failures;
}
