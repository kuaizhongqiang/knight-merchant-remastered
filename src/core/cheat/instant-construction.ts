/** 1 tick 完成建造（Q-17b=A）：仍按施工规则结算材料并校验入口连通，只跳过计时。 */

import type { GameData } from '../data.ts';
import type { BuildingState } from '../domain.ts';
import { isEntranceConnected } from '../buildings/entrance.ts';
import { completeConstruction } from '../construction/construction-state.ts';
import { remainingMaterials } from '../construction/material-reservation.ts';
import { removeGoods } from '../inventory/inventory.ts';
import { completeRoad } from '../roads/road-system.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

function replaceBuilding(world: WorldState, building: BuildingState): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  return {
    ...world,
    domain: {
      ...domain,
      buildings: domain.buildings.map((item) => (item.id === building.id ? building : item)),
    },
  };
}

/**
 * 立即完成指定阵营的建造与在建道路：
 * - 建筑必须入口连通且仓库中有足够未锁定材料；材料按成本从仓库扣除后直接完工。
 * - 道路按规划时已扣材料结算，完工后并入连通分量。
 */
export function instantCompleteConstruction(
  world: WorldState,
  handId: BuildingState['handId'],
  data: GameData,
  context?: SystemContext,
): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  let next = world;
  const ids = domain.buildings
    .filter((building) => building.handId === handId && building.status !== 'complete')
    .map((building) => building.id)
    .sort((left, right) => left - right);
  for (const id of ids) {
    const building = next.domain?.buildings.find((item) => item.id === id);
    if (building === undefined || building.status === 'complete') continue;
    if (!isEntranceConnected(next, building, data)) continue;
    const remaining = remainingMaterials(building, data);
    let paid = next;
    let affordable = true;
    for (const item of remaining) {
      const removed = removeGoods(paid, building.handId, item.goodId, item.quantity);
      if (removed.reason !== null) {
        affordable = false;
        break;
      }
      paid = removed.world;
    }
    if (!affordable) continue;
    const completed = completeConstruction(
      paid.domain!.buildings.find((item) => item.id === id) ?? building,
    );
    next = replaceBuilding(paid, completed);
    context?.events.push({
      tick: context.tick,
      type: 'world_notice',
      code: 'construction_complete',
      messageKey: 'alert.construction_complete',
      handId,
    });
  }
  const roads = (next.domain?.roads.cells ?? [])
    .filter((cell) => cell.handId === handId && cell.status !== 'complete')
    .map((cell) => ({ x: cell.x, y: cell.y }))
    .sort((left, right) => (left.y !== right.y ? left.y - right.y : left.x - right.x));
  for (const point of roads) {
    next = completeRoad(next, point.x, point.y);
  }
  return next;
}
