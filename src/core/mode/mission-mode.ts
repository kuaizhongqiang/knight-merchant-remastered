/** 任务模式初始化（M7-05）：把任务定义转为模式状态与初始目标进度。 */

import type { MissionDefinition } from '../../contracts/mission.ts';
import { createModeState, type GameModeState, type MissionRuntimeState } from './game-mode.ts';

export function createMissionModeState(mission: MissionDefinition, mapId: string): GameModeState {
  const runtime: MissionRuntimeState = {
    missionId: mission.missionId,
    currentStepIndex: 0,
    objectives: mission.objectives.map((objective) => ({
      id: objective.id,
      progress: 0,
      completed: false,
    })),
  };
  return createModeState('mission', mission.missionId, mapId, runtime);
}
