/** 命令队列与 tick 边界校验（ADR-0004、ADR-0006、ADR-0008）。 */

import {
  isCheatCommandType,
  type Command,
  type CommandRejection,
  type CommandRejectionReason,
} from '../contracts/commands.ts';
import type { DomainEvent } from '../contracts/events.ts';
import { isValidContentId, type ContentId } from '../contracts/ids.ts';
import { findHand, type Hand, type HandId } from '../contracts/world.ts';
import type { GameModeKind } from './mode/game-mode.ts';

const KNOWN_COMMAND_TYPES = new Set<string>([
  'NOOP',
  'SYSTEM_SET_CHEAT_MODE',
  'CHEAT_SET_STOCK',
  'CHEAT_LOCK_STOCK',
  'CHEAT_COMPLETE_TICK',
  'PLACE_ROAD',
  'REMOVE_ROAD',
  'PLACE_BUILDING',
  'CANCEL_CONSTRUCTION',
  'DISPATCH_HAUL',
  'RECRUIT',
  'CANCEL_RECRUIT',
  'SET_BARRACKS_UNIT',
  'FORM_SQUAD',
  'ORDER_ATTACK',
  'RESIGN',
]);

/** 库存数量的业务上限，防止安全整数溢出破坏定点与存档一致性。 */
export const MAX_STOCK_QUANTITY = 1_000_000_000;

export interface CommandQueue {
  readonly pending: readonly Command[];
  readonly nextCommandId: number;
}

export interface CommandAuthority {
  readonly tick: number;
  readonly hands: readonly Hand[];
  readonly cheatModeEnabled: boolean;
  /** 由组合根注入的内容层已登记货物集合；core 不直接依赖 content 层。 */
  readonly knownGoods?: ReadonlySet<ContentId>;
  /** 当前对局模式；任务模式下 RESIGN 不被允许。 */
  readonly modeKind?: GameModeKind;
  /** 对局已结束：所有命令在终局冻结期间按 MATCH_FINISHED 拒绝。 */
  readonly matchFinished?: boolean;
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

/** 入队不进行放行判定；未知类型也在下一 tick 产生拒绝事件而非抛异常。 */
export function enqueue(queue: CommandQueue, command: Command): CommandQueue {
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

function validatePayload(
  command: Command,
  hands: readonly Hand[],
  knownGoods?: ReadonlySet<ContentId>,
): CommandRejectionReason | null {
  if (
    command.type !== 'NOOP' &&
    command.type !== 'RESIGN' &&
    (command.payload === null || typeof command.payload !== 'object')
  ) {
    return 'INVALID_PAYLOAD';
  }
  switch (command.type) {
    case 'NOOP':
    case 'RESIGN':
      return null;
    case 'SYSTEM_SET_CHEAT_MODE':
      return typeof command.payload.enabled === 'boolean' ? null : 'INVALID_PAYLOAD';
    case 'CHEAT_SET_STOCK':
    case 'CHEAT_LOCK_STOCK': {
      if (findHand(hands, command.payload.targetHandId) === undefined) return 'UNKNOWN_HAND';
      if (command.payload.targetHandId !== command.handId) return 'CROSS_FACTION';
      if (!isValidContentId(command.payload.goodId)) return 'INVALID_PAYLOAD';
      if (knownGoods !== undefined && !knownGoods.has(command.payload.goodId))
        return 'UNKNOWN_GOOD';
      if (command.type === 'CHEAT_SET_STOCK') {
        return Number.isSafeInteger(command.payload.quantity) &&
          command.payload.quantity >= 0 &&
          command.payload.quantity <= MAX_STOCK_QUANTITY
          ? null
          : 'INVALID_PAYLOAD';
      }
      return typeof command.payload.locked === 'boolean' ? null : 'INVALID_PAYLOAD';
    }
    case 'CHEAT_COMPLETE_TICK': {
      if (findHand(hands, command.payload.targetHandId) === undefined) return 'UNKNOWN_HAND';
      return command.payload.targetHandId === command.handId ? null : 'CROSS_FACTION';
    }
    case 'PLACE_ROAD':
    case 'REMOVE_ROAD':
      return Number.isSafeInteger(command.payload.x) &&
        Number.isSafeInteger(command.payload.y) &&
        command.payload.x >= 0 &&
        command.payload.y >= 0
        ? null
        : 'INVALID_PAYLOAD';
    case 'PLACE_BUILDING':
      return isValidContentId(command.payload.buildingId) &&
        Number.isSafeInteger(command.payload.x) &&
        Number.isSafeInteger(command.payload.y) &&
        command.payload.x >= 0 &&
        command.payload.y >= 0
        ? null
        : 'INVALID_PAYLOAD';
    case 'CANCEL_CONSTRUCTION':
      return Number.isSafeInteger(command.payload.buildingEntityId) &&
        command.payload.buildingEntityId > 0
        ? null
        : 'INVALID_PAYLOAD';
    case 'DISPATCH_HAUL': {
      if (!isValidContentId(command.payload.goodId)) return 'INVALID_PAYLOAD';
      if (knownGoods !== undefined && !knownGoods.has(command.payload.goodId))
        return 'UNKNOWN_GOOD';
      const coords = [
        command.payload.fromX,
        command.payload.fromY,
        command.payload.toX,
        command.payload.toY,
      ];
      return coords.every((value) => Number.isSafeInteger(value) && value >= 0)
        ? null
        : 'INVALID_PAYLOAD';
    }
    case 'RECRUIT':
      return isValidContentId(command.payload.unitId) &&
        Number.isSafeInteger(command.payload.schoolEntityId) &&
        command.payload.schoolEntityId > 0
        ? null
        : 'INVALID_PAYLOAD';
    case 'CANCEL_RECRUIT':
      return Number.isSafeInteger(command.payload.entryId) && command.payload.entryId > 0
        ? null
        : 'INVALID_PAYLOAD';
    case 'SET_BARRACKS_UNIT':
      return isValidContentId(command.payload.unitId) &&
        Number.isSafeInteger(command.payload.barracksEntityId) &&
        command.payload.barracksEntityId > 0
        ? null
        : 'INVALID_PAYLOAD';
    case 'FORM_SQUAD':
      return Array.isArray(command.payload.unitIds) &&
        command.payload.unitIds.length > 0 &&
        command.payload.unitIds.every((id) => Number.isSafeInteger(id) && id > 0) &&
        (command.payload.formation === 'line' || command.payload.formation === 'wedge')
        ? null
        : 'INVALID_PAYLOAD';
    case 'ORDER_ATTACK':
      return Number.isSafeInteger(command.payload.squadId) &&
        command.payload.squadId > 0 &&
        Number.isSafeInteger(command.payload.targetSquadId) &&
        command.payload.targetSquadId > 0
        ? null
        : 'INVALID_PAYLOAD';
  }
}

function validateCommand(
  command: Command,
  authority: CommandAuthority,
  cheatModeEnabled: boolean,
): CommandRejectionReason | null {
  if (!KNOWN_COMMAND_TYPES.has(command.type)) {
    return 'UNKNOWN_COMMAND_TYPE';
  }
  if (findHand(authority.hands, command.handId) === undefined) {
    return 'UNKNOWN_HAND';
  }
  if (authority.matchFinished === true) {
    return 'MATCH_FINISHED';
  }
  if (command.type === 'RESIGN' && authority.modeKind === 'mission') {
    return 'RESIGN_NOT_ALLOWED';
  }
  if (command.type === 'SYSTEM_SET_CHEAT_MODE') {
    if (isLocalPlayerHand(authority.hands, command.handId) === undefined) {
      return 'UNAUTHORIZED';
    }
    return validatePayload(command, authority.hands, authority.knownGoods);
  }
  if (command.type === 'NOOP') {
    return validatePayload(command, authority.hands, authority.knownGoods);
  }
  if (!isCheatCommandType(command.type)) {
    // 普通玩法命令不受作弊开关限制，但必须属于已登记类型且载荷合法（ADR-0004 #2、ADR-0006）。
    return validatePayload(command, authority.hands, authority.knownGoods);
  }
  if (isLocalPlayerHand(authority.hands, command.handId) === undefined) {
    return 'UNAUTHORIZED';
  }
  if (!cheatModeEnabled) {
    return 'CHEAT_MODE_DISABLED';
  }
  return validatePayload(command, authority.hands, authority.knownGoods);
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
