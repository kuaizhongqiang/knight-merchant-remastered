/** 任务触发器：目标完成边沿与失败条件判定（幂等、确定性）。 */

import type { MissionDefinition } from '../../contracts/mission.ts';
import type { MissionObjectiveProgress } from '../mode/game-mode.ts';
import { hasCompleteWarehouse } from '../inventory/warehouse.ts';
import type { HandId } from '../../contracts/world.ts';
import type { WorldState } from '../systems/slots.ts';

export interface ObjectiveTransition {
  readonly completedIds: readonly string[];
  readonly newlyCompletedIds: readonly string[];
  readonly allCompleted: boolean;
}

export function evaluateTransitions(
  mission: MissionDefinition,
  previous: readonly MissionObjectiveProgress[],
  next: readonly MissionObjectiveProgress[],
): ObjectiveTransition {
  const previousCompleted = new Set(
    previous.filter((objective) => objective.completed).map((objective) => objective.id),
  );
  const completedIds = next
    .filter((objective) => objective.completed)
    .map((objective) => objective.id);
  const newlyCompletedIds = completedIds.filter((id) => !previousCompleted.has(id));
  const allCompleted = mission.objectives.every((objective) => completedIds.includes(objective.id));
  return { completedIds, newlyCompletedIds, allCompleted };
}

export type MissionFailureReason = 'warehouse_lost' | 'no_units' | null;

export function evaluateMissionFailure(world: WorldState, handId: HandId): MissionFailureReason {
  const domain = world.domain;
  if (domain === undefined) return 'no_units';
  if (!hasCompleteWarehouse(world, handId)) return 'warehouse_lost';
  const aliveUnits = domain.units.filter(
    (unit) => unit.handId === handId && unit.status !== 'dead',
  );
  return aliveUnits.length === 0 ? 'no_units' : null;
}

export function currentStepIndex(
  mission: MissionDefinition,
  progress: readonly MissionObjectiveProgress[],
): number {
  const index = mission.objectives.findIndex((objective) => {
    const entry = progress.find((item) => item.id === objective.id);
    return entry === undefined || !entry.completed;
  });
  return index < 0 ? Math.max(0, mission.objectives.length - 1) : index;
}
