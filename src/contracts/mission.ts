/** 数据驱动任务目标与条件契约（M7-05：原语集合，不引入通用脚本语言）。 */

import type { ContentId } from './ids.ts';
import type { HandId } from './world.ts';

export type MissionCondition =
  | {
      readonly kind: 'stock_at_least';
      readonly goodId: ContentId;
      readonly quantity: number;
    }
  | {
      readonly kind: 'building_complete';
      readonly buildingId: ContentId;
      readonly count: number;
    }
  | {
      readonly kind: 'road_complete';
      readonly count: number;
    }
  | {
      readonly kind: 'unit_count';
      readonly unitId: ContentId;
      readonly count: number;
    }
  | {
      readonly kind: 'canteen_food';
      readonly quantity: number;
    };

export interface MissionObjectiveDef {
  readonly id: string;
  readonly titleKey: string;
  readonly hintKey: string;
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
