#!/usr/bin/env node
/** 资产计划 ↔ src/content ↔ mockup 图标自动对账（Issue #190）：失败时输出可定位的缺失/多余 ID。 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  BUILDINGS,
  GOODS,
  RECIPES,
  TERRAIN,
  UNITS,
  getContentPack,
  versus01Map,
} from '../src/content/index.ts';

export function contentSlug(id) {
  return String(id)
    .replace(/^[^:]+:/, '')
    .replace(/_/g, '-');
}

export function resourceIconId(goodId) {
  return `icon-resource-${contentSlug(goodId)}`;
}

/** 从 src/content（含 versus-01 地图 resourceNodes）派生内容计数与资源点 goodId 集合。 */
export function deriveContentSummary() {
  const pack = getContentPack();
  const entries = pack.entries ?? [];
  const countFamily = (family) => entries.filter((entry) => entry.family === family).length;
  const resourceGoodIds = [
    ...new Set((versus01Map.resourceNodes ?? []).map((node) => node.goodId)),
  ].sort();
  return {
    counts: {
      terrain: TERRAIN.length,
      buildings: BUILDINGS.length,
      goods: GOODS.length,
      units: UNITS.length,
      resourceNodes: resourceGoodIds.length,
      recipes: RECIPES.length,
      maps: countFamily('maps'),
      missions: countFamily('missions'),
    },
    resourceGoodIds,
  };
}

function diff(expected, actual) {
  const expectedSet = new Set(expected);
  const actualSet = new Set(actual);
  return {
    missing: expected.filter((id) => !actualSet.has(id)).sort(),
    extra: actual.filter((id) => !expectedSet.has(id)).sort(),
  };
}

function findDuplicates(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].filter(([, count]) => count > 1);
}

function assertSetMatch(failures, label, expected, actual) {
  const { missing, extra } = diff(expected, actual);
  if (missing.length === 0 && extra.length === 0) return;
  const parts = [];
  if (missing.length > 0) parts.push(`缺失: ${missing.join(', ')}`);
  if (extra.length > 0) parts.push(`多余: ${extra.join(', ')}`);
  failures.push(`${label} 与 src/content 不一致（${parts.join('；')}）`);
}

/** 纯函数校验入口：便于单测注入计划与图标内容。 */
export function validateAssetPlan({ plan, iconsSvg, derived = deriveContentSummary() }) {
  const failures = [];
  const planCounts = plan?.source?.contentCounts ?? {};
  for (const [key, expected] of Object.entries(derived.counts)) {
    const actual = planCounts[key];
    if (actual !== expected) {
      failures.push(
        `asset-plan.json source.contentCounts.${key} 与 src/content 派生不一致：计划 ${String(actual)}，派生 ${expected}`,
      );
    }
  }

  const assets = Array.isArray(plan?.assets) ? plan.assets : [];
  for (const [id, count] of findDuplicates(assets.map((row) => row.id))) {
    failures.push(`重复行: ${id} ×${count}`);
  }
  const resourceRows = assets.filter((row) => row.id.startsWith('resource-'));
  const resourceIconRows = assets.filter((row) => row.id.startsWith('icon-resource-'));
  const resourceRowContentIds = resourceRows.map((row) => row.contentId);
  const resourceIconContentIds = resourceIconRows.map((row) => row.contentId);
  for (const [contentId, count] of findDuplicates(resourceRowContentIds)) {
    failures.push(`资源计划行 contentId 重复: ${contentId} ×${count}`);
  }
  for (const [contentId, count] of findDuplicates(resourceIconContentIds)) {
    failures.push(`资源图标计划行 contentId 重复: ${contentId} ×${count}`);
  }
  assertSetMatch(
    failures,
    'resource-* 计划行 contentId 集合',
    derived.resourceGoodIds,
    resourceRowContentIds,
  );
  assertSetMatch(
    failures,
    'icon-resource-* 计划行 contentId 集合',
    derived.resourceGoodIds,
    resourceIconContentIds,
  );
  // resource-* 行必须覆盖 full/growing/depleted 三态。
  for (const row of resourceRows) {
    const stateAxis = (row.variantAxes ?? []).find((axis) => axis.name === 'state');
    const values = stateAxis?.values ?? [];
    for (const state of ['full', 'growing', 'depleted']) {
      if (!values.includes(state)) {
        failures.push(`资源计划行 ${row.id} 缺少状态变体 ${state}`);
      }
    }
  }
  // 行 ID 与 contentId 的 slug 对应，避免 ID 与内容键漂移。
  for (const row of resourceRows) {
    const expectedId = `resource-${contentSlug(row.contentId)}`;
    if (row.id !== expectedId) {
      failures.push(
        `资源计划行 ID ${row.id} 与 contentId ${row.contentId} 不匹配（应为 ${expectedId}）`,
      );
    }
  }
  for (const row of resourceIconRows) {
    const expectedId = `icon-resource-${contentSlug(row.contentId)}`;
    if (row.id !== expectedId) {
      failures.push(
        `资源图标计划行 ID ${row.id} 与 contentId ${row.contentId} 不匹配（应为 ${expectedId}）`,
      );
    }
  }

  if (typeof iconsSvg === 'string') {
    const symbolIds = [...iconsSvg.matchAll(/<symbol id="([^"]+)"/g)].map((match) => match[1]);
    const symbolSet = new Set(symbolIds);
    const expectedIcons = derived.resourceGoodIds.map(resourceIconId);
    const missingIcons = expectedIcons.filter((id) => !symbolSet.has(id));
    const actualResourceIcons = symbolIds.filter((id) => id.startsWith('icon-resource-'));
    const expectedSet = new Set(expectedIcons);
    const extraIcons = actualResourceIcons.filter((id) => !expectedSet.has(id)).sort();
    if (missingIcons.length > 0 || extraIcons.length > 0) {
      const parts = [];
      if (missingIcons.length > 0) parts.push(`缺失: ${missingIcons.join(', ')}`);
      if (extraIcons.length > 0) parts.push(`多余: ${extraIcons.join(', ')}`);
      failures.push(
        `mockups/shared/icons.svg 资源图标 symbol 与地图资源点不一致（${parts.join('；')}）`,
      );
    }
  }
  return failures;
}

export function validateAssetPlanFile(root = process.cwd()) {
  let plan;
  try {
    plan = JSON.parse(readFileSync(resolve(root, 'docs/plan/asset-plan.json'), 'utf8'));
  } catch (error) {
    return [
      `asset-plan.json 读取/解析失败：${error instanceof Error ? error.message : String(error)}`,
    ];
  }
  let iconsSvg;
  try {
    iconsSvg = readFileSync(resolve(root, 'mockups/shared/icons.svg'), 'utf8');
  } catch (error) {
    return [
      `mockups/shared/icons.svg 读取失败：${error instanceof Error ? error.message : String(error)}`,
    ];
  }
  return validateAssetPlan({ plan, iconsSvg });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const failures = validateAssetPlanFile(process.cwd());
  if (failures.length > 0) {
    console.error(`资产计划对账失败（${failures.length} 项）：`);
    for (const failure of failures) console.error(`- ${failure}`);
    process.exitCode = 1;
  } else {
    console.log('资产计划对账通过：src/content、asset-plan 资源行与 mockup 资源图标一致。');
  }
}
