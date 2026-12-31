/** 任务系统：每 tick 评估数据驱动目标、更新进度并触发胜负（不绕过统一胜负状态）。 */

import type { MissionDefinition } from '../../contracts/mission.ts';
import type { GameData } from '../data.ts';
import type { MissionObjectiveProgress, MissionRuntimeState } from '../mode/game-mode.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';
import {
  buildMissionFinishedEvent,
  buildMissionProgressEvent,
  finishMission,
  withMissionRuntime,
} from './actions.ts';
import { evaluateMissionProgress, resolveMissionHand } from './objectives.ts';
import { currentStepIndex, evaluateMissionFailure, evaluateTransitions } from './triggers.ts';

export function createMissionRuntime(mission: MissionDefinition): MissionRuntimeState {
  return {
    missionId: mission.missionId,
    currentStepIndex: 0,
    objectives: mission.objectives.map((objective) => ({
      id: objective.id,
      progress: 0,
      completed: false,
    })),
  };
}

export function findMission(data: GameData, missionId: string): MissionDefinition | undefined {
  return data.missions?.get(missionId);
}

export function advanceMission(
  world: WorldState,
  data: GameData,
  context?: SystemContext,
): WorldState {
  const mode = world.mode;
  if (mode === undefined || mode.kind !== 'mission' || mode.mission === undefined) return world;
  if (mode.victory.finished) return world;
  const mission = findMission(data, mode.mission.missionId);
  if (mission === undefined) return world;
  const handId = resolveMissionHand(world, mission);
  const previous = mode.mission.objectives;
  const evaluated = evaluateMissionProgress(mission, world, handId, data);
  // 已完成目标保持完成（教学进度不回退），进度显示为上限值。
  const nextProgress: readonly MissionObjectiveProgress[] = evaluated.map((entry) => {
    const prior = previous.find((item) => item.id === entry.id);
    if (prior?.completed === true) {
      return { ...prior, progress: Math.max(prior.progress, entry.progress) };
    }
    return entry;
  });
  const transitions = evaluateTransitions(mission, previous, nextProgress);
  const runtime: MissionRuntimeState = {
    ...mode.mission,
    currentStepIndex: currentStepIndex(mission, nextProgress),
    objectives: nextProgress,
  };
  let next = withMissionRuntime(world, runtime);
  for (const objectiveId of transitions.newlyCompletedIds) {
    context?.events.push(buildMissionProgressEvent(context.tick, handId, objectiveId));
  }
  if (transitions.allCompleted) {
    next = finishMission(next, 'victory', handId, 'all_objectives', context?.tick ?? world.tick);
    context?.events.push(
      buildMissionFinishedEvent(context?.tick ?? world.tick, handId, 'victory', 'all_objectives'),
    );
    return next;
  }
  const failure = evaluateMissionFailure(next, handId);
  if (failure !== null) {
    next = finishMission(next, 'defeat', null, failure, context?.tick ?? world.tick);
    context?.events.push(
      buildMissionFinishedEvent(context?.tick ?? world.tick, handId, 'defeat', failure),
    );
  }
  return next;
}

export function createMissionSystem(data: GameData) {
  return {
    handleTick(world: WorldState, context: SystemContext): WorldState {
      return advanceMission(world, data, context);
    },
  };
}
