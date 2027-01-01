import { describe, expect, it } from 'vitest';
import {
  emitSelectedAssets,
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

  it('仅位于 assets/source/ 的源/参考标尺条目在两种模式下都不进入运行时清单（Issue #193）', () => {
    for (const mode of ['production', 'development'] as const) {
      expect(
        isRuntimeAssetAllowed(
          {
            status: 'planned',
            stage: 'sample',
            runtime_paths: ['assets/source/reference/reference-topdown.png'],
          },
          mode,
        ),
        mode,
      ).toBe(false);
      expect(
        isRuntimeAssetAllowed(
          {
            status: 'planned',
            stage: 'sample',
            runtime_paths: [
              'assets/source/reference/scene-blockout.blend',
              'assets/source/reference/reference-scene-100.png',
            ],
          },
          mode,
        ),
        mode,
      ).toBe(false);
    }
    expect(
      isRuntimeAssetAllowed(
        {
          status: 'planned',
          stage: 'sample',
          runtime_paths: ['assets/runtime/sample.png', 'assets/source/reference/x.png'],
        },
        'development',
      ),
    ).toBe(true);
  });

  it('生产构建把已批准资产按相对路径发射到产物目录', () => {
    const approved = {
      assets: [
        {
          id: 'approved-ground',
          status: 'approved',
          runtime_paths: ['assets/runtime/placeholder/ground-tile.png'],
        },
      ],
    };
    const selection = selectRuntimeAssets(approved, { mode: 'production' });
    const emitted: { type: string; fileName: string; source: Buffer }[] = [];
    const paths = emitSelectedAssets(selection, process.cwd(), (asset) => emitted.push(asset));
    expect(paths).toEqual(['assets/runtime/placeholder/ground-tile.png']);
    expect(emitted[0]?.type).toBe('asset');
    expect(emitted[0]?.source.length).toBeGreaterThan(100);
    expect(() =>
      emitSelectedAssets(
        selectRuntimeAssets(
          { assets: [{ id: 'missing', status: 'approved', runtime_paths: ['no-such-file.png'] }] },
          { mode: 'production' },
        ),
        process.cwd(),
        () => {},
      ),
    ).toThrow('缺少已批准资产文件');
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

  it('字体条目不重复发射到运行时产物与虚拟模块（由 CSS @font-face 统一加载，Issue #166）', () => {
    const withFont = {
      assets: [
        {
          id: 'font-noto-sans-sc',
          kind: 'font',
          status: 'approved',
          runtime_paths: [
            'assets/runtime/fonts/noto-sans-sc.woff2',
            'assets/runtime/fonts/noto-sans-sc-latin.woff2',
          ],
        },
        {
          id: 'approved-ground',
          kind: 'image',
          status: 'approved',
          runtime_paths: ['assets/runtime/placeholder/ground-tile.png'],
        },
      ],
    };
    const selection = selectRuntimeAssets(withFont, { mode: 'production' });
    const moduleCode = renderRuntimeAssetsModule(selection);
    expect(moduleCode).not.toContain('noto-sans-sc');
    expect(moduleCode).toContain('assets/runtime/placeholder/ground-tile.png');
    const emitted: { type: string; fileName: string; source: Buffer }[] = [];
    const paths = emitSelectedAssets(selection, process.cwd(), (asset) => emitted.push(asset));
    expect(paths).toEqual(['assets/runtime/placeholder/ground-tile.png']);
    expect(emitted.map((asset) => asset.fileName)).not.toContain(
      'assets/runtime/fonts/noto-sans-sc.woff2',
    );
  });
});
