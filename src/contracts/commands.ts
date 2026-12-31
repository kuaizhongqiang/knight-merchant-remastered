/** 命令、可作弊静态白名单与拒绝事件契约（ADR-0004、ADR-0006、ADR-0008）。 */

import type { ContentId } from './ids.ts';
import type { HandId } from './world.ts';

export type CommandType =
  | 'NOOP'
  | 'SYSTEM_SET_CHEAT_MODE'
  | 'CHEAT_SET_STOCK'
  | 'CHEAT_LOCK_STOCK'
  | 'CHEAT_COMPLETE_TICK'
  | 'PLACE_ROAD'
  | 'REMOVE_ROAD'
  | 'PLACE_BUILDING'
  | 'CANCEL_CONSTRUCTION'
  | 'DISPATCH_HAUL'
  | 'RECRUIT'
  | 'CANCEL_RECRUIT'
  | 'SET_BARRACKS_UNIT'
  | 'FORM_SQUAD'
  | 'ORDER_ATTACK'
  | 'RESIGN';

/** 命令类型级静态白名单：仅官方修改器页面定义的命令类型带可作弊标记。 */
export const CHEAT_COMMAND_TYPES: readonly CommandType[] = [
  'CHEAT_SET_STOCK',
  'CHEAT_LOCK_STOCK',
  'CHEAT_COMPLETE_TICK',
];

export function isCheatCommandType(type: string): boolean {
  return (CHEAT_COMMAND_TYPES as readonly string[]).includes(type);
}

export interface CommandBase {
  readonly commandId: number;
  readonly handId: HandId;
  readonly type: CommandType;
}

export interface NoopCommand extends CommandBase {
  readonly type: 'NOOP';
}

/** 独立的非作弊系统命令：不受作弊开关状态限制，限定授权方。 */
export interface SystemSetCheatModeCommand extends CommandBase {
  readonly type: 'SYSTEM_SET_CHEAT_MODE';
  readonly payload: { readonly enabled: boolean };
}

export interface CheatSetStockCommand extends CommandBase {
  readonly type: 'CHEAT_SET_STOCK';
  readonly payload: {
    readonly targetHandId: HandId;
    readonly goodId: ContentId;
    readonly quantity: number;
  };
}

export interface CheatLockStockCommand extends CommandBase {
  readonly type: 'CHEAT_LOCK_STOCK';
  readonly payload: {
    readonly targetHandId: HandId;
    readonly goodId: ContentId;
    readonly locked: boolean;
  };
}

export interface CheatCompleteTickCommand extends CommandBase {
  readonly type: 'CHEAT_COMPLETE_TICK';
  readonly payload: { readonly targetHandId: HandId };
}

export interface PlaceRoadCommand extends CommandBase {
  readonly type: 'PLACE_ROAD';
  readonly payload: { readonly x: number; readonly y: number };
}

export interface RemoveRoadCommand extends CommandBase {
  readonly type: 'REMOVE_ROAD';
  readonly payload: { readonly x: number; readonly y: number };
}

export interface PlaceBuildingCommand extends CommandBase {
  readonly type: 'PLACE_BUILDING';
  readonly payload: { readonly buildingId: ContentId; readonly x: number; readonly y: number };
}

export interface CancelConstructionCommand extends CommandBase {
  readonly type: 'CANCEL_CONSTRUCTION';
  readonly payload: { readonly buildingEntityId: number };
}

export interface DispatchHaulCommand extends CommandBase {
  readonly type: 'DISPATCH_HAUL';
  readonly payload: {
    readonly goodId: ContentId;
    readonly fromX: number;
    readonly fromY: number;
    readonly toX: number;
    readonly toY: number;
  };
}

export interface RecruitCommand extends CommandBase {
  readonly type: 'RECRUIT';
  readonly payload: { readonly schoolEntityId: number; readonly unitId: ContentId };
}

export interface CancelRecruitCommand extends CommandBase {
  readonly type: 'CANCEL_RECRUIT';
  readonly payload: { readonly entryId: number };
}

export interface SetBarracksUnitCommand extends CommandBase {
  readonly type: 'SET_BARRACKS_UNIT';
  readonly payload: { readonly barracksEntityId: number; readonly unitId: ContentId };
}

export interface FormSquadCommand extends CommandBase {
  readonly type: 'FORM_SQUAD';
  readonly payload: { readonly unitIds: readonly number[]; readonly formation: 'line' | 'wedge' };
}

export interface OrderAttackCommand extends CommandBase {
  readonly type: 'ORDER_ATTACK';
  readonly payload: { readonly squadId: number; readonly targetSquadId: number };
}

/** 认输：对局内由一方玩家/AI 主动结束，结果仍走统一胜负状态。 */
export interface ResignCommand extends CommandBase {
  readonly type: 'RESIGN';
}

export type Command =
  | NoopCommand
  | SystemSetCheatModeCommand
  | CheatSetStockCommand
  | CheatLockStockCommand
  | CheatCompleteTickCommand
  | PlaceRoadCommand
  | RemoveRoadCommand
  | PlaceBuildingCommand
  | CancelConstructionCommand
  | DispatchHaulCommand
  | RecruitCommand
  | CancelRecruitCommand
  | SetBarracksUnitCommand
  | FormSquadCommand
  | OrderAttackCommand
  | ResignCommand;

export type CommandRejectionReason =
  | 'UNKNOWN_HAND'
  | 'CROSS_FACTION'
  | 'UNAUTHORIZED'
  | 'CHEAT_MODE_DISABLED'
  | 'INVALID_COMMAND'
  | 'INVALID_PAYLOAD'
  | 'UNKNOWN_GOOD'
  | 'UNKNOWN_COMMAND_TYPE'
  | 'OUT_OF_BOUNDS'
  | 'ALREADY_EXISTS'
  | 'UNKNOWN_ENTITY'
  | 'UNKNOWN_BUILDING'
  | 'RESIGN_NOT_ALLOWED'
  | 'MATCH_FINISHED';

export interface CommandRejection {
  readonly commandId: number;
  readonly tick: number;
  readonly handId: HandId;
  readonly type: string;
  readonly reason: CommandRejectionReason;
}
