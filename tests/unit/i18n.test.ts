import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getMessage, zhCN } from '../../src/content/i18n/zh-CN.ts';

const ROOT = process.cwd();
const SEGMENT = /^[a-z][a-z0-9_]*$/;

function collectFiles(dir: string): string[] {
  const result: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) result.push(...collectFiles(full));
    else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) result.push(full);
  }
  return result;
}

function flattenKeys(node: unknown, prefix = ''): string[] {
  if (typeof node === 'string') return [prefix];
  if (node === null || typeof node !== 'object') return [];
  return Object.entries(node as Record<string, unknown>).flatMap(([key, value]) =>
    flattenKeys(value, prefix ? `${prefix}.${key}` : key),
  );
}

describe('Q-15a=A 本地化表与无硬编码文案', () => {
  const keys = flattenKeys(zhCN);

  it('所有键为点号分层且各段 snake_case', () => {
    expect(keys.length).toBeGreaterThan(20);
    for (const key of keys) {
      for (const segment of key.split('.')) {
        expect(segment, key).toMatch(SEGMENT);
      }
      expect(getMessage(key), key).not.toBe(key);
    }
    expect(getMessage('ui.hud.stock_label')).toBe('库存');
    expect(getMessage('alert.no_road')).toContain('道路');
  });

  it('UI 与 app 层所有 translate/getMessage 字面键均存在于文案表', () => {
    const files = [...collectFiles(join(ROOT, 'src/ui')), ...collectFiles(join(ROOT, 'src/app'))];
    expect(files.length).toBeGreaterThan(4);
    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      const matches = content.matchAll(/\b(?:translate|getMessage)\(\s*['"]([^'"]+)['"]\s*\)/g);
      for (const match of matches) {
        const key = match[1]!;
        expect(getMessage(key), `${relative(ROOT, file)}: ${key}`).not.toBe(key);
      }
    }
  });

  it('UI 与 app 层不包含中文硬编码字符串', () => {
    const files = [...collectFiles(join(ROOT, 'src/ui')), ...collectFiles(join(ROOT, 'src/app'))];
    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      expect(content, relative(ROOT, file)).not.toMatch(/[\u4e00-\u9fff]/);
    }
  });

  it('内容包中的 nameKey 与快照告警键均有对应文案', () => {
    const contentFiles = collectFiles(join(ROOT, 'src/content'));
    for (const file of contentFiles) {
      const content = readFileSync(file, 'utf8');
      for (const match of content.matchAll(/nameKey:\s*'([^']+)'/g)) {
        expect(getMessage(match[1]!)).not.toBe(match[1]);
      }
    }
    expect(getMessage('alert.command_rejected')).not.toBe('alert.command_rejected');
  });
});
