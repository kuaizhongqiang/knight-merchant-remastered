import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { selectRuntimeAssets } from '../../tools/select-runtime-assets.mjs';

const root = process.cwd();
const readJson = <T>(path: string): T => JSON.parse(readFileSync(join(root, path), 'utf8')) as T;

interface Anchor {
  x: number;
  y: number;
  label: string;
  status: string;
}

interface PlanAsset {
  id: string;
  anchor?: Anchor;
  hangPoints?: Anchor[];
  pending?: string[];
}

interface PlanFile {
  assets: PlanAsset[];
}

interface ManifestEntry {
  id: string;
  kind: string;
  source_path: string;
  runtime_paths: string[];
  license_evidence: string;
  ai_assisted: boolean;
  status: string;
  stage?: string;
}

interface ManifestFile {
  assets: ManifestEntry[];
}

const plan = readJson<PlanFile>('docs/plan/asset-plan.json');
const assetById = new Map(plan.assets.map((asset) => [asset.id, asset]));

const HANG_POINT_LABEL: Record<string, string> = {
  entrance: '入口',
  sign: '状态/队伍标识',
  carry: '背负/手持',
  head: '头顶',
};

function expectCalibratedAnchor(
  assetId: string,
  field: 'anchor' | 'hangPoint',
  name: string | null,
  x: number,
  y: number,
): void {
  const asset = assetById.get(assetId);
  expect(asset, assetId).toBeDefined();
  const anchor =
    field === 'anchor'
      ? asset!.anchor
      : asset!.hangPoints?.find((point) =>
          point.label.includes(HANG_POINT_LABEL[name ?? ''] ?? name ?? ''),
        );
  expect(anchor, `${assetId} ${field}${name ? ` ${name}` : ''}`).toBeDefined();
  expect(anchor!.x).toBeCloseTo(x, 4);
  expect(anchor!.y).toBeCloseTo(y, 4);
  expect(anchor!.status).toContain('已校准');
}

describe('Issue #193 M8-02-0 等距比例标定回写', () => {
  it('已标定的建筑/角色/地块锚点与挂点写回 asset-plan 并标明已校准', () => {
    for (const assetId of ['building-warehouse', 'building-farm']) {
      expectCalibratedAnchor(assetId, 'anchor', null, 0.5, 0.875);
    }
    expectCalibratedAnchor('building-warehouse', 'hangPoint', 'entrance', 0.25, 0.75);
    expectCalibratedAnchor('building-warehouse', 'hangPoint', 'sign', 0.5, 0.1219);
    expectCalibratedAnchor('building-farm', 'hangPoint', 'entrance', 0.1429, 0.6964);
    expectCalibratedAnchor('building-farm', 'hangPoint', 'sign', 0.5, 0.2812);

    for (const assetId of ['unit-carrier', 'unit-builder', 'unit-soldier']) {
      expectCalibratedAnchor(assetId, 'anchor', null, 0.5, 0.921875);
      expectCalibratedAnchor(assetId, 'hangPoint', 'carry', 0.5, 0.481);
      expectCalibratedAnchor(assetId, 'hangPoint', 'head', 0.5, 0.1875);
    }

    for (const assetId of ['terrain-grass', 'road-complete']) {
      expectCalibratedAnchor(assetId, 'anchor', null, 0.5, 0.5);
    }
  });

  it('已标定行移除待样张校准；未标定行仍保留待校准与待样张校准', () => {
    for (const assetId of [
      'building-warehouse',
      'building-farm',
      'unit-carrier',
      'unit-builder',
      'unit-soldier',
      'terrain-grass',
      'road-complete',
    ]) {
      const pending = assetById.get(assetId)?.pending ?? [];
      expect(pending, assetId).not.toContain('待样张校准');
    }
    const overlay = assetById.get('building-warehouse-fx');
    expect(overlay?.anchor?.status).toBe('待校准');
    expect(overlay?.pending).toContain('待样张校准');
    const farmOverlay = assetById.get('building-farm-fx');
    expect(farmOverlay?.anchor?.status).toBe('待校准');
    expect(farmOverlay?.pending).toContain('待样张校准');
  });

  it('art-pipeline 记录 Blender 版本、用法、可核验尺寸与光照/阴影参数', () => {
    const doc = readFileSync(join(root, 'docs/plan/art-pipeline.md'), 'utf8');
    for (const needle of [
      'generate-scene-blockout.py',
      'Blender 5.3.1',
      'scene-blockout.blend',
      '256×128',
      '128×64',
      '512×512',
      '192×256',
      '0.125',
      '0.6875',
      '0.5',
      '0.875',
      '0.921875',
      '0.4810',
      '0.1875',
      '0.1061',
      '0.1612',
      '1.23',
      '1.12',
      '45°',
      '正交',
      '阴影',
      'assets/source/reference',
    ]) {
      expect(doc, `art-pipeline.md -> ${needle}`).toContain(needle);
    }
  });

  it('灰盒源文件与参考图真实存在并已登记，参考图不进入运行时资产清单', () => {
    const referenceFiles = [
      'assets/source/reference/scene-blockout.blend',
      'assets/source/reference/reference-topdown.png',
      'assets/source/reference/reference-characters-8dir.png',
      'assets/source/reference/reference-characters-three-view.png',
      'assets/source/reference/reference-scene-50.png',
      'assets/source/reference/reference-scene-100.png',
      'assets/source/reference/reference-scene-200.png',
    ];
    for (const file of referenceFiles) {
      const fullPath = join(root, file);
      expect(existsSync(fullPath), file).toBe(true);
      expect(statSync(fullPath).size, file).toBeGreaterThan(1024);
    }

    const manifest = readJson<ManifestFile>('assets/manifest/assets.json');
    const entries = manifest.assets.filter((entry) => entry.id.startsWith('reference-'));
    expect(entries.length).toBeGreaterThanOrEqual(2);
    const registeredPaths = new Set(entries.flatMap((entry) => entry.runtime_paths));
    for (const file of referenceFiles) {
      expect(registeredPaths.has(file), file).toBe(true);
    }
    for (const entry of entries) {
      expect(entry.status).toBe('planned');
      expect(entry.stage).toBe('sample');
      expect(entry.ai_assisted).toBe(false);
      expect(existsSync(join(root, entry.license_evidence)), entry.license_evidence).toBe(true);
    }

    for (const mode of ['production', 'development'] as const) {
      const selection = selectRuntimeAssets(manifest, { mode });
      for (const entry of entries) {
        expect(
          selection.entries.map((item) => item.id),
          `${mode}`,
        ).not.toContain(entry.id);
      }
    }
    const script = readFileSync(
      join(root, 'assets/source/reference/generate-scene-blockout.py'),
      'utf8',
    );
    expect(script).toContain('5.3.1');
    expect(script).toContain('--out');
    expect(script).toContain('factory-startup');
  });
});
