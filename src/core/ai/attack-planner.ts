/** AI 攻击决策：仅对当前可见敌方小队编组与下达攻击命令（Q-06=B）。 */

import type { GameData } from '../data.ts';
import type { AiAction } from './actions.ts';
import type { AiObservation } from './observation.ts';
import { rankAttackTargets } from './score.ts';
import {
  AI_MAX_SQUAD_SIZE,
  AI_MIN_SQUAD_SIZE,
  availableMilitaryUnitIds,
  chooseFormation,
} from './tactics.ts';

export function planAttack(observation: AiObservation, data: GameData): readonly AiAction[] {
  const actions: AiAction[] = [];
  const available = availableMilitaryUnitIds(observation, data);
  if (available.length >= AI_MIN_SQUAD_SIZE) {
    const memberIds = available.slice(0, AI_MAX_SQUAD_SIZE);
    actions.push({
      type: 'FORM_SQUAD',
      payload: { unitIds: memberIds, formation: chooseFormation() },
    });
  }
  const targets = observation.visibleEnemySquads.filter(
    (squad) => squad.handId !== observation.handId && squad.visibleUnitCount > 0,
  );
  if (targets.length === 0) return actions;
  for (const squad of observation.ownSquads) {
    if (squad.targetSquadId !== null) continue;
    if (squad.morale < 30) continue;
    const ranked = rankAttackTargets(observation, squad, targets);
    const target = ranked[0];
    if (target === undefined) continue;
    actions.push({
      type: 'ORDER_ATTACK',
      payload: { squadId: squad.id, targetSquadId: target.id },
    });
    break;
  }
  return actions;
}
