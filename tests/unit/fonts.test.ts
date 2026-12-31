import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createAtlasManifest } from '../../src/render/atlas.ts';

const root = process.cwd();

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(join(root, path), 'utf8')) as T;
}

interface AssetEntry {
  readonly id: string;
  readonly kind: string;
  readonly source_path: string;
  readonly runtime_paths: readonly string[];
  readonly license: string;
  readonly license_evidence: string;
  readonly status: string;
}

describe('Issue #166 字体落地', () => {
  it('token.css 自托管 Noto Sans/Serif SC 中文 + 拉丁 @font-face，且字体族 token 指向它们', () => {
    const css = readFileSync(join(root, 'src/styles/token.css'), 'utf8');
    expect(css).toContain('@font-face');
    for (const family of ['Noto Sans SC', 'Noto Serif SC']) {
      expect(css).toContain(`font-family: '${family}'`);
    }
    for (const file of [
      'noto-sans-sc.woff2',
      'noto-sans-sc-latin.woff2',
      'noto-serif-sc.woff2',
      'noto-serif-sc-latin.woff2',
    ]) {
      expect(css).toContain(`assets/runtime/fonts/${file}`);
    }
    expect(css).toMatch(/noto-sans-sc-latin\.woff2[\s\S]*?unicode-range:\s*U\+20-7E/);
    expect(css).toMatch(/noto-serif-sc-latin\.woff2[\s\S]*?unicode-range:\s*U\+20-7E/);
    expect(css).toContain("'Noto Sans SC'");
    expect(css).toContain("'Noto Serif SC'");
    expect(css).not.toMatch(/@font-face[\s\S]*?(?:src|url)\([^)]*https?:\/\//);
    expect(css).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
  });

  it('字体文件真实存在且为 WOFF2 二进制（含拉丁/数字子集）', () => {
    for (const path of [
      'assets/runtime/fonts/noto-sans-sc.woff2',
      'assets/runtime/fonts/noto-sans-sc-latin.woff2',
      'assets/runtime/fonts/noto-serif-sc.woff2',
      'assets/runtime/fonts/noto-serif-sc-latin.woff2',
      'assets/source/fonts/noto-sans-sc/noto-sans-sc-chinese-simplified-wght-normal.woff2',
      'assets/source/fonts/noto-sans-sc/noto-sans-sc-latin-wght-normal.woff2',
      'assets/source/fonts/noto-serif-sc/noto-serif-sc-chinese-simplified-wght-normal.woff2',
      'assets/source/fonts/noto-serif-sc/noto-serif-sc-latin-wght-normal.woff2',
    ]) {
      expect(existsSync(join(root, path)), path).toBe(true);
      const header = readFileSync(join(root, path)).subarray(0, 4).toString('ascii');
      expect(header, path).toBe('wOF2');
    }
  });

  it('中文文案不使用自托管字体未覆盖的箭头字符 U+2192', () => {
    const i18n = readFileSync(join(root, 'src/content/i18n/zh-CN.ts'), 'utf8');
    expect(i18n).not.toContain('\u2192');
  });

  it('字体不进入 PixiJS 纹理图集清单', () => {
    const manifest = createAtlasManifest([
      { id: 'font-noto-sans-sc', kind: 'font', paths: ['assets/runtime/fonts/noto-sans-sc.woff2'] },
      {
        id: 'placeholder-building',
        kind: 'image',
        paths: ['assets/runtime/placeholder/building.png'],
      },
    ]);
    expect(manifest.entries.map((entry) => entry.id)).toEqual(['placeholder-building']);
  });

  it('assets.json 登记两条 OFL 字体并指向存在的许可证证据', () => {
    const manifest = readJson<{ assets: AssetEntry[] }>('assets/manifest/assets.json');
    const fonts = manifest.assets.filter((entry) => entry.kind === 'font');
    expect(fonts.map((entry) => entry.id).sort()).toEqual([
      'font-noto-sans-sc',
      'font-noto-serif-sc',
    ]);
    for (const font of fonts) {
      expect(font.status).toBe('approved');
      expect(font.license).toBe('OFL-1.1');
      expect(font.license_evidence).toMatch(
        /^assets\/manifest\/licenses\/noto-(sans|serif)-sc-OFL\.txt$/,
      );
      expect(existsSync(join(root, font.source_path))).toBe(true);
      expect(font.runtime_paths).toHaveLength(2);
      for (const runtimePath of font.runtime_paths) {
        expect(existsSync(join(root, runtimePath)), runtimePath).toBe(true);
      }
      expect(font.runtime_paths.some((path) => path.endsWith('-latin.woff2'))).toBe(true);
      const licenseText = readFileSync(join(root, font.license_evidence), 'utf8');
      expect(licenseText).toContain('SIL Open Font License');
    }
  });
});
