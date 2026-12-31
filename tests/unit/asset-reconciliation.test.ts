import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUILDINGS, GOODS, TERRAIN, UNITS } from '../../src/content/index.ts';
import { versus01Map } from '../../src/content/maps/versus-01.ts';
import {
  createWorldEntities,
  createWorldGround,
  type WorldRenderEntity,
} from '../../src/app/world-entities.ts';
import type {
  SnapshotBuilding,
  SnapshotBuildingVisualState,
  SnapshotResourceNode,
  SnapshotResourceStage,
  SnapshotRoad,
  SnapshotRoadStatus,
  SnapshotUnit,
  SnapshotUnitAction,
  WorldSnapshot,
} from '../../src/contracts/snapshot.ts';
import type { ContentId } from '../../src/contracts/ids.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  resourceIconId,
  validateAssetPlan,
  validateAssetPlanFile,
} from '../../tools/validate-asset-plan.mjs';

interface PlanRow {
  id: string;
  contentId?: string | null;
  actions?: Record<string, number>;
  variantAxes?: { name: string; values: string[] }[];
}

interface PlanFile {
  source: { contentCounts: Record<string, number> };
  dimensions: { directions: { values: string[] } };
  assets: PlanRow[];
}

const root = process.cwd();
const plan = JSON.parse(readFileSync(join(root, 'docs/plan/asset-plan.json'), 'utf8')) as PlanFile;

function variantCombinations(row: PlanRow): string[] {
  const axes = row.variantAxes ?? [];
  let combinations: string[] = [''];
  for (const axis of axes) {
    combinations = combinations.flatMap((prefix) =>
      axis.values.map((value) => (prefix === '' ? value : `${prefix}-${value}`)),
    );
  }
  return combinations;
}

function buildPlanAssetIds(planFile: PlanFile): Set<string> {
  const ids = new Set<string>();
  const directions = planFile.dimensions.directions.values;
  for (const row of planFile.assets) {
    if (row.id.startsWith('unit-') && row.actions) {
      for (const action of Object.keys(row.actions)) {
        for (const direction of directions) {
          ids.add(`${row.id}-${action}-${direction}`);
        }
      }
    } else if ((row.variantAxes ?? []).length > 0) {
      for (const combination of variantCombinations(row)) {
        ids.add(`${row.id}-${combination}`);
      }
    } else {
      ids.add(row.id);
    }
  }
  return ids;
}

const validAssetIds = buildPlanAssetIds(plan);
const unitRowByContentId = new Map(
  plan.assets.filter((row) => row.id.startsWith('unit-')).map((row) => [row.contentId, row]),
);

function baseBuilding(
  id: number,
  buildingId: (typeof BUILDINGS)[number]['id'],
  visualState: SnapshotBuildingVisualState,
): SnapshotBuilding {
  return {
    id,
    buildingId,
    handId: LOCAL_PLAYER_HAND_ID,
    x: 0,
    y: 0,
    width: 2,
    height: 2,
    entrance: { x: 0, y: 2 },
    status: 'complete',
    visualState,
    stallReason: null,
    progress: 1,
    requiredTicks: 1,
  };
}

const SNAPSHOT_ACTIONS: readonly SnapshotUnitAction[] = [
  'idle',
  'walk',
  'haul',
  'build',
  'gather',
  'sow',
  'eat',
  'attack',
  'hit',
  'rout',
  'die',
];
const BUILDING_VISUAL_STATES: readonly SnapshotBuildingVisualState[] = [
  'foundation',
  'waiting_materials',
  'constructing_wood',
  'constructing_stone',
  'complete',
  'stalled',
];
const ROAD_STATUSES: readonly SnapshotRoadStatus[] = ['planned', 'under_construction', 'complete'];
const RESOURCE_STAGES: readonly SnapshotResourceStage[] = ['full', 'growing', 'depleted'];

interface UnitCase {
  readonly action: SnapshotUnitAction;
  readonly taskKind: string | null;
  readonly taskPhase: string | null;
  readonly taskGoodId: SnapshotUnit['taskGoodId'];
  readonly carriedGood: SnapshotUnit['carriedGood'];
  readonly carriedQuantity: number;
  readonly label: string;
}

function unitCases(): UnitCase[] {
  const cases: UnitCase[] = SNAPSHOT_ACTIONS.map((action) => ({
    action,
    taskKind:
      action === 'build'
        ? 'build'
        : action === 'gather'
          ? 'gather'
          : action === 'haul'
            ? 'haul'
            : null,
    taskPhase: null,
    taskGoodId: action === 'gather' ? 'base:wheat' : null,
    carriedGood: null,
    carriedQuantity: 0,
    label: `base-${action}`,
  }));
  const extra: readonly Omit<UnitCase, 'label'>[] = [
    {
      action: 'walk',
      taskKind: 'build',
      taskPhase: 'to_site',
      taskGoodId: null,
      carriedGood: null,
      carriedQuantity: 0,
    },
    {
      action: 'build',
      taskKind: 'build',
      taskPhase: 'constructing',
      taskGoodId: null,
      carriedGood: null,
      carriedQuantity: 0,
    },
    {
      action: 'walk',
      taskKind: 'road',
      taskPhase: 'to_site',
      taskGoodId: null,
      carriedGood: null,
      carriedQuantity: 0,
    },
    {
      action: 'build',
      taskKind: 'road',
      taskPhase: 'constructing',
      taskGoodId: null,
      carriedGood: null,
      carriedQuantity: 0,
    },
    {
      action: 'walk',
      taskKind: 'gather',
      taskPhase: 'to_node',
      taskGoodId: null,
      carriedGood: null,
      carriedQuantity: 0,
    },
    {
      action: 'gather',
      taskKind: 'gather',
      taskPhase: 'harvesting',
      taskGoodId: 'base:grapes',
      carriedGood: null,
      carriedQuantity: 0,
    },
    {
      action: 'sow',
      taskKind: 'gather',
      taskPhase: 'sowing',
      taskGoodId: 'base:wheat',
      carriedGood: null,
      carriedQuantity: 0,
    },
    {
      action: 'walk',
      taskKind: 'gather',
      taskPhase: 'to_warehouse',
      taskGoodId: null,
      carriedGood: null,
      carriedQuantity: 0,
    },
    {
      action: 'haul',
      taskKind: 'gather',
      taskPhase: 'to_warehouse',
      taskGoodId: null,
      carriedGood: 'base:stone',
      carriedQuantity: 1,
    },
    {
      action: 'walk',
      taskKind: null,
      taskPhase: null,
      taskGoodId: null,
      carriedGood: 'base:wood',
      carriedQuantity: 1,
    },
    {
      action: 'walk',
      taskKind: null,
      taskPhase: null,
      taskGoodId: null,
      carriedGood: 'base:stone',
      carriedQuantity: 1,
    },
    {
      action: 'walk',
      taskKind: null,
      taskPhase: null,
      taskGoodId: null,
      carriedGood: 'base:fish',
      carriedQuantity: 1,
    },
    {
      action: 'walk',
      taskKind: null,
      taskPhase: null,
      taskGoodId: null,
      carriedGood: 'base:grapes',
      carriedQuantity: 1,
    },
    {
      action: 'haul',
      taskKind: 'haul',
      taskPhase: null,
      taskGoodId: null,
      carriedGood: 'base:wood',
      carriedQuantity: 1,
    },
    {
      action: 'walk',
      taskKind: 'eat',
      taskPhase: 'to_canteen',
      taskGoodId: null,
      carriedGood: null,
      carriedQuantity: 0,
    },
  ];
  return [...cases, ...extra.map((item, index) => ({ ...item, label: `extra-${index}` }))];
}

function buildSnapshot(): WorldSnapshot {
  const roads: SnapshotRoad[] = [];
  for (const status of ROAD_STATUSES) {
    for (let mask = 0; mask < 16; mask += 1) {
      roads.push({
        x: mask,
        y: 0,
        handId: LOCAL_PLAYER_HAND_ID,
        status,
        mask,
        progress: 0,
        requiredTicks: 1,
      });
    }
  }
  const buildings: SnapshotBuilding[] = [];
  let buildingId = 1;
  for (const building of BUILDINGS) {
    for (const visualState of BUILDING_VISUAL_STATES) {
      buildings.push(baseBuilding(buildingId, building.id, visualState));
      buildingId += 1;
    }
  }
  const resourceNodes: SnapshotResourceNode[] = [];
  const resourceGoodIds = [...new Set(versus01Map.resourceNodes.map((node) => node.goodId))];
  let nodeIndex = 0;
  for (const goodId of resourceGoodIds) {
    for (const stage of RESOURCE_STAGES) {
      resourceNodes.push({
        id: `node:${nodeIndex}`,
        x: nodeIndex % 10,
        y: 2,
        goodId,
        remaining: stage === 'full' ? 10 : stage === 'growing' ? 5 : 0,
        max: 10,
        stage,
      });
      nodeIndex += 1;
    }
  }
  const units: SnapshotUnit[] = [];
  let unitId = 1;
  const directions = plan.dimensions.directions.values as SnapshotUnit['direction'][];
  for (const unit of UNITS) {
    for (const direction of directions) {
      for (const testCase of unitCases()) {
        units.push({
          id: unitId,
          unitId: unit.id,
          handId: LOCAL_PLAYER_HAND_ID,
          x: unitId % 20,
          y: unitId % 12,
          status: 'idle',
          action: testCase.action,
          direction,
          carriedGood: testCase.carriedGood,
          carriedQuantity: testCase.carriedQuantity,
          equipmentId: null,
          taskKind: testCase.taskKind,
          taskPhase: testCase.taskPhase,
          taskGoodId: testCase.taskGoodId,
          squadId: null,
        });
        unitId += 1;
      }
    }
  }
  const tiles: ContentId[] = [];
  for (let index = 0; index < 240; index += 1) {
    tiles.push(TERRAIN[index % TERRAIN.length]!.id);
  }
  return {
    tick: 1,
    seed: 1,
    mapId: 'versus-01',
    contentVersion: 'base-0.1.0',
    hands: [],
    cheatModeEnabled: false,
    stateHash: 'test',
    enabledSlots: [],
    pendingCommands: 0,
    stock: [],
    alerts: [],
    events: [],
    mode: null,
    world: {
      width: 20,
      height: 12,
      tiles,
      visibility: Array.from({ length: 240 }, () => 'visible'),
      roads,
      buildings,
      units,
      resourceNodes,
      squads: [],
    },
  };
}

describe('Issue #190 资产计划与实体映射自动对账', () => {
  it('validateAssetPlanFile 通过真实内容/计划/图标并输出可定位的缺失/多余清单', () => {
    expect(validateAssetPlanFile(root)).toEqual([]);
    const iconsSvg = readFileSync(join(root, 'mockups/shared/icons.svg'), 'utf8');
    const missingRowPlan = structuredClone(plan);
    missingRowPlan.assets = missingRowPlan.assets.filter((row) => row.id !== 'resource-grapes');
    const missingRowFailures = validateAssetPlan({ plan: missingRowPlan, iconsSvg });
    expect(missingRowFailures.join('\n')).toContain('resource-*');
    expect(missingRowFailures.join('\n')).toContain('base:grapes');

    const extraRowPlan = structuredClone(plan);
    extraRowPlan.assets.push({
      ...missingRowPlan.assets.find((row) => row.id === 'resource-coal')!,
      id: 'resource-ghost',
      contentId: 'base:ghost',
    });
    const extraFailures = validateAssetPlan({ plan: extraRowPlan, iconsSvg });
    expect(extraFailures.join('\n')).toContain('base:ghost');

    const countPlan = structuredClone(plan);
    countPlan.source.contentCounts.resourceNodes = 6;
    expect(validateAssetPlan({ plan: countPlan, iconsSvg }).join('\n')).toContain(
      'source.contentCounts.resourceNodes',
    );

    const missingIconFailures = validateAssetPlan({
      plan,
      iconsSvg: iconsSvg.replace('id="icon-resource-fish"', 'id="icon-resource-removed"'),
    });
    expect(missingIconFailures.join('\n')).toContain('icon-resource-fish');
    expect(missingIconFailures.join('\n')).toContain('icon-resource-removed');

    const expectedResourceIcons = [
      ...new Set(versus01Map.resourceNodes.map((node) => resourceIconId(node.goodId))),
    ].sort();
    expect(expectedResourceIcons).toEqual([
      'icon-resource-coal',
      'icon-resource-fish',
      'icon-resource-gold-ore',
      'icon-resource-grapes',
      'icon-resource-iron-ore',
      'icon-resource-stone',
      'icon-resource-wheat',
      'icon-resource-wood',
    ]);
  });

  it('validateAssetPlan 检测重复计划行 ID 与重复资源/图标 contentId', () => {
    const iconsSvg = readFileSync(join(root, 'mockups/shared/icons.svg'), 'utf8');
    const duplicateRowPlan = structuredClone(plan);
    const coalRow = duplicateRowPlan.assets.find((row) => row.id === 'resource-coal')!;
    duplicateRowPlan.assets.push({ ...coalRow });
    expect(validateAssetPlan({ plan: duplicateRowPlan, iconsSvg }).join('\n')).toContain(
      '重复行: resource-coal ×2',
    );

    const duplicateIconPlan = structuredClone(plan);
    const coalIconRow = duplicateIconPlan.assets.find((row) => row.id === 'icon-resource-coal')!;
    duplicateIconPlan.assets.push({ ...coalIconRow });
    expect(validateAssetPlan({ plan: duplicateIconPlan, iconsSvg }).join('\n')).toContain(
      '重复行: icon-resource-coal ×2',
    );

    const duplicateContentPlan = structuredClone(plan);
    const iconRow = duplicateContentPlan.assets.find((row) => row.id === 'icon-resource-coal')!;
    duplicateContentPlan.assets.push({ ...iconRow, id: 'icon-resource-coal-clone' });
    const contentFailures = validateAssetPlan({
      plan: duplicateContentPlan,
      iconsSvg,
    }).join('\n');
    expect(contentFailures).toContain('资源图标计划行 contentId 重复: base:coal ×2');
  });

  it('计划变体值不重复行 slug 前缀，地形 assetId 使用规范命名', () => {
    for (const row of plan.assets) {
      const slug = row.id.replace(/^[a-z]+-/, '');
      for (const axis of row.variantAxes ?? []) {
        for (const value of axis.values) {
          expect(
            value === row.id || value.startsWith(`${row.id}-`) || value.startsWith(`${slug}-`),
            `${row.id} 变体 ${axis.name}=${value} 重复行 slug 前缀`,
          ).toBe(false);
        }
      }
    }
    const snapshot = buildSnapshot();
    const groundIds = [
      ...new Set(createWorldGround(snapshot).map((entity) => entity.assetId)),
    ].sort();
    expect(groundIds).toEqual([
      'terrain-forest-a',
      'terrain-forest-b',
      'terrain-grass-a',
      'terrain-grass-b',
      'terrain-grass-c',
      'terrain-grass-d',
      'terrain-rock-a',
      'terrain-rock-b',
      'terrain-water',
    ]);
  });

  it('枚举全部职业/动作/方向、建筑状态与叠加、道路掩码、资源三态与地形生成的 assetId 均命中计划', () => {
    const snapshot = buildSnapshot();
    const entities = createWorldEntities(snapshot);
    const ground = createWorldGround(snapshot);
    expect(entities.length).toBeGreaterThan(0);
    expect(ground.length).toBe(240);
    const unknown = new Map<string, string[]>();
    const inspect = (entity: { assetId?: string; id: string }) => {
      if (entity.assetId === undefined) return;
      if (validAssetIds.has(entity.assetId)) return;
      const list = unknown.get(entity.assetId) ?? [];
      list.push(entity.id);
      unknown.set(entity.assetId, list);
    };
    for (const entity of entities) inspect(entity);
    for (const entity of ground) inspect(entity);
    expect(
      [...unknown.entries()].map(([assetId, ids]) => `${assetId} <- ${ids.slice(0, 3).join(',')}`),
    ).toEqual([]);

    // 单位动作必须落在对应职业的计划动作集内，防止 miner 等跨动作集映射漂移。
    const unitEntities = entities.filter(
      (entity): entity is WorldRenderEntity & { action: string; direction: string } =>
        entity.kind === 'unit',
    );
    expect(unitEntities.length).toBeGreaterThan(0);
    for (const entity of unitEntities) {
      const row = unitRowByContentId.get(entity.contentId!);
      expect(row, entity.contentId).toBeDefined();
      expect(
        Object.hasOwn(row!.actions ?? {}, entity.action),
        `${entity.contentId} 动作 ${entity.action} 不在计划动作集`,
      ).toBe(true);
      expect(plan.dimensions.directions.values).toContain(entity.direction);
    }
    // 关键缺口回归：builder 不再生成 walk_tool、石匠/渔夫携货 walk_tool、矿工使用 miner 动作集。
    const builderEntity = unitEntities.find(
      (entity) => entity.contentId === 'base:builder' && entity.action === 'walk',
    );
    expect(builderEntity?.assetId).not.toContain('walk_tool');
    const stonemason = unitEntities
      .filter((entity) => entity.contentId === 'base:stonemason')
      .map((entity) => entity.action);
    expect(stonemason.every((action) => !action.startsWith('walk_booty'))).toBe(true);
    expect(stonemason).toContain('walk_tool');
    const minerActions = new Set(
      unitEntities
        .filter((entity) => entity.contentId === 'base:miner')
        .map((entity) => entity.action),
    );
    expect(minerActions.has('work')).toBe(true);
    expect(minerActions.has('walk_tool')).toBe(true);
    expect(minerActions.has('walk_booty2')).toBe(true);
    expect(minerActions.has('attack')).toBe(false);
  });

  it('计划中全部资源行与图标行内容键与地图一致，货物精灵 ID 均存在', () => {
    const resourceGoodIds = new Set(versus01Map.resourceNodes.map((node) => node.goodId));
    for (const goodId of resourceGoodIds) {
      expect(
        plan.assets.some(
          (row) => row.id === `resource-${resourceIconId(goodId).replace('icon-resource-', '')}`,
        ),
        goodId,
      ).toBe(true);
    }
    const snapshot = buildSnapshot();
    for (const good of GOODS) {
      const entityAssetId = `good-${good.id.replace(/^[^:]+:/, '').replace(/_/g, '-')}`;
      expect(validAssetIds.has(entityAssetId), entityAssetId).toBe(true);
    }
    const ground = createWorldGround(snapshot);
    expect(ground.every((entity) => entity.assetId?.startsWith('terrain-'))).toBe(true);
  });
});
