import { describe, expect, it } from 'vitest';
import { validateContentPack } from '../../src/content/index.ts';
import { tutorial01Mission } from '../../src/content/index.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  advanceMission,
  createMissionRuntime,
  evaluateMissionFailure,
  evaluateMissionProgress,
  evaluateTransitions,
  resolveMissionHand,
} from '../../src/core/index.ts';
import { createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();

describe('M7-05 任务目标、触发器与失败路径', () => {
  it('任务数据 schema 校验拒绝缺失目标/非法条件/非法引用', () => {
    const badObjectives = {
      ...tutorial01Mission,
      objectives: [
        {
          id: 'bad',
          titleKey: 'mission.tutorial_01.objectives.road_title',
          hintKey: 'mission.tutorial_01.objectives.road_hint',
          requiredCount: 0,
          condition: { kind: 'unknown_kind' },
        },
      ],
    } as unknown as typeof tutorial01Mission;
    const errors = validateContentPack({
      ...setup.pack,
      entries: [badObjectives],
      references: [],
    });
    expect(errors.join('\n')).toContain('requiredCount');
    expect(errors.join('\n')).toContain('condition.kind');

    const duplicate = {
      ...tutorial01Mission,
      objectives: [tutorial01Mission.objectives[0]!, tutorial01Mission.objectives[0]!],
    };
    const dupErrors = validateContentPack({
      ...setup.pack,
      entries: [duplicate],
      references: [],
    });
    expect(dupErrors.join('\n')).toContain('重复');

    const missingRef = validateContentPack({
      ...setup.pack,
      entries: [tutorial01Mission],
      references: [
        {
          from: tutorial01Mission.id,
          family: 'missions',
          to: 'base:no_such_building',
          toFamily: 'buildings',
        },
      ],
    });
    expect(missingRef.join('\n')).toContain('未知引用');
  });

  it('初始进度可计算、已完成目标不回退且触发器幂等', () => {
    const simulation = createRealSimulation({ mode: 'mission' });
    const handId = resolveMissionHand(simulation.world, tutorial01Mission);
    expect(handId).toBe(LOCAL_PLAYER_HAND_ID);
    const runtime = createMissionRuntime(tutorial01Mission);
    expect(runtime.objectives.every((objective) => !objective.completed)).toBe(true);
    const progress = evaluateMissionProgress(
      tutorial01Mission,
      simulation.world,
      handId,
      setup.data,
    );
    const road = progress.find((objective) => objective.id === 'build_road');
    expect(road).toEqual({ id: 'build_road', progress: 20, completed: false });
    expect(progress.find((objective) => objective.id === 'build_sawmill')?.progress).toBe(0);

    const previous = progress.map((objective) =>
      objective.id === 'build_sawmill' ? { ...objective, progress: 1, completed: true } : objective,
    );
    const transitions = evaluateTransitions(tutorial01Mission, previous, progress);
    // previous 已标记完成，本次评估未标记：检查边沿判定以 next 的 completed 为准且不重复触发。
    expect(transitions.newlyCompletedIds).toEqual([]);
    const nextCompleted = progress.map((objective) =>
      objective.id === 'build_sawmill' ? { ...objective, progress: 1, completed: true } : objective,
    );
    const again = evaluateTransitions(tutorial01Mission, nextCompleted, nextCompleted);
    expect(again.newlyCompletedIds).toEqual([]);
    expect(again.allCompleted).toBe(false);
  });

  it('失败原因可理解：失去仓库或无单位，且结束后状态幂等', () => {
    const base = createRealSimulation({ mode: 'mission' });
    const withWarehouse = base.world;
    const noUnits = {
      ...withWarehouse,
      domain: {
        ...withWarehouse.domain!,
        units: withWarehouse.domain!.units.filter((unit) => unit.handId !== LOCAL_PLAYER_HAND_ID),
      },
    };
    expect(evaluateMissionFailure(noUnits, LOCAL_PLAYER_HAND_ID)).toBe('no_units');
    const noWarehouse = {
      ...noUnits,
      domain: {
        ...noUnits.domain!,
        buildings: noUnits.domain!.buildings.filter(
          (building) => building.handId !== LOCAL_PLAYER_HAND_ID,
        ),
      },
    };
    expect(evaluateMissionFailure(noWarehouse, LOCAL_PLAYER_HAND_ID)).toBe('warehouse_lost');

    const context = {
      tick: 1,
      events: [],
      acceptedCommands: [],
      rejections: [],
      drawRandom: () => 0,
    };
    const defeated = advanceMission(base.world, setup.data, context);
    expect(defeated.mode?.victory.finished).toBe(false);
    // 直接构造无单位世界验证失败事件与原因码。
    const emptyUnitsWorld = {
      ...base.world,
      domain: {
        ...base.world.domain!,
        units: base.world.domain!.units.filter((unit) => unit.handId !== LOCAL_PLAYER_HAND_ID),
      },
    };
    const events: import('../../src/contracts/events.ts').DomainEvent[] = [];
    const finished = advanceMission(emptyUnitsWorld, setup.data, { ...context, tick: 2, events });
    expect(finished.mode?.victory).toMatchObject({
      finished: true,
      outcome: 'defeat',
      winnerHandId: null,
      reason: 'no_units',
    });
    expect(
      events.some((event) => event.type === 'world_notice' && event.code === 'mission_defeat'),
    ).toBe(true);
    const again = advanceMission(finished, setup.data, { ...context, tick: 3, events: [] });
    expect(again.mode?.victory).toEqual(finished.mode?.victory);
  });

  it('任务目标阈值只由 requiredCount 定义：拒绝条件内重复 count/quantity，进度按指标截断', () => {
    const legacyCount = {
      ...tutorial01Mission,
      objectives: [
        {
          ...tutorial01Mission.objectives[1]!,
          condition: { kind: 'building_complete', buildingId: 'base:sawmill', count: 1 },
        },
      ],
    } as unknown as typeof tutorial01Mission;
    const countErrors = validateContentPack({
      ...setup.pack,
      entries: [legacyCount],
      references: [],
    });
    expect(countErrors.join('\n')).toContain('requiredCount');

    const legacyQuantity = {
      ...tutorial01Mission,
      objectives: [
        {
          ...tutorial01Mission.objectives[2]!,
          condition: { kind: 'stock_at_least', goodId: 'base:plank', quantity: 31 },
        },
      ],
    } as unknown as typeof tutorial01Mission;
    const quantityErrors = validateContentPack({
      ...setup.pack,
      entries: [legacyQuantity],
      references: [],
    });
    expect(quantityErrors.join('\n')).toContain('requiredCount');

    const simulation = createRealSimulation({ mode: 'mission' });
    const handId = resolveMissionHand(simulation.world, tutorial01Mission);
    const initial = evaluateMissionProgress(
      tutorial01Mission,
      simulation.world,
      handId,
      setup.data,
    );
    expect(initial.find((objective) => objective.id === 'produce_plank')).toEqual({
      id: 'produce_plank',
      progress: 30,
      completed: false,
    });
    const stockedWorld = {
      ...simulation.world,
      stock: simulation.world.stock.map((entry) =>
        entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:plank'
          ? { ...entry, quantity: 31 }
          : entry,
      ),
    };
    expect(
      evaluateMissionProgress(tutorial01Mission, stockedWorld, handId, setup.data).find(
        (objective) => objective.id === 'produce_plank',
      ),
    ).toEqual({ id: 'produce_plank', progress: 31, completed: true });
  });

  it('任务模式 RESIGN 被权威拒绝并记录拒绝事件，任务状态保持不变', () => {
    let simulation = createRealSimulation({ mode: 'mission' });
    const beforeVictory = JSON.stringify(simulation.world.mode?.victory);
    simulation = simulation
      .submit({ commandId: 1, handId: LOCAL_PLAYER_HAND_ID, type: 'RESIGN' })
      .step();
    expect(
      simulation.audit.some(
        (event) =>
          event.type === 'command_rejected' &&
          event.rejection.type === 'RESIGN' &&
          event.rejection.reason === 'RESIGN_NOT_ALLOWED',
      ),
    ).toBe(true);
    expect(simulation.world.mode?.victory.finished).toBe(false);
    expect(simulation.world.mode?.victory.outcome).toBe('playing');
    expect(JSON.stringify(simulation.world.mode?.victory)).toBe(beforeVictory);
    expect(
      simulation.world.mode?.mission?.objectives.every((objective) => !objective.completed),
    ).toBe(true);
    expect(simulation.commandQueue.pending).toEqual([]);
  });
});
