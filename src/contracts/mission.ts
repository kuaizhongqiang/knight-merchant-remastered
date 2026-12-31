/** 数据驱动任务目标与条件契约（M7-05：原语集合，不引入通用脚本语言）。 */

import type { ContentId } from './ids.ts';
import type { HandId } from './world.ts';

/**
 * 任务条件原语：只描述被测量的指标，唯一完成阈值是目标自身的 requiredCount，
 * 条件内不再重复保存 count/quantity，避免阈值双份定义。
 */
export type MissionCondition =
  | {
      readonly kind: 'stock_at_least';
      readonly goodId: ContentId;
    }
  | {
      readonly kind: 'building_complete';
      readonly buildingId: ContentId;
    }
  | {
      readonly kind: 'road_complete';
    }
  | {
      readonly kind: 'unit_count';
      readonly unitId: ContentId;
    }
  | {
      readonly kind: 'canteen_food';
    };

export interface MissionObjectiveDef {
  readonly id: string;
  readonly titleKey: string;
  readonly hintKey: string;
  /** 唯一阈值：条件指标达到该值即完成。 */
  readonly requiredCount: number;
  readonly condition: MissionCondition;
}

export interface MissionDefinition {
  readonly id: ContentId;
  readonly missionId: string;
  readonly contentVersion: string;
  readonly mapId: string;
  readonly briefingKey: string;
  readonly handId?: HandId;
  readonly objectives: readonly MissionObjectiveDef[];
}
