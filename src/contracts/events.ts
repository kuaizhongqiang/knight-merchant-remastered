/** 领域事件与审计事件契约。 */

import type { CommandRejection } from './commands.ts';
import type { HandId } from './world.ts';

export interface CommandRejectedEvent {
  readonly tick: number;
  readonly type: 'command_rejected';
  readonly rejection: CommandRejection;
}

export interface CheatModeChangedEvent {
  readonly tick: number;
  readonly type: 'cheat_mode_changed';
  readonly handId: HandId;
  readonly enabled: boolean;
}

export interface CheatCommandExecutedEvent {
  readonly tick: number;
  readonly type: 'cheat_command_executed';
  readonly handId: HandId;
  readonly commandType: string;
  readonly commandId: number;
}

export interface CheatCommandRejectedEvent {
  readonly tick: number;
  readonly type: 'cheat_command_rejected';
  readonly handId: HandId;
  readonly commandType: string;
  readonly commandId: number;
  readonly reason: string;
}

export interface TickCompletedEvent {
  readonly tick: number;
  readonly type: 'tick_completed';
  readonly stateHash: string;
}

/** 领域运行提示（断路/缺料/完工/取消等可读原因），文案键来自本地化表。 */
export interface WorldNoticeEvent {
  readonly tick: number;
  readonly type: 'world_notice';
  readonly code: string;
  readonly messageKey: string;
  readonly handId: HandId;
}

export type DomainEvent =
  | CommandRejectedEvent
  | CheatModeChangedEvent
  | CheatCommandExecutedEvent
  | CheatCommandRejectedEvent
  | TickCompletedEvent
  | WorldNoticeEvent;
