/** AI 生产与招募规划：金币招募各职业与兵营新兵，金币从所属仓库货物扣除（Q-20=C）。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { GameData } from '../data.ts';
import type { AiAction } from './actions.ts';
import type { AiObservation } from './observation.ts';
import { observedStockQuantity } from './observation.ts';

export interface DesiredUnit {
  readonly unitId: ContentId;
  readonly count: number;
}

/** 原创近似（待试玩验证）：维持基础物流、采集与兵源转化所需人口。 */
export const AI_DESIRED_UNITS: readonly DesiredUnit[] = [
  { unitId: 'base:carrier', count: 6 },
  { unitId: 'base:builder', count: 2 },
  { unitId: 'base:farmer', count: 1 },
  { unitId: 'base:woodcutter', count: 2 },
  { unitId: 'base:miner', count: 2 },
  { unitId: 'base:recruit', count: 3 },
];

export const AI_RECRUIT_GOLD_GOOD: ContentId = 'base:gold';
export const AI_RECRUIT_COST = 1;
export const AI_RECRUIT_QUEUE_LIMIT = 5;
export const AI_MAX_RECRUITS_PER_THINK = 2;

export interface ProductionPlanOptions {
  readonly reserveGold?: number;
}

export function planProduction(
  observation: AiObservation,
  data: GameData,
  options: ProductionPlanOptions = {},
): readonly AiAction[] {
  const school = observation.ownBuildings
    .filter(
      (building) =>
        building.status === 'complete' &&
        data.buildings.get(building.buildingId)?.role === 'school',
    )
    .sort((left, right) => left.id - right.id)[0];
  if (school === undefined) return [];
  const queueLength = observation.ownRecruitQueue.length;
  let queueBudget = AI_RECRUIT_QUEUE_LIMIT - queueLength;
  if (queueBudget <= 0) return [];
  let goldBudget = observedStockQuantity(observation, AI_RECRUIT_GOLD_GOOD); // locked floor already excluded
  goldBudget = Math.max(0, goldBudget - (options.reserveGold ?? 0));
  const planned: AiAction[] = [];
  for (const desired of AI_DESIRED_UNITS) {
    if (planned.length >= AI_MAX_RECRUITS_PER_THINK) break;
    if (queueBudget <= 0 || goldBudget < AI_RECRUIT_COST) break;
    const alive = observation.ownUnits.filter(
      (unit) => unit.status !== 'dead' && unit.unitId === desired.unitId,
    ).length;
    const queued = observation.ownRecruitQueue.filter(
      (entry) => entry.unitId === desired.unitId,
    ).length;
    const missing = desired.count - alive - queued;
    const toTrain = Math.min(
      missing,
      AI_MAX_RECRUITS_PER_THINK - planned.length,
      queueBudget,
      goldBudget,
    );
    for (let index = 0; index < toTrain; index += 1) {
      planned.push({
        type: 'RECRUIT',
        payload: { schoolEntityId: school.id, unitId: desired.unitId },
      });
    }
    queueBudget -= toTrain;
    goldBudget -= toTrain * AI_RECRUIT_COST;
  }
  return planned;
}
