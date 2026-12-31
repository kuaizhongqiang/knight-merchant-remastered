/** 招募命令处理与队列推进：RECRUIT / CANCEL_RECRUIT 走命令队列在 tick 边界生效。 */

import type { GameData } from '../data.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';
import { advanceRecruitQueue } from './recruit-queue.ts';
import { cancelRecruit, recruit } from './school.ts';

export function createRecruitSystem(data: GameData) {
  return {
    handleCommands(world: WorldState, context: SystemContext): WorldState {
      let next = world;
      for (const command of context.acceptedCommands) {
        if (command.type === 'RECRUIT') {
          const result = recruit(
            next,
            command.handId,
            command.payload.schoolEntityId,
            command.payload.unitId,
            data,
          );
          if (result.reason !== null) {
            if (result.reason === 'cross_faction') {
              context.events.push({
                tick: context.tick,
                type: 'command_rejected',
                rejection: {
                  commandId: command.commandId,
                  tick: context.tick,
                  handId: command.handId,
                  type: command.type,
                  reason: 'CROSS_FACTION',
                },
              });
            }
            context.events.push({
              tick: context.tick,
              type: 'world_notice',
              code: result.reason,
              messageKey: `alert.${result.reason}`,
              handId: command.handId,
            });
          }
          next = result.world;
        } else if (command.type === 'CANCEL_RECRUIT') {
          const result = cancelRecruit(next, command.handId, command.payload.entryId);
          if (result.reason !== null) {
            if (result.reason === 'cross_faction') {
              context.events.push({
                tick: context.tick,
                type: 'command_rejected',
                rejection: {
                  commandId: command.commandId,
                  tick: context.tick,
                  handId: command.handId,
                  type: command.type,
                  reason: 'CROSS_FACTION',
                },
              });
            }
            context.events.push({
              tick: context.tick,
              type: 'world_notice',
              code: result.reason,
              messageKey: `alert.${result.reason}`,
              handId: command.handId,
            });
          }
          next = result.world;
        }
      }
      return next;
    },
    handleTick(world: WorldState, context: SystemContext): WorldState {
      const afterCommands = this.handleCommands(world, context);
      return advanceRecruitQueue(afterCommands, data, context);
    },
  };
}
