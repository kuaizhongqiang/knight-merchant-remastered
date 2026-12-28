import { describe, expect, it } from 'vitest';
import {
  validateBaselineDoc,
  validateIndexLinks,
  validateManifestJson,
} from '../../scripts/check-repo-lib.mjs';

const validDoc = [
  '# 文档标题',
  '',
  '> 状态：基线草案 · 版本：v0.1 · 日期：2026-12-28',
  '',
  '## 1. 范围',
  '',
  '- 正文内容。',
  '',
].join('\n');

describe('基线文档语义校验', () => {
  it('接受带状态标记与正文结构的文档', () => {
    expect(validateBaselineDoc(validDoc)).toEqual([]);
  });

  it('检出缺少状态标记的文档', () => {
    const failures = validateBaselineDoc(validDoc.replace(/^> 状态：.*\n/m, ''));
    expect(failures).toContain('缺少 "> 状态：" 状态标记');
  });

  it('检出无二级标题的空壳文档', () => {
    const failures = validateBaselineDoc('> 状态：基线草案\n\n一句话。\n');
    expect(failures).toContain('文档为空壳：缺少二级标题');
  });

  it('检出未填写的占位符', () => {
    const failures = validateBaselineDoc(validDoc.replace('正文内容。', 'TODO: 补内容'));
    expect(failures.some((item) => item.includes('未填写的占位符'))).toBe(true);
  });
});

describe('资产清单校验', () => {
  it('接受空清单', () => {
    expect(validateManifestJson('{\n  "schema_version": 1,\n  "assets": []\n}\n')).toEqual([]);
  });

  it('拒绝非法 JSON', () => {
    expect(validateManifestJson('{')).toEqual(['assets.json：JSON 解析失败']);
  });

  it('拒绝错误 schema_version 或非数组 assets', () => {
    const failures = validateManifestJson('{"schema_version": 2, "assets": {}}');
    expect(failures).toContain('assets.json：schema_version 必须为 1');
    expect(failures).toContain('assets.json：assets 必须为数组');
  });
});

describe('文档索引同步校验', () => {
  it('接受包含所有目标链接的索引', () => {
    expect(validateIndexLinks('导航：[A](docs/A.md)\n', ['docs/A.md'], 'README.md')).toEqual([]);
  });

  it('检出缺失的索引链接', () => {
    expect(validateIndexLinks('导航：\n', ['docs/A.md'], 'README.md')).toEqual([
      'README.md 缺少文档导航链接 → docs/A.md',
    ]);
  });
});
