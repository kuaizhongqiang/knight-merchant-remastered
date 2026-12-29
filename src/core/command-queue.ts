/** 命令队列与 tick 边界校验（ADR-0004、ADR-0006、ADR-0008）。 */

import {
  isCheatCommandType,
  type Command,
  type CommandRejection,
  type CommandRejectionReason,
} from '../contracts/commands.ts';
import type { DomainEvent } from '../contracts/events.ts';
import { isValidContentId } from '../contracts/ids.ts';
import { findHand, type Hand, type HandId } from '../contracts/world.ts';

const KNOWN_COMMAND_TYPES = new Set<string>([
  'NOOP',
  'SYSTEM_SET_CHEAT_MODE',
  'CHEAT_SET_STOCK',
  'CHEAT_LOCK_STOCK',
  'CHEAT_COMPLETE_TICK',
]);

export interface CommandQueue {
  readonly pending: readonly Command[];
  readonly nextCommandId: number;
}

export interface CommandAuthority {
  readonly tick: number;
  readonly hands: readonly Hand[];
  readonly cheatModeEnabled: boolean;
}

export interface DrainResult {
  readonly queue: CommandQueue;
  readonly accepted: readonly Command[];
  readonly rejections: readonly CommandRejection[];
  readonly events: readonly DomainEvent[];
  readonly cheatModeEnabled: boolean;
}

export function createCommandQueue(): CommandQueue {
  return { pending: [], nextCommandId: 1 };
}

/** 入队不进行放行判定，所有命令统一在下一 tick 执行前按当时权威状态校验。 */
export function enqueue(queue: CommandQueue, command: Command): CommandQueue {
  if (!KNOWN_COMMAND_TYPES.has(command.type)) {
    throw new RangeError(`未知命令类型：${command.type}`);
  }
  return {
    pending: [...queue.pending, command],
    nextCommandId: queue.nextCommandId + 1,
  };
}

export function reject(
  command: Command,
  tick: number,
  reason: CommandRejectionReason,
): CommandRejection {
  return {
    commandId: command.commandId,
    tick,
    handId: command.handId,
    type: command.type,
    reason,
  };
}

function isLocalPlayerHand(hands: readonly Hand[], handId: HandId): Hand | undefined {
  const hand = findHand(hands, handId);
  return hand !== undefined && hand.isLocalPlayer && hand.role === 'player' ? hand : undefined;
}

function validatePayload(command: Command, hands: readonly Hand[]): CommandRejectionReason | null {
  switch (command.type) {
    case 'NOOP':
      return null;
    case 'SYSTEM_SET_CHEAT_MODE':
      return typeof command.payload.enabled === 'boolean' ? null : 'INVALID_PAYLOAD';
    case 'CHEAT_SET_STOCK':
    case 'CHEAT_LOCK_STOCK': {
      if (findHand(hands, command.payload.targetHandId) === undefined) return 'UNKNOWN_HAND';
      if (command.payload.targetHandId !== command.handId) return 'CROSS_FACTION';
      if (!isValidContentId(command.payload.goodId)) return 'INVALID_PAYLOAD';
      if (command.type === 'CHEAT_SET_STOCK') {
        return Number.isInteger(command.payload.quantity) && command.payload.quantity >= 0
          ? null
          : 'INVALID_PAYLOAD';
      }
      return typeof command.payload.locked === 'boolean' ? null : 'INVALID_PAYLOAD';
    }
    case 'CHEAT_COMPLETE_TICK': {
      if (findHand(hands, command.payload.targetHandId) === undefined) return 'UNKNOWN_HAND';
      return command.payload.targetHandId === command.handId ? null : 'CROSS_FACTION';
    }
  }
}

function validateCommand(
  command: Command,
  authority: CommandAuthority,
  cheatModeEnabled: boolean,
): CommandRejectionReason | null {
  if (findHand(authority.hands, command.handId) === undefined) {
    return 'UNKNOWN_HAND';
  }
  if (command.type === 'SYSTEM_SET_CHEAT_MODE') {
    if (isLocalPlayerHand(authority.hands, command.handId) === undefined) {
      return 'UNAUTHORIZED';
    }
    return validatePayload(command, authority.hands);
  }
  if (command.type === 'NOOP') {
    return validatePayload(command, authority.hands);
  }
  if (!isCheatCommandType(command.type)) {
    return 'UNKNOWN_COMMAND_TYPE';
  }
  if (isLocalPlayerHand(authority.hands, command.handId) === undefined) {
    return 'UNAUTHORIZED';
  }
  if (!cheatModeEnabled) {
    return 'CHEAT_MODE_DISABLED';
  }
  return validatePayload(command, authority.hands);
}

/** 排空队列并按执行时权威状态逐一校验，输出接受命令、拒绝事件与审计事件。 */
export function validateAndDrain(queue: CommandQueue, authority: CommandAuthority): DrainResult {
  const accepted: Command[] = [];
  const rejections: CommandRejection[] = [];
  const events: DomainEvent[] = [];
  let cheatModeEnabled = authority.cheatModeEnabled;

  for (const command of queue.pending) {
    const reason = validateCommand(command, authority, cheatModeEnabled);
    if (reason !== null) {
      const rejection = reject(command, authority.tick, reason);
      rejections.push(rejection);
      events.push({ tick: authority.tick, type: 'command_rejected', rejection });
      if (isCheatCommandType(command.type)) {
        events.push({
          tick: authority.tick,
          type: 'cheat_command_rejected',
          handId: command.handId,
          commandType: command.type,
          commandId: command.commandId,
          reason,
        });
      }
      continue;
    }

    accepted.push(command);
    if (command.type === 'SYSTEM_SET_CHEAT_MODE') {
      cheatModeEnabled = command.payload.enabled;
      events.push({
        tick: authority.tick,
        type: 'cheat_mode_changed',
        handId: command.handId,
        enabled: cheatModeEnabled,
      });
    } else if (isCheatCommandType(command.type)) {
      events.push({
        tick: authority.tick,
        type: 'cheat_command_executed',
        handId: command.handId,
        commandType: command.type,
        commandId: command.commandId,
      });
    }
  }

  return {
    queue: { pending: [], nextCommandId: queue.nextCommandId },
    accepted,
    rejections,
    events,
    cheatModeEnabled,
  };
}
