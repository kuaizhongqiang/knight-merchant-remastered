export const BASELINE_DOCS = [
  'docs/design/04-naming-i18n.md',
  'docs/UX_CONTROLS.md',
  'docs/TEST_AND_BENCHMARK.md',
  'docs/AUDIO_DIRECTION.md',
  'assets/manifest/licenses/README.md',
  'assets/manifest/prompts/README.md',
];

export const ROOT_INDEX_DOCS = [
  'docs/UX_CONTROLS.md',
  'docs/TEST_AND_BENCHMARK.md',
  'docs/AUDIO_DIRECTION.md',
];

export const DESIGN_INDEX_DOCS = ['04-naming-i18n.md'];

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
