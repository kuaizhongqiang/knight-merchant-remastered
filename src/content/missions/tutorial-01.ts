/** 教学任务纯数据骨架（M7-05 增量填充；本工作包是唯一新建归属）。 */

import type { ContentEntry } from '../registry.ts';

export interface MissionObjective {
  readonly id: string;
  readonly titleKey: string;
  readonly requiredCount: number;
}

export interface MissionDef extends ContentEntry {
  readonly family: 'missions';
  readonly missionId: string;
  readonly contentVersion: string;
  readonly mapId: string;
  readonly briefingKey: string;
  readonly objectives: readonly MissionObjective[];
}

export const tutorial01Mission: MissionDef = {
  id: 'base:tutorial_01',
  family: 'missions',
  missionId: 'tutorial-01',
  contentVersion: 'base-0.1.0',
  mapId: 'versus-01',
  briefingKey: 'mission.tutorial_01.briefing',
  objectives: [],
};
