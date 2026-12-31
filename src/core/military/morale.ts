/** 士气与溃退：整数士气 0–100，伤亡降低士气，低于阈值溃退，脱离战斗缓慢恢复。 */

import type { SquadState } from '../domain.ts';

export const MORALE_MAX = 100;
export const MORALE_ROUT_THRESHOLD = 25;
export const MORALE_CASUALTY_PENALTY = 15;
export const MORALE_RECOVERY_PER_TICK = 1;

export function clampMorale(value: number): number {
  return Math.max(0, Math.min(MORALE_MAX, value));
}

export function applyCasualtyMorale(squad: SquadState, casualties: number): SquadState {
  if (casualties <= 0) return squad;
  return {
    ...squad,
    morale: clampMorale(squad.morale - casualties * MORALE_CASUALTY_PENALTY),
  };
}

/** 受到伤害同样侵蚀士气（每点伤害 1 点士气）。 */
export function applyDamageMorale(squad: SquadState, damage: number): SquadState {
  if (damage <= 0) return squad;
  return { ...squad, morale: clampMorale(squad.morale - damage) };
}

export function recoverMorale(squad: SquadState): SquadState {
  if (squad.targetSquadId !== null) return squad;
  const morale = clampMorale(squad.morale + MORALE_RECOVERY_PER_TICK);
  const combatStatus =
    squad.combatStatus === 'routed' && morale >= MORALE_ROUT_THRESHOLD
      ? ('idle' as const)
      : squad.combatStatus === 'engaged' && morale >= MORALE_MAX
        ? ('idle' as const)
        : squad.combatStatus;
  const changedMorale = morale !== squad.morale;
  const changedStatus = combatStatus !== squad.combatStatus;
  if (!changedMorale && !changedStatus) return squad;
  return {
    ...squad,
    ...(changedMorale ? { morale } : {}),
    ...(combatStatus !== undefined && changedStatus ? { combatStatus } : {}),
  };
}

export function shouldRout(squad: SquadState): boolean {
  return squad.morale < MORALE_ROUT_THRESHOLD;
}

/** 溃退：清除攻击目标并保留小队状态（标记 combatStatus=routed），士气恢复后重新待命。 */
export function routSquad(squad: SquadState): SquadState {
  return { ...squad, targetSquadId: null, combatStatus: 'routed' };
}

export function squadMorale(squad: SquadState): number {
  return clampMorale(squad.morale);
}
