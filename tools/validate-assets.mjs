#!/usr/bin/env node
/** 资产登记清单校验（M2-00 基础校验；M8-01 扩展图集元数据与替换专项校验）。 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const REQUIRED_FIELDS = [
  'id',
  'title',
  'kind',
  'source_path',
  'runtime_paths',
  'author',
  'origin',
  'license',
  'license_evidence',
  'acquired_at',
  'modifications',
  'ai_assisted',
  'status',
];

export const VALID_KINDS = new Set(['image', 'audio', 'font', 'ui', 'text', 'data', 'code']);
export const VALID_STATUS = new Set(['planned', 'approved', 'deprecated']);
export const VALID_STAGES = new Set(['placeholder', 'sample']);
const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function safeRelativePath(value) {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    !value.includes('\0') &&
    !value.startsWith('/') &&
    !value.includes(`${sep}${sep}`) &&
    !value.split(/[\\/]/).includes('..')
  );
}

export function validateAssetsManifest(content, options = {}) {
  const { root = process.cwd(), fileExists = existsSync } = options;
  const failures = [];
  let parsed;
  try {
    parsed = typeof content === 'string' ? JSON.parse(content) : content;
  } catch (error) {
    return [
      `assets.json：JSON 解析失败（${error instanceof Error ? error.message : String(error)}）`,
    ];
  }
  if (parsed?.schema_version !== 1) {
    failures.push('assets.json：schema_version 必须为 1');
  }
  if (!Array.isArray(parsed?.assets)) {
    return [...failures, 'assets.json：assets 必须为数组'];
  }
  const seenIds = new Set();
  parsed.assets.forEach((entry, index) => {
    const label = `assets[${index}]`;
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      failures.push(`${label}：条目必须是对象`);
      return;
    }
    for (const field of REQUIRED_FIELDS) {
      if (entry[field] === undefined || entry[field] === null || entry[field] === '') {
        failures.push(`${label}：缺少必填字段 ${field}`);
      }
    }
    if (typeof entry.id !== 'string' || !KEBAB_CASE.test(entry.id)) {
      failures.push(`${label}.id：必须是英文 kebab-case`);
    } else if (seenIds.has(entry.id)) {
      failures.push(`${label}.id：重复 ID ${entry.id}`);
    } else {
      seenIds.add(entry.id);
    }
    if (typeof entry.kind !== 'string' || !VALID_KINDS.has(entry.kind)) {
      failures.push(`${label}.kind：非法类型 ${String(entry.kind)}`);
    }
    if (typeof entry.status !== 'string' || !VALID_STATUS.has(entry.status)) {
      failures.push(`${label}.status：非法状态 ${String(entry.status)}`);
    }
    if (entry.status === 'planned' && !VALID_STAGES.has(entry.stage)) {
      failures.push(`${label}.stage：status 为 planned 时必须为 placeholder 或 sample`);
    }
    if (typeof entry.acquired_at !== 'string' || !ISO_DATE.test(entry.acquired_at)) {
      failures.push(`${label}.acquired_at：必须是 YYYY-MM-DD`);
    }
    if (typeof entry.ai_assisted !== 'boolean') {
      failures.push(`${label}.ai_assisted：必须是布尔值`);
    }
    if (entry.ai_assisted === true && !safeRelativePath(entry.ai_log)) {
      failures.push(`${label}.ai_log：AI 辅助条目必须填写提示词记录路径`);
    }
    const pathsToCheck = [
      ['source_path', entry.source_path],
      ['license_evidence', entry.license_evidence],
      ...(entry.ai_assisted === true ? [['ai_log', entry.ai_log]] : []),
    ];
    for (const [field, value] of pathsToCheck) {
      if (!safeRelativePath(value) || !fileExists(resolve(root, value))) {
        failures.push(`${label}.${field}：文件不存在或路径非法 ${String(value)}`);
      }
    }
    if (
      !Array.isArray(entry.runtime_paths) ||
      entry.runtime_paths.length === 0 ||
      entry.runtime_paths.some(
        (value) => !safeRelativePath(value) || !fileExists(resolve(root, value)),
      )
    ) {
      failures.push(`${label}.runtime_paths：必须非空且所有文件真实存在`);
    }
  });
  return failures;
}

export function validateAssetsFile(root = process.cwd()) {
  const manifestPath = resolve(root, 'assets/manifest/assets.json');
  if (!existsSync(manifestPath)) {
    return ['assets/manifest/assets.json：文件不存在'];
  }
  return validateAssetsManifest(readFileSync(manifestPath, 'utf8'), { root });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const failures = validateAssetsFile(process.cwd());
  if (failures.length > 0) {
    console.error(`资产清单校验失败（${failures.length} 项）：`);
    for (const failure of failures) console.error(`- ${failure}`);
    process.exitCode = 1;
  } else {
    console.log('资产清单校验通过：所有条目字段、路径与许可证证据有效。');
  }
}
