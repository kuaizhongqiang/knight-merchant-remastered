/** 建筑解锁链：Q-08=B 以 KMR 房屋解锁顺序临时占位（KMR 事实，非原版），按阵营独立。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { WorldState } from '../systems/slots.ts';

export function completedBuildingIds(world: WorldState, handId: HandId): ReadonlySet<ContentId> {
  const ids = new Set<ContentId>();
  for (const building of world.domain?.buildings ?? []) {
    if (building.handId === handId && building.status === 'complete') {
      ids.add(building.buildingId);
    }
  }
  return ids;
}

export function isBuildingUnlocked(
  world: WorldState,
  buildingId: ContentId,
  handId: HandId,
  data: GameData,
): boolean {
  const info = data.buildings.get(buildingId);
  if (info === undefined) return false;
  const completed = completedBuildingIds(world, handId);
  return info.unlockAfter.every((prerequisite) => completed.has(prerequisite));
}

export function getAvailableBuildings(
  world: WorldState,
  handId: HandId,
  data: GameData,
): readonly ContentId[] {
  return [...data.buildings.keys()]
    .filter((id) => isBuildingUnlocked(world, id, handId, data))
    .sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
}
