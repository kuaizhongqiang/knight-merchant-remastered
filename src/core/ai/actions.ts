/** AI 只能提交与玩家相同的核心命令；规划器输出动作意图，由指挥官分配命令 ID 与 HandId。 */

import type {
  FormSquadCommand,
  OrderAttackCommand,
  PlaceBuildingCommand,
  PlaceRoadCommand,
  RecruitCommand,
} from '../../contracts/commands.ts';

export type AiAction =
  | { readonly type: 'PLACE_ROAD'; readonly payload: PlaceRoadCommand['payload'] }
  | { readonly type: 'PLACE_BUILDING'; readonly payload: PlaceBuildingCommand['payload'] }
  | { readonly type: 'RECRUIT'; readonly payload: RecruitCommand['payload'] }
  | { readonly type: 'FORM_SQUAD'; readonly payload: FormSquadCommand['payload'] }
  | { readonly type: 'ORDER_ATTACK'; readonly payload: OrderAttackCommand['payload'] };
