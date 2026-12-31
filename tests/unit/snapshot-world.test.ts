import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID, AI_HAND_ID } from '../../src/contracts/world.ts';
import { createBootstrap } from '../../src/app/bootstrap.ts';
import { createWorldEntities, createWorldFog } from '../../src/app/world-entities.ts';
import { buildSnapshot } from '../../src/core/snapshot.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { formSquad } from '../../src/core/military/squad.ts';
import type { BuildingState, BuildingStatus, StallReason } from '../../src/core/domain.ts';
import type { ContentId } from '../../src/contracts/ids.ts';
import {
  addCompleteBuilding,
  createSettlementWithUnits,
  createTestGameData,
  createTestSimulation,
} from '../helpers/game.ts';

const data = createTestGameData();

function withBuildingPatch(
  world: ReturnType<typeof createSettlementWithUnits>,
  id: number,
  patch: Partial<BuildingState>,
) {
  return {
    ...world,
    domain: {
      ...world.domain!,
      buildings: world.domain!.buildings.map((building) =>
        building.id === id ? { ...building, ...patch } : building,
      ),
    },
  };
}

function addBuildingState(
  world: ReturnType<typeof createSettlementWithUnits>,
  buildingId: ContentId,
  status: BuildingStatus,
  patch: Partial<BuildingState> = {},
) {
  const added = addCompleteBuilding(world, buildingId, 4, 2, data, patch);
  const addedId = added.nextEntityId - 1;
  return withBuildingPatch(added, addedId, { status, ...patch });
}

describe('Issue #162 只读快照暴露权威世界视图', () => {
  it('bootstrap 快照暴露本地玩家可见的地图/道路/建筑/单位/资源点/可见性', () => {
    const app = createBootstrap({ storage: null });
    const snapshot = app.snapshot();
    const world = snapshot.world;
    expect(world).not.toBeNull();
    expect(world!.width).toBe(20);
    expect(world!.height).toBe(12);
    expect(world!.tiles).toHaveLength(240);
    expect(world!.visibility).toHaveLength(240);
    expect(world!.visibility).toContain('visible');
    expect(world!.visibility).toContain('unexplored');
    expect(
      world!.visibility.every((cell) => ['visible', 'explored', 'unexplored'].includes(cell)),
    ).toBe(true);
    expect(world!.roads.length).toBeGreaterThan(0);
    for (const road of world!.roads) {
      expect(road.mask).toBeGreaterThanOrEqual(0);
      expect(road.mask).toBeLessThanOrEqual(15);
      expect(['planned', 'under_construction', 'complete']).toContain(road.status);
    }
    expect(world!.buildings.length).toBeGreaterThan(0);
    for (const building of world!.buildings) {
      expect(building.handId).toBe(LOCAL_PLAYER_HAND_ID);
    }
    expect(world!.buildings.every((building) => building.visualState === 'complete')).toBe(true);
    expect(world!.units.length).toBeGreaterThan(0);
    for (const unit of world!.units) {
      expect(unit.direction).toMatch(/^(N|NE|E|SE|S|SW|W|NW)$/);
      expect(unit.action).toBeTruthy();
    }
    expect(world!.resourceNodes.length).toBeGreaterThan(0);
    expect(world!.resourceNodes.every((node) => node.stage === 'full')).toBe(true);
    // AI 基地在未探索区域，不应泄露进本地玩家快照。
    expect(world!.buildings.some((building) => building.handId === AI_HAND_ID)).toBe(false);
    app.dispose();
  });

  it('世界状态变化后只读快照随之更新（道路命令/移动方向/受击/动作）', () => {
    const app = createBootstrap({ storage: null });
    expect(app.snapshot().world!.roads.some((road) => road.x === 9 && road.y === 4)).toBe(false);
    app.setSpeed(1);
    app.placeRoad(9, 4);
    app.advance(100);
    const world = app.snapshot().world!;
    const planned = world.roads.find((road) => road.x === 9 && road.y === 4);
    expect(planned).toBeDefined();
    expect(planned!.status).not.toBeUndefined();
    expect(planned!.mask).toBeGreaterThanOrEqual(0);
    app.dispose();
  });

  it('建筑 6 个首版基础贴图态按核心状态/progress 映射，9 类停工原因不外泄', () => {
    let world = createSettlementWithUnits();
    world = addBuildingState(world, 'base:sawmill', 'foundation', { progress: 0 });
    world = addBuildingState(world, 'base:mill', 'waiting_materials', {
      progress: 0,
      stallReason: 'no_materials',
    });
    world = addBuildingState(world, 'base:bakery', 'constructing', {
      progress: 2,
      requiredTicks: 10,
    });
    world = addBuildingState(world, 'base:mint', 'constructing', {
      progress: 7,
      requiredTicks: 10,
    });
    const stalled = addCompleteBuilding(world, 'base:school', 4, 4, data, {
      stallReason: 'no_input' as StallReason,
    });
    world = stalled;
    const snapshot = buildSnapshot(createTestSimulation({ domain: world.domain! }));
    const states = new Set(snapshot.world!.buildings.map((building) => building.visualState));
    expect(states).toEqual(
      new Set([
        'foundation',
        'waiting_materials',
        'constructing_wood',
        'constructing_stone',
        'complete',
        'stalled',
      ]),
    );
    expect(
      snapshot.world!.buildings.find((building) => building.stallReason === 'no_input')
        ?.visualState,
    ).toBe('stalled');
  });

  it('资源点三态、单位方向/动作与受击/溃退可观察状态进入快照', () => {
    let world = createSettlementWithUnits();
    world = {
      ...world,
      domain: {
        ...world.domain!,
        map: {
          ...world.domain!.map,
          visibility: world.domain!.map.visibility.map((entry) =>
            entry.handId === LOCAL_PLAYER_HAND_ID
              ? { ...entry, cells: entry.cells.map(() => 2 as const) }
              : entry,
          ),
          resourceNodes: world.domain!.map.resourceNodes.map((node, index) =>
            index === 0
              ? { ...node, remaining: 0 }
              : index === 1
                ? { ...node, remaining: 5, max: 20 }
                : node,
          ),
        },
        units: [
          ...world.domain!.units,
          {
            ...createUnit(90, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4),
            path: [
              { x: 2, y: 4 },
              { x: 3, y: 4 },
            ],
            pathIndex: 0,
            status: 'moving',
            lastHitTick: 4,
          },
          {
            ...createUnit(91, 'base:carrier', LOCAL_PLAYER_HAND_ID, 2, 4),
            status: 'hauling',
            carriedGood: 'base:wood',
            carriedQuantity: 1,
          },
        ],
      },
    };
    const simulation = createTestSimulation({
      domain: world.domain!,
    });
    const snapshot = buildSnapshot({
      ...simulation,
      world: { ...simulation.world, tick: 5 },
    });
    const stages = new Set(snapshot.world!.resourceNodes.map((node) => node.stage));
    expect(stages.has('depleted')).toBe(true);
    expect(stages.has('growing')).toBe(true);
    const movingUnit = snapshot.world!.units.find((unit) => unit.id === 90);
    expect(movingUnit?.action).toBe('hit');
    expect(movingUnit?.direction).toBe('E');
    const hauling = snapshot.world!.units.find((unit) => unit.id === 91);
    expect(hauling?.action).toBe('haul');
    expect(hauling?.carriedGood).toBe('base:wood');
  });

  it('world-entities 按资产计划 ID 生成分层实体，迷雾直接来自快照可见性', () => {
    const world = createSettlementWithUnits();
    const domain = {
      ...world.domain!,
      map: {
        ...world.domain!.map,
        visibility: world.domain!.map.visibility.map((entry) =>
          entry.handId === LOCAL_PLAYER_HAND_ID
            ? { ...entry, cells: entry.cells.map(() => 2 as const) }
            : entry,
        ),
      },
    };
    const snapshot = buildSnapshot(createTestSimulation({ domain }));
    const entities = createWorldEntities(snapshot);
    const kinds = new Set(entities.map((entity) => entity.kind));
    expect(kinds.has('road')).toBe(true);
    expect(kinds.has('building')).toBe(true);
    expect(kinds.has('overlay')).toBe(true);
    expect(kinds.has('resource')).toBe(true);
    expect(kinds.has('unit')).toBe(true);
    expect(
      entities
        .filter((entity) => entity.kind === 'road')
        .every((entity) => /^road-(planned|constructing|complete)-\d+$/.test(entity.assetId ?? '')),
    ).toBe(true);
    expect(entities.some((entity) => entity.assetId === 'building-warehouse-complete')).toBe(true);
    const unitEntity = entities.find((entity) => entity.kind === 'unit');
    expect(unitEntity?.assetId).toMatch(/^unit-[a-z0-9-]+-[a-z_0-9]+-(N|NE|E|SE|S|SW|W|NW)$/);
    expect(unitEntity?.layer).toBe('unit');
    const fog = createWorldFog(snapshot);
    expect(fog.width).toBe(snapshot.world!.width);
    expect(fog.height).toBe(snapshot.world!.height);
    expect(fog.cells).toEqual(snapshot.world!.visibility);
  });

  it('敌方小队按可见成员收敛重心/人数，未可见成员不泄露', () => {
    let world = createSettlementWithUnits();
    world = {
      ...world,
      nextEntityId: 300,
      domain: {
        ...world.domain!,
        units: [
          ...world.domain!.units,
          createUnit(201, 'base:soldier', AI_HAND_ID, 2, 4),
          createUnit(202, 'base:soldier', AI_HAND_ID, 5, 5),
        ],
      },
    };
    const formed = formSquad(world, AI_HAND_ID, [201, 202], 'line', createTestGameData());
    world = formed.world;
    const width = world.domain!.map.width;
    const height = world.domain!.map.height;
    const domain = {
      ...world.domain!,
      map: {
        ...world.domain!.map,
        visibility: world.domain!.map.visibility.map((entry) =>
          entry.handId === LOCAL_PLAYER_HAND_ID
            ? {
                ...entry,
                cells: entry.cells.map((_, index) =>
                  index === 4 * width + 2 ? (2 as const) : (0 as const),
                ),
              }
            : entry,
        ),
      },
    };
    const snapshot = buildSnapshot(createTestSimulation({ domain }));
    expect(domain.map.visibility[0]?.cells).toHaveLength(width * height);
    const squad = snapshot.world!.squads.find((item) => item.id === formed.squad!.id);
    expect(squad).toBeDefined();
    expect(squad?.unitCount).toBe(1);
    expect(squad?.x).toBe(2);
    expect(squad?.y).toBe(4);
    expect(snapshot.world!.units.some((unit) => unit.id === 202)).toBe(false);
  });
});
