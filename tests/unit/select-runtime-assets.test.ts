import { describe, expect, it } from 'vitest';
import {
  isRuntimeAssetAllowed,
  renderRuntimeAssetsModule,
  selectRuntimeAssets,
} from '../../tools/select-runtime-assets.mjs';

const manifest = {
  schema_version: 1,
  assets: [
    {
      id: 'z-approved',
      status: 'approved',
      runtime_paths: ['assets/runtime/approved.png'],
    },
    {
      id: 'a-placeholder',
      status: 'planned',
      stage: 'placeholder',
      runtime_paths: ['assets/runtime/placeholder/ground-tile.png'],
    },
    {
      id: 'b-sample',
      status: 'planned',
      stage: 'sample',
      runtime_paths: ['assets/runtime/sample.png'],
    },
    {
      id: 'c-deprecated',
      status: 'deprecated',
      runtime_paths: ['assets/runtime/deprecated.png'],
    },
    {
      id: 'd-mockup-sprite',
      status: 'planned',
      stage: 'placeholder',
      runtime_paths: ['mockups/shared/icons.svg'],
    },
  ],
};

describe('运行时资产过滤', () => {
  it('生产构建只选 approved，排除占位、样张与归档', () => {
    const selection = selectRuntimeAssets(manifest, { mode: 'production' });
    expect(selection.entries.map((entry) => entry.id)).toEqual(['z-approved']);
    expect(selection.excluded.map((entry) => entry.id)).toEqual([
      'a-placeholder',
      'b-sample',
      'c-deprecated',
      'd-mockup-sprite',
    ]);
    const moduleCode = renderRuntimeAssetsModule(selection);
    expect(moduleCode).toContain('assets/runtime/approved.png');
    expect(moduleCode).not.toContain('ground-tile.png');
    expect(moduleCode).not.toContain('sample.png');
  });

  it('开发服务器允许 planned 的占位与样张，仍排除 deprecated', () => {
    const selection = selectRuntimeAssets(manifest, { mode: 'development' });
    expect(selection.entries.map((entry) => entry.id)).toEqual([
      'a-placeholder',
      'b-sample',
      'z-approved',
    ]);
    expect(selection.excluded.map((entry) => entry.id)).toEqual([
      'c-deprecated',
      'd-mockup-sprite',
    ]);
  });

  it('仅用于 Mockup 的条目在两种模式下都不进入运行时清单', () => {
    expect(
      isRuntimeAssetAllowed(
        { status: 'approved', runtime_paths: ['mockups/shared/icons.svg'] },
        'production',
      ),
    ).toBe(false);
    expect(
      isRuntimeAssetAllowed(
        { status: 'planned', stage: 'placeholder', runtime_paths: ['mockups/shared/icons.svg'] },
        'development',
      ),
    ).toBe(false);
  });

  it('拒绝未知模式，且规范化 Windows 分隔符', () => {
    expect(() => isRuntimeAssetAllowed({ status: 'approved' }, 'staging' as 'production')).toThrow(
      '未知运行时资产模式',
    );
    const windowsManifest = {
      assets: [
        {
          id: 'p',
          status: 'planned',
          stage: 'placeholder',
          runtime_paths: ['assets\\runtime\\placeholder\\tile.png'],
        },
      ],
    };
    expect(selectRuntimeAssets(windowsManifest, { mode: 'development' }).entries[0]?.paths).toEqual(
      ['assets/runtime/placeholder/tile.png'],
    );
  });
});
