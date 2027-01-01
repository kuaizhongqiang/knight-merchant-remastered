import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { selectRuntimeAssets } from '../../tools/select-runtime-assets.mjs';

const root = process.cwd();
const readJson = <T>(path: string): T => JSON.parse(readFileSync(join(root, path), 'utf8')) as T;

interface PlanAsset {
  id: string;
  family: string;
  contentId?: string | null;
  overlayType?: string;
  anchor?: { x: number; y: number; status: string };
  frameSize?: { width: number; height: number };
  hangPoints?: { name: string; x: number; y: number; status: string }[];
  outputAnchorOverrides?: Record<string, { x: number; y: number; status: string }>;
  pending?: string[];
  notes?: string;
  referenceFootprint?: {
    width: number;
    height: number;
    occupiedCells: number;
    cells: number[][];
    doorCell: number[] | null;
    canvas: number[];
    anchorNorm: number[];
    entranceNorm: number[];
    signNorm: number[];
  };
}

interface ManifestEntry {
  id: string;
  source_path: string;
  runtime_paths: string[];
  license_evidence: string;
  status: string;
  stage?: string;
}

const plan = readJson<{
  assets: PlanAsset[];
  findings: { id: string; status: string; detail: string }[];
}>('docs/plan/asset-plan.json');
const byId = new Map(plan.assets.map((asset) => [asset.id, asset]));

describe('M8-02-0 复审补充参考包（#202–#207）', () => {
  it('28 栋建筑有 KMR 占格参考、画布与锚点回写，运行时 2×2 占位仍在注释中说明', () => {
    const buildings = plan.assets.filter(
      (asset) => asset.family === 'buildings' && !asset.overlayType && asset.referenceFootprint,
    );
    expect(buildings).toHaveLength(28);
    for (const building of buildings) {
      const fp = building.referenceFootprint!;
      expect(fp.cells.flat().filter((value) => value !== 0).length).toBe(fp.occupiedCells);
      expect(fp.canvas[0]).toBeGreaterThanOrEqual(512);
      expect(building.anchor?.status).toContain('已校准（#202）');
      expect(building.pending ?? []).not.toContain('待样张校准');
      expect(building.notes).toContain('参考包 #202 已核定占格');
    }
    const warehouse = byId.get('building-warehouse')!.referenceFootprint!;
    expect([warehouse.width, warehouse.height, warehouse.occupiedCells]).toEqual([3, 3, 9]);
    expect(warehouse.doorCell).toEqual([1, 2]);
    expect(warehouse.entranceNorm).toEqual([0.25, 0.75]);
    expect(byId.get('building-farm')!.frameSize).toEqual({ width: 896, height: 896 });
    const farm = byId.get('building-farm')!.referenceFootprint!;
    expect([farm.width, farm.height, farm.occupiedCells]).toEqual([4, 3, 12]);
    expect(farm.entranceNorm).toEqual([0.1429, 0.6964]);
    const barracks = byId.get('building-barracks')!.referenceFootprint!;
    expect([barracks.width, barracks.height, barracks.occupiedCells]).toEqual([4, 4, 16]);
    const goldMine = byId.get('building-gold-mine')!.referenceFootprint!;
    expect([goldMine.width, goldMine.height, goldMine.occupiedCells]).toEqual([2, 1, 2]);
  });

  it('25 个单位全部有校准锚点/挂点，骑乘单位使用 256×384 画布', () => {
    const units = plan.assets.filter((asset) => asset.id.startsWith('unit-'));
    expect(units).toHaveLength(25);
    for (const unit of units) {
      expect(unit.anchor?.status).toContain('已校准（#204）');
      expect(unit.hangPoints?.find((point) => point.name === 'carry')?.status).toContain(
        '已校准（#204）',
      );
      expect(unit.hangPoints?.find((point) => point.name === 'head')?.status).toContain(
        '已校准（#204）',
      );
      expect(unit.pending ?? []).not.toContain('待样张校准');
    }
    for (const id of ['unit-knight', 'unit-scout']) {
      const unit = byId.get(id)!;
      expect(unit.frameSize).toEqual({ width: 256, height: 384 });
      expect(unit.anchor).toMatchObject({ x: 0.5, y: 0.921875 });
      expect(unit.hangPoints?.find((point) => point.name === 'carry')).toMatchObject({
        x: 0.5,
        y: 0.2932,
      });
    }
    for (const id of [
      'unit-carrier',
      'unit-builder',
      'unit-soldier',
      'unit-farmer',
      'unit-archer',
    ]) {
      const unit = byId.get(id)!;
      expect(unit.frameSize).toEqual({ width: 192, height: 256 });
      expect(unit.anchor).toMatchObject({ x: 0.5, y: 0.921875 });
    }
  });

  it('地形/道路、8 资源点、30 货物锚点与 F-11/F-20 说明已回写', () => {
    for (const id of [
      'terrain-grass',
      'terrain-rock',
      'terrain-water',
      'terrain-forest',
      'road-complete',
      'road-constructing',
      'road-planned',
    ]) {
      expect(byId.get(id)?.anchor?.status).toContain('已校准（#205）');
      expect(byId.get(id)?.pending ?? []).not.toContain('待样张校准');
    }
    const resources = plan.assets.filter((asset) => asset.id.startsWith('resource-'));
    expect(resources).toHaveLength(8);
    for (const resource of resources) {
      expect(resource.anchor).toMatchObject({ x: 0.5, y: 0.9 });
      expect(resource.anchor?.status).toContain('已校准（#206）');
      expect(resource.hangPoints?.find((point) => point.name === 'harvest')).toMatchObject({
        x: 0.5,
        y: 0.72,
        status: '已校准（#206）',
      });
    }
    const goods = plan.assets.filter((asset) => asset.family === 'goods');
    expect(goods).toHaveLength(30);
    for (const good of goods) {
      expect(good.anchor).toMatchObject({ x: 0.45, y: 0.82 });
      expect(good.anchor?.status).toContain('已校准（#207）');
      expect(good.outputAnchorOverrides?.['ui-icon']).toMatchObject({ x: 0.5, y: 0.5 });
      expect(good.outputAnchorOverrides?.['ui-icon']?.status).toContain('已校准（#207）');
    }
    const f11 = plan.findings.find((finding) => finding.id === 'F-11')!;
    expect(f11.status).toContain('#205');
    expect(f11.detail).toContain('麦田');
    const f20 = plan.findings.find((finding) => finding.id === 'F-20')!;
    expect(f20.detail).toContain('#207');
    expect(plan.assets).toHaveLength(236);
  });

  it('art-pipeline 记录 §4.2–§4.7 可核验数字与过程文件', () => {
    const doc = readFileSync(join(root, 'docs/plan/art-pipeline.md'), 'utf8');
    for (const needle of [
      '### 4.2',
      '### 4.3',
      '### 4.4',
      '### 4.5',
      '### 4.6',
      '### 4.7',
      'KMR `HOUSE_DAT_X[*].PlanYX`',
      '768×768',
      '1024×1024',
      '13 张原创',
      'style-exploration.blend',
      '256×384',
      '16 个 4 向掩码',
      '8 类资源点×3 态',
      '30/30 货物',
      'reference-goods-world-sheet.png',
      'reference-resources-minerals.png',
      'reference-buildings-catalog.png',
    ]) {
      expect(doc, `art-pipeline.md -> ${needle}`).toContain(needle);
    }
  });

  it('过程资产文件存在、测量 JSON 完整、贴图与 .blend 实体存在并登记为非运行时', () => {
    const files = [
      'assets/source/reference/reference_common.py',
      'assets/source/reference/buildings/buildings-blockout.blend',
      'assets/source/reference/buildings/generate-buildings-blockout.py',
      'assets/source/reference/buildings/reference-buildings-topdown.png',
      'assets/source/reference/buildings/reference-buildings-catalog.png',
      'assets/source/reference/buildings/reference-buildings-scene-50.png',
      'assets/source/reference/buildings/reference-buildings-scene-100.png',
      'assets/source/reference/buildings/reference-buildings-scene-200.png',
      'assets/source/reference/style-exploration/style-exploration.blend',
      'assets/source/reference/style-exploration/style-exploration-B.blend',
      'assets/source/reference/style-exploration/generate-style-exploration.py',
      'assets/source/reference/style-exploration/generate-style-textures.mjs',
      'assets/source/reference/style-exploration/style-A-50.png',
      'assets/source/reference/style-exploration/style-A-100.png',
      'assets/source/reference/style-exploration/style-A-200.png',
      'assets/source/reference/style-exploration/style-B-50.png',
      'assets/source/reference/style-exploration/style-B-100.png',
      'assets/source/reference/style-exploration/style-B-200.png',
      'assets/source/reference/style-exploration/style-swatches-A.png',
      'assets/source/reference/style-exploration/style-swatches-B.png',
      'assets/source/reference/style-exploration/style-lineart-A.png',
      'assets/source/reference/characters/characters-blockout.blend',
      'assets/source/reference/characters/generate-characters-blockout.py',
      'assets/source/reference/characters/reference-characters-lineup.png',
      'assets/source/reference/characters/reference-characters-three-view-front-S.png',
      'assets/source/reference/characters/reference-characters-three-view-side-E.png',
      'assets/source/reference/characters/reference-characters-three-view-back-N.png',
      'assets/source/reference/characters/reference-characters-all-scene-50.png',
      'assets/source/reference/characters/reference-characters-all-scene-100.png',
      'assets/source/reference/characters/reference-characters-all-scene-200.png',
      'assets/source/reference/terrain/terrain-blockout.blend',
      'assets/source/reference/terrain/generate-terrain-blockout.py',
      'assets/source/reference/terrain/reference-terrain-variants.png',
      'assets/source/reference/terrain/reference-terrain-roads.png',
      'assets/source/reference/terrain/reference-terrain-scene-50.png',
      'assets/source/reference/terrain/reference-terrain-scene-100.png',
      'assets/source/reference/terrain/reference-terrain-scene-200.png',
      'assets/source/reference/resources/resources-blockout.blend',
      'assets/source/reference/resources/generate-resources-blockout.py',
      'assets/source/reference/resources/reference-resources-sheet.png',
      'assets/source/reference/resources/reference-resources-minerals.png',
      'assets/source/reference/resources/reference-resources-topdown.png',
      'assets/source/reference/resources/reference-resources-scene-50.png',
      'assets/source/reference/resources/reference-resources-scene-100.png',
      'assets/source/reference/resources/reference-resources-scene-200.png',
      'assets/source/reference/goods/goods-blockout.blend',
      'assets/source/reference/goods/generate-goods-blockout.py',
      'assets/source/reference/goods/reference-goods-world-sheet.png',
      'assets/source/reference/goods/reference-goods-piles-sheet.png',
      'assets/source/reference/goods/reference-goods-carry-sheet.png',
      'assets/source/reference/goods/reference-goods-scene-50.png',
      'assets/source/reference/goods/reference-goods-scene-100.png',
      'assets/source/reference/goods/reference-goods-scene-200.png',
    ];
    for (const file of files) {
      expect(existsSync(join(root, file)), file).toBe(true);
    }
    for (let i = 1; i <= 5; i += 1) {
      expect(
        existsSync(
          join(root, `assets/source/reference/characters/reference-characters-8dir-${i}.png`),
        ),
      ).toBe(true);
    }
    const textures = [
      'paper',
      'wood',
      'plaster',
      'roof_tiles',
      'thatch',
      'stone',
      'grass',
      'soil',
      'water',
      'metal',
      'gold',
      'cloth',
      'ink_hatch',
    ];
    for (const texture of textures) {
      const file = `assets/source/reference/style-exploration/textures/${texture}.png`;
      expect(existsSync(join(root, file)), file).toBe(true);
      expect(readFileSync(join(root, file)).length, file).toBeGreaterThan(1000);
    }
    const style = readJson<{
      variants: { variant: string; materials_with_nodes: number; textures: string[] }[];
    }>('assets/source/reference/style-exploration/style-exploration-measurements.json');
    expect(style.variants.map((variant) => variant.variant)).toEqual(['A', 'B']);
    for (const variant of style.variants) {
      expect(variant.materials_with_nodes).toBeGreaterThanOrEqual(10);
      expect(variant.textures).toHaveLength(13);
    }
    expect(
      readJson<{ footprints: Record<string, unknown> }>(
        'assets/source/reference/buildings/buildings-measurements.json',
      ).footprints,
    ).toBeDefined();
    expect(
      Object.keys(
        readJson<{ footprints: Record<string, unknown> }>(
          'assets/source/reference/buildings/buildings-measurements.json',
        ).footprints,
      ),
    ).toHaveLength(28);
    expect(
      readJson<{ units: unknown[] }>(
        'assets/source/reference/characters/characters-measurements.json',
      ).units,
    ).toHaveLength(25);
    expect(
      readJson<{ resources: unknown[] }>(
        'assets/source/reference/resources/resources-measurements.json',
      ).resources,
    ).toHaveLength(8);
    expect(
      readJson<{ goods: unknown[] }>('assets/source/reference/goods/goods-measurements.json').goods,
    ).toHaveLength(30);

    const manifest = readJson<{ assets: ManifestEntry[] }>('assets/manifest/assets.json');
    const entries = manifest.assets.filter((entry) => entry.id.startsWith('reference-'));
    for (const entry of entries) {
      expect(entry.status, entry.id).toBe('planned');
      expect(entry.stage, entry.id).toBe('sample');
      expect(existsSync(join(root, entry.source_path)), `${entry.id} source`).toBe(true);
      expect(existsSync(join(root, entry.license_evidence)), `${entry.id} license`).toBe(true);
      for (const path of entry.runtime_paths) {
        expect(existsSync(join(root, path)), `${entry.id} -> ${path}`).toBe(true);
      }
    }
    for (const mode of ['production', 'development'] as const) {
      const selection = selectRuntimeAssets(manifest, { mode });
      expect(selection.entries.filter((entry) => entry.id.startsWith('reference-'))).toEqual([]);
    }
  });
});
