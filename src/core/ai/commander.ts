/** 标准难度 AI 指挥官：低频确定性决策循环，只通过核心命令队列提交命令。 */

import type { Command } from '../../contracts/commands.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { WorldState } from '../systems/slots.ts';
import type { AiAction } from './actions.ts';
import { planAttack } from './attack-planner.ts';
import { planEconomy } from './economy-planner.ts';
import { createAiObservation, type AiObservation } from './observation.ts';
import { planProduction } from './production-planner.ts';

export const AI_THINK_INTERVAL = 10;
export const AI_MAX_COMMANDS_PER_THINK = 8;

export interface AiDecideOptions {
  /** 已被权威层拒绝过的选址原点；规划器跳过它们改选下一候选地块。 */
  readonly blockedSites?: ReadonlySet<string>;
  /** 已被权威层拒绝过的道路格；路网扩展时绕开这些格。 */
  readonly blockedRoadTiles?: ReadonlySet<string>;
}

function actionToCommand(action: AiAction, handId: HandId, commandId: number): Command {
  return { commandId, handId, ...action } as Command;
}

export function decideAi(
  observation: AiObservation,
  data: GameData,
  options: AiDecideOptions = {},
): readonly AiAction[] {
  return [
    ...planEconomy(observation, data, options),
    ...planProduction(observation, data),
    ...planAttack(observation, data),
  ];
}

export interface AiPendingPlacement {
  readonly buildingId: string;
  readonly x: number;
  readonly y: number;
  readonly tick: number;
}

export interface AiPendingRoad {
  readonly x: number;
  readonly y: number;
  readonly tick: number;
}

/** 随存档保存的 AI 指挥官反馈记忆（Issue #159）：阻塞格与未结算的待验证下令。 */
export interface AiCommanderSavedState {
  readonly handId: HandId;
  readonly blockedSites: readonly string[];
  readonly blockedRoadTiles: readonly string[];
  readonly pendingPlacement: AiPendingPlacement | null;
  readonly pendingRoad: AiPendingRoad | null;
}

export interface AiCommander {
  readonly handId: HandId;
  observe(world: WorldState): AiObservation;
  decide(world: WorldState, nextCommandId: number): readonly Command[];
  /** 导出可直接序列化进存档的反馈记忆；仅依据己方观察与权威反馈。 */
  snapshotMemory(): AiCommanderSavedState;
}

export function createAiCommander(
  handId: HandId,
  data: GameData,
  saved: AiCommanderSavedState | null = null,
): AiCommander {
  const restore = saved !== null && saved.handId === handId ? saved : null;
  const blockedSites = new Set<string>(restore?.blockedSites ?? []);
  const blockedRoadTiles = new Set<string>(restore?.blockedRoadTiles ?? []);
  let pendingPlacement: AiPendingPlacement | null =
    restore?.pendingPlacement != null ? { ...restore.pendingPlacement } : null;
  let pendingRoad: AiPendingRoad | null =
    restore?.pendingRoad != null ? { ...restore.pendingRoad } : null;
  const observe = (world: WorldState): AiObservation => createAiObservation(world, handId, data);
  return {
    handId,
    observe,
    decide(world, nextCommandId) {
      if (world.mode?.victory.finished === true) return [];
      if (world.tick % AI_THINK_INTERVAL !== 0) return [];
      // 权威反馈闭环：上次下令的选址/道路在命令被下一个 tick 消费后若未落成
      //（如迷雾中的不可见占位），记住并改选下一候选。
      if (pendingPlacement !== null && world.tick > pendingPlacement.tick) {
        const placed =
          world.domain?.buildings.some(
            (building) =>
              building.handId === handId &&
              building.buildingId === pendingPlacement!.buildingId &&
              building.x === pendingPlacement!.x &&
              building.y === pendingPlacement!.y,
          ) ?? false;
        if (!placed) blockedSites.add(`${pendingPlacement.x}:${pendingPlacement.y}`);
        pendingPlacement = null;
      }
      if (pendingRoad !== null && world.tick > pendingRoad.tick) {
        const exists =
          world.domain?.roads.cells.some(
            (cell) =>
              cell.handId === handId && cell.x === pendingRoad!.x && cell.y === pendingRoad!.y,
          ) ?? false;
        if (!exists) blockedRoadTiles.add(`${pendingRoad.x}:${pendingRoad.y}`);
        pendingRoad = null;
      }
      const observation = observe(world);
      const actions = decideAi(observation, data, { blockedSites, blockedRoadTiles }).slice(
        0,
        AI_MAX_COMMANDS_PER_THINK,
      );
      for (const action of actions) {
        if (action.type === 'PLACE_BUILDING') {
          pendingPlacement = {
            buildingId: action.payload.buildingId,
            x: action.payload.x,
            y: action.payload.y,
            tick: world.tick,
          };
        } else if (action.type === 'PLACE_ROAD') {
          pendingRoad = { x: action.payload.x, y: action.payload.y, tick: world.tick };
        }
      }
      return actions.map((action, index) => actionToCommand(action, handId, nextCommandId + index));
    },
    snapshotMemory() {
      return {
        handId,
        blockedSites: [...blockedSites].sort(),
        blockedRoadTiles: [...blockedRoadTiles].sort(),
        pendingPlacement: pendingPlacement !== null ? { ...pendingPlacement } : null,
        pendingRoad: pendingRoad !== null ? { ...pendingRoad } : null,
      };
    },
  };
}
