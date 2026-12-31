import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();

const STALL_REASONS = [
  ['no_materials', 'icon-status-no-materials'],
  ['no_road', 'icon-status-no-road'],
  ['no_worker', 'icon-status-no-worker'],
  ['warehouse_full', 'icon-status-warehouse-full'],
  ['no_input', 'icon-status-no-input'],
  ['no_food', 'icon-status-no-food'],
  ['workers_eating', 'icon-status-workers-eating'],
  ['no_equipment', 'icon-status-no-equipment'],
  ['no_recruit', 'icon-status-no-recruit'],
] as const;

describe('Issue #164 建筑状态与停工原因口径', () => {
  it('ART_DIRECTION / construction / UX_CONTROLS 覆盖 9 类 StallReason 与图标', () => {
    for (const doc of ['docs/ART_DIRECTION.md', 'docs/design/systems/construction.md']) {
      const text = readFileSync(join(root, doc), 'utf8');
      for (const [reason] of STALL_REASONS) {
        expect(text, `${doc} -> ${reason}`).toContain(reason);
      }
      expect(text).toContain('damaged');
      expect(text).toContain('haFire');
    }
    const ux = readFileSync(join(root, 'docs/UX_CONTROLS.md'), 'utf8');
    for (const [reason, icon] of STALL_REASONS) {
      expect(ux, `UX_CONTROLS -> ${reason}`).toContain(reason);
      expect(ux, `UX_CONTROLS -> ${icon}`).toContain(icon);
    }
    const icons = readFileSync(join(root, 'mockups/shared/icons.svg'), 'utf8');
    for (const [, icon] of STALL_REASONS) {
      expect(icons).toContain(`id="${icon}"`);
    }
  });

  it('首版 6 基础贴图态与 waiting_materials / complete+stallReason 归属已写入文档', () => {
    const art = readFileSync(join(root, 'docs/ART_DIRECTION.md'), 'utf8');
    const construction = readFileSync(join(root, 'docs/design/systems/construction.md'), 'utf8');
    for (const state of [
      'foundation',
      'waiting_materials',
      'constructing_wood',
      'constructing_stone',
      'complete',
      'stalled',
    ]) {
      expect(art, `ART_DIRECTION -> ${state}`).toContain(state);
      expect(construction, `construction -> ${state}`).toContain(state);
    }
    expect(art).toMatch(/damaged.*不进入首版|不进入首版.*damaged/s);
    expect(construction).toContain('complete + stallReason');
  });

  it('核心 BuildingStatus 仍为 5 值且无 damaged 状态', () => {
    const domain = readFileSync(join(root, 'src/core/domain.ts'), 'utf8');
    const match = domain.match(/export type BuildingStatus =([^;]+);/);
    expect(match).not.toBeNull();
    const values = [...match![1]!.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    expect(values).toEqual([
      'foundation',
      'waiting_materials',
      'constructing',
      'complete',
      'stalled',
    ]);
    expect(values).not.toContain('damaged');
    const reasonsMatch = domain.match(/export type StallReason =([^;]+);/);
    const reasons = [...reasonsMatch![1]!.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    expect(reasons).toEqual(STALL_REASONS.map(([reason]) => reason));
  });

  it('资产计划 F-10/F-18 已决策、damaged/haFire 后续范围不计帧且保留 6 态/6724 帧', () => {
    const plan = JSON.parse(readFileSync(join(root, 'docs/plan/asset-plan.json'), 'utf8')) as {
      assets: unknown[];
      findings: { id: string; status: string }[];
      releaseScope: { status: string; decisions: { id: string; decision: string }[] };
      originalBaseline: {
        lockDecisions: {
          status: string;
          locked: { topic: string; decision: string }[];
          items: string[];
        };
      };
      dimensions: { buildingStates: { id: string; firstRelease: boolean }[] };
      buildingWorkModel: {
        assetId: string;
        frames: { base: number };
        deferredFrames: { damaged: number; fire: number };
      }[];
    };
    const f10 = plan.findings.find((f) => f.id === 'F-10')!;
    const f18 = plan.findings.find((f) => f.id === 'F-18')!;
    expect(f10.status).toMatch(/^已解决/);
    expect(f18.status).toMatch(/^已确认/);
    expect(plan.releaseScope.decisions.find((r) => r.id === 'RS-04')!.decision).toContain(
      '后续范围',
    );
    expect(
      plan.originalBaseline.lockDecisions.locked.some(
        (entry) => entry.topic.includes('#164') && entry.decision.includes('后续范围'),
      ),
    ).toBe(true);
    expect(plan.originalBaseline.lockDecisions.items.some((item) => item.startsWith('#164'))).toBe(
      false,
    );
    expect(plan.releaseScope.status).not.toContain('待 #164');
    expect(plan.dimensions.buildingStates.map((s) => [s.id, s.firstRelease])).toEqual([
      ['foundation', true],
      ['waiting_materials', true],
      ['constructing', true],
      ['complete', true],
      ['stalled', true],
      ['damaged', false],
    ]);
    expect(plan.assets).toHaveLength(236);
    expect(plan.buildingWorkModel).toHaveLength(28);
    for (const model of plan.buildingWorkModel) {
      expect(model.frames.base).toBe(6);
      expect(model.deferredFrames).toMatchObject({ damaged: 1, fire: 8 });
    }
    expect(plan.buildingWorkModel.reduce((sum, model) => sum + model.frames.base, 0)).toBe(168);
    const inventory = readFileSync(join(root, 'docs/plan/assets-inventory.md'), 'utf8');
    expect(inventory).toContain('236');
    expect(inventory).toContain('6724');
  });
});
