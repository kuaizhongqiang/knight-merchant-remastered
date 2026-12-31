/** 教学任务（M7-05 填充）：数据驱动目标与教学提示，覆盖修路、建造、搬运/生产、招募与吃饭供餐。 */

import type { MissionObjectiveDef } from '../../contracts/mission.ts';
import type { ContentEntry } from '../registry.ts';

export type MissionObjective = MissionObjectiveDef;

export interface MissionDef extends ContentEntry {
  readonly family: 'missions';
  readonly missionId: string;
  readonly contentVersion: string;
  readonly mapId: string;
  readonly briefingKey: string;
  readonly objectives: readonly MissionObjective[];
}

export const TUTORIAL_OBJECTIVES: readonly MissionObjective[] = [
  {
    id: 'build_road',
    titleKey: 'mission.tutorial_01.objectives.road_title',
    hintKey: 'mission.tutorial_01.objectives.road_hint',
    requiredCount: 21,
    condition: { kind: 'road_complete', count: 21 },
  },
  {
    id: 'build_sawmill',
    titleKey: 'mission.tutorial_01.objectives.sawmill_title',
    hintKey: 'mission.tutorial_01.objectives.sawmill_hint',
    requiredCount: 1,
    condition: { kind: 'building_complete', buildingId: 'base:sawmill', count: 1 },
  },
  {
    id: 'produce_plank',
    titleKey: 'mission.tutorial_01.objectives.plank_title',
    hintKey: 'mission.tutorial_01.objectives.plank_hint',
    requiredCount: 1,
    condition: { kind: 'stock_at_least', goodId: 'base:plank', quantity: 31 },
  },
  {
    id: 'build_school',
    titleKey: 'mission.tutorial_01.objectives.school_title',
    hintKey: 'mission.tutorial_01.objectives.school_hint',
    requiredCount: 1,
    condition: { kind: 'building_complete', buildingId: 'base:school', count: 1 },
  },
  {
    id: 'recruit_worker',
    titleKey: 'mission.tutorial_01.objectives.recruit_title',
    hintKey: 'mission.tutorial_01.objectives.recruit_hint',
    requiredCount: 1,
    condition: { kind: 'unit_count', unitId: 'base:recruit', count: 1 },
  },
  {
    id: 'build_canteen',
    titleKey: 'mission.tutorial_01.objectives.canteen_title',
    hintKey: 'mission.tutorial_01.objectives.canteen_hint',
    requiredCount: 1,
    condition: { kind: 'building_complete', buildingId: 'base:canteen', count: 1 },
  },
  {
    id: 'feed_workers',
    titleKey: 'mission.tutorial_01.objectives.canteen_food_title',
    hintKey: 'mission.tutorial_01.objectives.canteen_food_hint',
    requiredCount: 1,
    condition: { kind: 'canteen_food', quantity: 1 },
  },
];

export const tutorial01Mission: MissionDef = {
  id: 'base:tutorial_01',
  family: 'missions',
  missionId: 'tutorial-01',
  contentVersion: 'base-0.1.0',
  mapId: 'versus-01',
  briefingKey: 'mission.tutorial_01.briefing',
  objectives: TUTORIAL_OBJECTIVES,
};

export const MISSIONS: readonly MissionDef[] = [tutorial01Mission];
