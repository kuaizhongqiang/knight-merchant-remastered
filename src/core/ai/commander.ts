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

function actionToCommand(action: AiAction, handId: HandId, commandId: number): Command {
  return { commandId, handId, ...action } as Command;
}

export function decideAi(observation: AiObservation, data: GameData): readonly AiAction[] {
  return [
    ...planEconomy(observation, data),
    ...planProduction(observation, data),
    ...planAttack(observation, data),
  ];
}

export interface AiCommander {
  readonly handId: HandId;
  observe(world: WorldState): AiObservation;
  decide(world: WorldState, nextCommandId: number): readonly Command[];
}

export function createAiCommander(handId: HandId, data: GameData): AiCommander {
  return {
    handId,
    observe(world) {
      return createAiObservation(world, handId, data);
    },
    decide(world, nextCommandId) {
      if (world.mode?.victory.finished === true) return [];
      if (world.tick % AI_THINK_INTERVAL !== 0) return [];
      const observation = this.observe(world);
      const actions = decideAi(observation, data).slice(0, AI_MAX_COMMANDS_PER_THINK);
      return actions.map((action, index) => actionToCommand(action, handId, nextCommandId + index));
    },
  };
}
