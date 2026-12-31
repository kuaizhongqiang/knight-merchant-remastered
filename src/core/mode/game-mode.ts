/** 模式注册与状态（M7-01：对战/任务共用模式、胜负状态，纳入状态哈希与存档）。 */

import type { HandId } from '../../contracts/world.ts';

export type GameModeKind = 'versus' | 'mission';

export type VictoryOutcome = 'playing' | 'victory' | 'defeat' | 'draw';

export interface VictoryState {
  readonly finished: boolean;
  readonly outcome: VictoryOutcome;
  readonly winnerHandId: HandId | null;
  readonly reason: string | null;
  readonly tick: number | null;
}

export interface MissionObjectiveProgress {
  readonly id: string;
  readonly progress: number;
  readonly completed: boolean;
}

export interface MissionRuntimeState {
  readonly missionId: string;
  readonly currentStepIndex: number;
  readonly objectives: readonly MissionObjectiveProgress[];
}

export interface GameModeState {
  readonly kind: GameModeKind;
  readonly modeId: string;
  readonly mapId: string;
  readonly victory: VictoryState;
  readonly mission?: MissionRuntimeState;
}

export const GAME_MODE_KINDS: readonly GameModeKind[] = ['versus', 'mission'];
export const VICTORY_OUTCOMES: readonly VictoryOutcome[] = ['playing', 'victory', 'defeat', 'draw'];

export function createPlayingVictory(): VictoryState {
  return { finished: false, outcome: 'playing', winnerHandId: null, reason: null, tick: null };
}

export function createModeState(
  kind: GameModeKind,
  modeId: string,
  mapId: string,
  mission?: MissionRuntimeState,
): GameModeState {
  return {
    kind,
    modeId,
    mapId,
    victory: createPlayingVictory(),
    ...(mission !== undefined ? { mission } : {}),
  };
}

export function cloneModeState(mode: GameModeState): GameModeState {
  return {
    ...mode,
    victory: { ...mode.victory },
    ...(mode.mission !== undefined
      ? {
          mission: {
            ...mode.mission,
            objectives: mode.mission.objectives.map((objective) => ({ ...objective })),
          },
        }
      : {}),
  };
}

export function isMatchFinished(mode: GameModeState | undefined): boolean {
  return mode?.victory.finished === true;
}

/** 胜负幂等：对局结束后忽略重复/冲突的结束评估。 */
export function finalizeVictory(
  mode: GameModeState,
  evaluation: {
    readonly outcome: Exclude<VictoryOutcome, 'playing'>;
    readonly winnerHandId: HandId | null;
    readonly reason: string;
  },
  tick: number,
): GameModeState {
  if (mode.victory.finished) return mode;
  return {
    ...mode,
    victory: {
      finished: true,
      outcome: evaluation.outcome,
      winnerHandId: evaluation.winnerHandId,
      reason: evaluation.reason,
      tick,
    },
  };
}
