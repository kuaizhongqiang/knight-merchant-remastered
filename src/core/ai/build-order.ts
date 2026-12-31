/** 标准难度 AI 建造顺序：在解锁链内按固定优先级补齐基础经济、金币链与军事建筑。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { GameData } from '../data.ts';
import type { AiObservation } from './observation.ts';

export interface BuildOrderEntry {
  readonly buildingId: ContentId;
  readonly count: number;
}

/** 原创近似（待试玩验证）：先生产、再人口与供给，随后金币/军备与兵营，最后补齐食物自给链。 */
export const AI_BUILD_ORDER: readonly BuildOrderEntry[] = [
  { buildingId: 'base:sawmill', count: 1 },
  { buildingId: 'base:school', count: 1 },
  { buildingId: 'base:canteen', count: 1 },
  { buildingId: 'base:mint', count: 1 },
  { buildingId: 'base:gold_mine', count: 1 },
  { buildingId: 'base:smelter', count: 1 },
  { buildingId: 'base:barracks', count: 1 },
  { buildingId: 'base:farm', count: 1 },
  { buildingId: 'base:mill', count: 1 },
  { buildingId: 'base:bakery', count: 1 },
];

export function aiCompletedBuildingIds(observation: AiObservation): ReadonlySet<ContentId> {
  return new Set(
    observation.ownBuildings
      .filter((building) => building.status === 'complete')
      .map((building) => building.buildingId),
  );
}

export function existingBuildingCount(observation: AiObservation, buildingId: ContentId): number {
  return observation.ownBuildings.filter((building) => building.buildingId === buildingId).length;
}

export function isUnlocked(
  observation: AiObservation,
  buildingId: ContentId,
  data: GameData,
): boolean {
  const info = data.buildings.get(buildingId);
  if (info === undefined) return false;
  const completed = aiCompletedBuildingIds(observation);
  return info.unlockAfter.every((prerequisite) => completed.has(prerequisite));
}

/** 返回下一个应尝试放置的建筑；当前建筑未完工时等待，若尚未解锁则等待前置建筑完工。 */
export function nextBuildTarget(observation: AiObservation, data: GameData): ContentId | null {
  for (const entry of AI_BUILD_ORDER) {
    const completed = observation.ownBuildings.filter(
      (building) => building.buildingId === entry.buildingId && building.status === 'complete',
    ).length;
    if (completed >= entry.count) continue;
    if (existingBuildingCount(observation, entry.buildingId) > 0) return null;
    if (!isUnlocked(observation, entry.buildingId, data)) return null;
    return entry.buildingId;
  }
  return null;
}
