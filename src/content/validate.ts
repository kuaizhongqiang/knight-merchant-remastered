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

const MISSION_CONDITION_KINDS = [
  'stock_at_least',
  'building_complete',
  'road_complete',
  'unit_count',
  'canteen_food',
] as const;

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
    if (entry.family === 'missions') {
      const mission = entry as unknown as Record<string, unknown>;
      if (typeof mission.missionId !== 'string' || mission.missionId.length === 0) {
        failures.push(`${label}.missionId：必须是非空字符串`);
      }
      if (typeof mission.mapId !== 'string' || mission.mapId.length === 0) {
        failures.push(`${label}.mapId：必须是非空字符串`);
      }
      if (typeof mission.briefingKey !== 'string' || mission.briefingKey.length === 0) {
        failures.push(`${label}.briefingKey：必须是非空字符串`);
      }
      if (!Array.isArray(mission.objectives) || mission.objectives.length === 0) {
        failures.push(`${label}.objectives：至少需要一个目标且必须为数组`);
      } else {
        const seenObjectiveIds = new Set<string>();
        mission.objectives.forEach((objective, objectiveIndex) => {
          const objectiveLabel = `${label}.objectives[${objectiveIndex}]`;
          if (objective === null || typeof objective !== 'object') {
            failures.push(`${objectiveLabel}：必须是对象`);
            return;
          }
          const item = objective as Record<string, unknown>;
          if (typeof item.id !== 'string' || item.id.length === 0) {
            failures.push(`${objectiveLabel}.id：必须是非空字符串`);
          } else if (seenObjectiveIds.has(item.id)) {
            failures.push(`${objectiveLabel}.id：目标 ID 重复 ${item.id}`);
          } else {
            seenObjectiveIds.add(item.id);
          }
          if (typeof item.titleKey !== 'string' || item.titleKey.length === 0) {
            failures.push(`${objectiveLabel}.titleKey：必须是非空字符串`);
          }
          if (typeof item.hintKey !== 'string' || item.hintKey.length === 0) {
            failures.push(`${objectiveLabel}.hintKey：必须是非空字符串`);
          }
          if (
            typeof item.requiredCount !== 'number' ||
            !Number.isSafeInteger(item.requiredCount) ||
            item.requiredCount < 1
          ) {
            failures.push(`${objectiveLabel}.requiredCount：必须是正整数`);
          }
          const condition = item.condition;
          if (condition === null || typeof condition !== 'object') {
            failures.push(`${objectiveLabel}.condition：必须是对象`);
            return;
          }
          const cond = condition as Record<string, unknown>;
          if (
            typeof cond.kind !== 'string' ||
            !(MISSION_CONDITION_KINDS as readonly string[]).includes(cond.kind)
          ) {
            failures.push(`${objectiveLabel}.condition.kind：未知条件原语`);
            return;
          }
          if ('count' in cond || 'quantity' in cond) {
            failures.push(
              `${objectiveLabel}.condition：阈值只由 requiredCount 定义，条件内不得重复 count/quantity`,
            );
          }
          if (cond.kind === 'stock_at_least') {
            if (typeof cond.goodId !== 'string' || !isValidContentId(cond.goodId)) {
              failures.push(`${objectiveLabel}.condition.goodId：不是合法内容 ID`);
            }
          } else if (cond.kind === 'building_complete') {
            if (typeof cond.buildingId !== 'string' || !isValidContentId(cond.buildingId)) {
              failures.push(`${objectiveLabel}.condition.buildingId：不是合法内容 ID`);
            }
          } else if (cond.kind === 'road_complete') {
            // 阈值只由 requiredCount 定义。
          } else if (cond.kind === 'unit_count') {
            if (typeof cond.unitId !== 'string' || !isValidContentId(cond.unitId)) {
              failures.push(`${objectiveLabel}.condition.unitId：不是合法内容 ID`);
            }
          } else if (cond.kind === 'canteen_food') {
            // 阈值只由 requiredCount 定义。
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

export interface ReachabilityMap {
  readonly resourceNodes: readonly { readonly goodId: string }[];
  readonly startingStock: readonly { readonly goodId: string }[];
}

/** 显式白名单：已跟踪的不可达货物（Issue #178）。新增条目须写明 Issue 与原因。 */
export const REACHABILITY_ALLOWLIST: Readonly<Record<string, string>> = {
  'base:grapes': 'Issue #163 / F-09：葡萄采集与种植周期未接入（已跟踪缺口，非首版已可达）',
};

/**
 * 货物来源可达性校验（Issue #178）：每个配方输入与单位装备必须来自
 * 「地图资源点 ∪ 初始库存 ∪ 配方产出」或显式白名单，防止新增煤/长枪等货物无获取路径。
 */
export function validateContentReachability(
  pack: ContentPack,
  map: ReachabilityMap,
  allowUnreachable: Readonly<Record<string, string>> = REACHABILITY_ALLOWLIST,
): string[] {
  const failures: string[] = [];
  if (!Array.isArray(pack.entries)) return failures;
  const recipes = pack.entries.filter((entry) => entry.family === 'recipes') as unknown as {
    id: string;
    inputs?: unknown;
    outputs?: unknown;
  }[];
  const units = pack.entries.filter((entry) => entry.family === 'units') as unknown as {
    id: string;
    equipment?: unknown;
  }[];
  const available = new Set<string>();
  for (const node of map.resourceNodes) available.add(node.goodId);
  for (const entry of map.startingStock) available.add(entry.goodId);
  for (const recipe of recipes) {
    if (!Array.isArray(recipe.outputs)) continue;
    for (const item of recipe.outputs) {
      const goodId = (item as Record<string, unknown>).goodId;
      if (typeof goodId === 'string') available.add(goodId);
    }
  }
  const reachable = (goodId: string): boolean =>
    available.has(goodId) || allowUnreachable[goodId] !== undefined;
  for (const recipe of recipes) {
    if (!Array.isArray(recipe.inputs)) continue;
    for (const item of recipe.inputs) {
      const goodId = (item as Record<string, unknown>).goodId;
      if (typeof goodId !== 'string') continue;
      if (!reachable(goodId)) {
        failures.push(
          `配方 ${recipe.id} 的输入 ${goodId} 不可达：地图资源点/初始库存/配方产出均无来源，且未列入显式白名单`,
        );
      }
    }
  }
  for (const unit of units) {
    if (!Array.isArray(unit.equipment)) continue;
    for (const item of unit.equipment) {
      if (typeof item !== 'string') continue;
      if (!reachable(item)) {
        failures.push(
          `单位 ${unit.id} 的装备 ${item} 不可达：地图资源点/初始库存/配方产出均无来源，且未列入显式白名单`,
        );
      }
    }
  }
  return failures;
}
