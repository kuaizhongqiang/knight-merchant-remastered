import { relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateAssetsManifest } from '../../tools/validate-assets.mjs';

const EXISTING_PATHS = new Set([
  'assets/manifest/licenses/README.md',
  'assets/source/placeholder/tile.png',
  'assets/runtime/placeholder/tile.png',
  'assets/manifest/prompts/README.md',
]);
const root = process.cwd();
const fileExists = (path: string): boolean =>
  EXISTING_PATHS.has(relative(root, resolve(path)).split(sep).join('/'));

const validEntry = {
  id: 'tile-ground-placeholder',
  title: '地面占位图',
  kind: 'image',
  source_path: 'assets/source/placeholder/tile.png',
  runtime_paths: ['assets/runtime/placeholder/tile.png'],
  author: '项目原创占位',
  origin: '原创程序化占位',
  license: 'MIT',
  license_evidence: 'assets/manifest/licenses/README.md',
  acquired_at: '2026-12-29',
  modifications: '无',
  ai_assisted: false,
  status: 'planned',
  stage: 'placeholder',
};

const manifest = (assets: unknown[]) => ({ schema_version: 1, assets });

describe('资产清单校验', () => {
  it('真实文件存在且字段完整时通过', () => {
    expect(validateAssetsManifest(manifest([validEntry]), { fileExists })).toEqual([]);
  });

  it('拒绝缺少必填字段', () => {
    const missing: Record<string, unknown> = { ...validEntry };
    delete missing.title;
    const failures = validateAssetsManifest(manifest([missing]), { fileExists });
    expect(failures.join('\n')).toContain('缺少必填字段 title');
  });

  it('拒绝不存在的 source_path / runtime_paths / license_evidence', () => {
    const failures = validateAssetsManifest(
      manifest([
        {
          ...validEntry,
          source_path: 'assets/source/missing.png',
          runtime_paths: ['assets/runtime/missing.png'],
          license_evidence: 'assets/manifest/licenses/missing.md',
        },
      ]),
      { fileExists },
    );
    expect(failures.join('\n')).toContain('source_path');
    expect(failures.join('\n')).toContain('runtime_paths');
    expect(failures.join('\n')).toContain('license_evidence');
  });

  it('拒绝非法 status 与 planned 缺少 stage', () => {
    const badStatus = validateAssetsManifest(manifest([{ ...validEntry, status: 'unknown' }]), {
      fileExists,
    });
    expect(badStatus.join('\n')).toContain('非法状态');

    const noStage: Record<string, unknown> = { ...validEntry };
    delete noStage.stage;
    const badStage = validateAssetsManifest(manifest([noStage]), { fileExists });
    expect(badStage.join('\n')).toContain('stage');
  });

  it('拒绝重复 ID 与非 kebab-case ID', () => {
    const failures = validateAssetsManifest(
      manifest([validEntry, validEntry, { ...validEntry, id: 'Bad_Id' }]),
      { fileExists },
    );
    expect(failures.join('\n')).toContain('重复 ID');
    expect(failures.join('\n')).toContain('kebab-case');
  });

  it('AI 辅助条目必须填写提示词记录路径', () => {
    const failures = validateAssetsManifest(
      manifest([{ ...validEntry, ai_assisted: true, ai_log: null }]),
      { fileExists },
    );
    expect(failures.join('\n')).toContain('ai_log');
    expect(
      validateAssetsManifest(
        manifest([
          { ...validEntry, ai_assisted: true, ai_log: 'assets/manifest/prompts/README.md' },
        ]),
        { fileExists },
      ),
    ).toEqual([]);
  });
});
