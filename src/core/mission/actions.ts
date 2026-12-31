/** 任务动作：把目标完成/胜负结果转换为领域事件与幂等状态写入。 */

import type { DomainEvent } from '../../contracts/events.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameModeState, MissionRuntimeState } from '../mode/game-mode.ts';
import { finalizeVictory } from '../mode/game-mode.ts';
import type { WorldState } from '../systems/slots.ts';

export function buildMissionProgressEvent(
  tick: number,
  handId: HandId,
  objectiveId: string,
): DomainEvent {
  return {
    tick,
    type: 'world_notice',
    code: `objective_completed:${objectiveId}`,
    messageKey: 'alert.objective_completed',
    handId,
  };
}

export function buildMissionFinishedEvent(
  tick: number,
  handId: HandId,
  outcome: 'victory' | 'defeat',
  reason: string,
): DomainEvent {
  void reason;
  return {
    tick,
    type: 'world_notice',
    code: outcome === 'victory' ? 'mission_victory' : 'mission_defeat',
    messageKey: outcome === 'victory' ? 'alert.mission_victory' : 'alert.mission_defeat',
    handId,
  };
}

export function withMissionRuntime(world: WorldState, runtime: MissionRuntimeState): WorldState {
  const mode = world.mode;
  if (mode === undefined) return world;
  return { ...world, mode: { ...mode, mission: runtime } };
}

export function finishMission(
  world: WorldState,
  outcome: 'victory' | 'defeat',
  winnerHandId: HandId | null,
  reason: string,
  tick: number,
): WorldState {
  const mode: GameModeState | undefined = world.mode;
  if (mode === undefined || mode.victory.finished) return world;
  return {
    ...world,
    mode: finalizeVictory(mode, { outcome, winnerHandId, reason }, tick),
  };
}
