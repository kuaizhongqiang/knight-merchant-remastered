import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  createAiCommander,
  createAiObservation,
  decideAi,
  rankAttackTargets,
  scoreAttackTarget,
} from '../../src/core/index.ts';
import { addSoldier, createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();

function worldAtTick(tick: number): ReturnType<typeof createRealSimulation> {
  const simulation = createRealSimulation();
  // 直接构造指定 tick 的只读世界用于决策单元测试。
  return { ...simulation, world: { ...simulation.world, tick } };
}

describe('M7-02/M7-03 AI 决策确定性与迷雾可见性边界', () => {
  it('相同观察产生完全相同的命令序列，且命令 ID 连续、发送方为 AI 阵营', () => {
    const commander = createAiCommander(AI_HAND_ID, setup.data);
    const world = worldAtTick(10).world;
    const first = commander.decide(world, 7);
    const second = commander.decide(world, 7);
    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThan(0);
    first.forEach((command: Command, index: number) => {
      expect(command.commandId).toBe(7 + index);
      expect(command.handId).toBe(AI_HAND_ID);
    });
  });

  it('非思考间隔不产生命令', () => {
    const commander = createAiCommander(AI_HAND_ID, setup.data);
    expect(commander.decide(worldAtTick(11).world, 1)).toEqual([]);
  });

  it('AI 不读取迷雾中的隐藏敌方信息：隐藏敌方变化不改变观察与决策', () => {
    const hidden = addSoldier(setup.baseDomain, 901, LOCAL_PLAYER_HAND_ID, 1, 5);
    const hiddenAgain = addSoldier(hidden, 902, LOCAL_PLAYER_HAND_ID, 1, 6);
    const a = createRealSimulation({ domain: hidden });
    const b = createRealSimulation({ domain: hiddenAgain });
    const obsA = createAiObservation({ ...a.world, tick: 10 }, AI_HAND_ID, setup.data);
    const obsB = createAiObservation({ ...b.world, tick: 10 }, AI_HAND_ID, setup.data);
    expect(obsA.visibleEnemyUnits).toEqual([]);
    expect(obsB.visibleEnemyUnits).toEqual([]);
    expect(obsA.visibleEnemyBuildings).toEqual([]);
    expect(obsB.visibleEnemyBuildings).toEqual([]);
    expect(obsA.visibleEnemySquads).toEqual([]);
    expect(obsB.visibleEnemySquads).toEqual([]);
    const commander = createAiCommander(AI_HAND_ID, setup.data);
    const commandsA = commander.decide({ ...a.world, tick: 10 }, 1);
    const commandsB = commander.decide({ ...b.world, tick: 10 }, 1);
    expect(commandsA).toEqual(commandsB);
  });

  it('可见敌方单位进入观察与攻击评分排序', () => {
    // 玩家士兵位于 AI 基地视野内（AI 仓库视野半径 4）。
    const visible = addSoldier(setup.baseDomain, 911, LOCAL_PLAYER_HAND_ID, 17, 5);
    const simulation = createRealSimulation({ domain: visible });
    const observation = createAiObservation(
      { ...simulation.world, tick: 10 },
      AI_HAND_ID,
      setup.data,
    );
    expect(observation.visibleEnemyUnits.map((unit) => unit.id)).toEqual([911]);
    const commands = decideAi(observation, setup.data);
    expect(commands.every((action) => action.type !== 'ORDER_ATTACK')).toBe(true);
  });

  it('攻击目标评分按可见人数优先且同分按稳定 ID 打破平局', () => {
    const observation = createAiObservation(
      { ...createRealSimulation().world, tick: 10 },
      AI_HAND_ID,
      setup.data,
    );
    const own = { x: 5, y: 5 };
    const strong = {
      id: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      x: 5,
      y: 5,
      formation: 'line' as const,
      morale: 80,
      visibleUnitCount: 3,
    };
    const weak = {
      id: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      x: 5,
      y: 5,
      formation: 'line' as const,
      morale: 80,
      visibleUnitCount: 1,
    };
    expect(scoreAttackTarget(observation, own, strong)).toBeGreaterThan(
      scoreAttackTarget(observation, own, weak),
    );
    expect(rankAttackTargets(observation, own, [weak, strong]).map((target) => target.id)).toEqual([
      2, 1,
    ]);
    const tieA = { ...weak, id: 4 };
    const tieB = { ...weak, id: 3 };
    expect(rankAttackTargets(observation, own, [tieA, tieB]).map((target) => target.id)).toEqual([
      3, 4,
    ]);
  });
});
