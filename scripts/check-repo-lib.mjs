export const BASELINE_DOCS = [
  'docs/design/04-naming-i18n.md',
  'docs/UX_CONTROLS.md',
  'docs/TEST_AND_BENCHMARK.md',
  'docs/AUDIO_DIRECTION.md',
  'assets/manifest/licenses/README.md',
  'assets/manifest/prompts/README.md',
  'docs/plan/README.md',
  'docs/plan/01-planning-phase.md',
  'docs/plan/02-first-release.md',
  'docs/plan/03-follow-up.md',
  'docs/plan/assets-inventory.md',
  'docs/plan/art-pipeline.md',
  'docs/plan/verification-matrix.md',
  'docs/plan/open-questions.md',
  'docs/design/systems/simulation-core.md',
  'docs/design/systems/content-registry.md',
  'docs/design/systems/map-terrain.md',
  'docs/design/systems/roads-logistics.md',
  'docs/design/systems/construction.md',
  'docs/design/systems/economy-production.md',
  'docs/design/systems/units-movement.md',
  'docs/design/systems/population-food.md',
  'docs/design/systems/military-combat.md',
  'docs/design/systems/ai-standard.md',
  'docs/design/systems/versus-mode.md',
  'docs/design/systems/mission-mode.md',
  'docs/design/systems/cheat-console.md',
];

export const ROOT_INDEX_DOCS = [
  'docs/UX_CONTROLS.md',
  'docs/TEST_AND_BENCHMARK.md',
  'docs/AUDIO_DIRECTION.md',
  'docs/plan/README.md',
];

export const DESIGN_INDEX_DOCS = ['04-naming-i18n.md', 'systems/simulation-core.md'];

export const PLAN_INDEX_DOCS = [
  '01-planning-phase.md',
  '02-first-release.md',
  '03-follow-up.md',
  'assets-inventory.md',
  'art-pipeline.md',
  'verification-matrix.md',
  'open-questions.md',
  '../design/systems/simulation-core.md',
  '../design/systems/content-registry.md',
  '../design/systems/map-terrain.md',
  '../design/systems/roads-logistics.md',
  '../design/systems/construction.md',
  '../design/systems/economy-production.md',
  '../design/systems/units-movement.md',
  '../design/systems/population-food.md',
  '../design/systems/military-combat.md',
  '../design/systems/ai-standard.md',
  '../design/systems/versus-mode.md',
  '../design/systems/mission-mode.md',
  '../design/systems/cheat-console.md',
];

const PLACEHOLDER_PATTERN = /\{\{[^}]+\}\}|（待填）|<待|TODO|TBD/;

export function validateBaselineDoc(content) {
  const failures = [];
  if (!/^> 状态：/m.test(content)) {
    failures.push('缺少 "> 状态：" 状态标记');
  }
  if (!/^## /m.test(content)) {
    failures.push('文档为空壳：缺少二级标题');
  }
  const placeholder = content.match(PLACEHOLDER_PATTERN);
  if (placeholder) {
    failures.push(`存在未填写的占位符：${placeholder[0]}`);
  }
  return failures;
}

export function validateManifestJson(content) {
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    return ['assets.json：JSON 解析失败'];
  }
  const failures = [];
  if (parsed?.schema_version !== 1) {
    failures.push('assets.json：schema_version 必须为 1');
  }
  if (!Array.isArray(parsed?.assets)) {
    failures.push('assets.json：assets 必须为数组');
  }
  return failures;
}

export function validateIndexLinks(indexContent, paths, indexName) {
  const failures = [];
  for (const path of paths) {
    if (!indexContent.includes(`](${path})`)) {
      failures.push(`${indexName} 缺少文档导航链接 → ${path}`);
    }
  }
  return failures;
}
