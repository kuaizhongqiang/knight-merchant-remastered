/** 1 tick 完成生产（Q-17b=A）：仍按配方规则消耗输入与计时，只跳过剩余计时。 */

import type { GameData } from '../data.ts';
import type { BuildingState } from '../domain.ts';
import {
  consumeRecipeInputs,
  getRecipeForBuilding,
  hasRecipeInputs,
} from '../production/recipe-runner.ts';
import type { WorldState } from '../systems/slots.ts';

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
 * 为指定阵营的已完成建筑跳过剩余生产计时：若尚未开始周期，先按配方扣除输入；
 * 后续由生产系统在正常槽位完成产出与入仓，不重复结算材料。
 */
export function instantCompleteProduction(
  world: WorldState,
  handId: BuildingState['handId'],
  data: GameData,
): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  let next = world;
  const ids = domain.buildings
    .filter((building) => building.handId === handId && building.status === 'complete')
    .map((building) => building.id)
    .sort((left, right) => left - right);
  for (const id of ids) {
    const building = next.domain?.buildings.find((item) => item.id === id);
    if (building === undefined || building.status !== 'complete') continue;
    const recipes = data.recipes.filter((recipe) => recipe.buildingId === building.buildingId);
    if (recipes.length === 0) continue;

    let current = building;
    if (current.productionProgress === 0) {
      const recipe = recipes.find((candidate) => hasRecipeInputs(current, candidate));
      if (recipe === undefined) continue;
      current = consumeRecipeInputs(current, recipe);
      const ticks = recipe.ticks;
      current = {
        ...current,
        productionProgress: Math.max(1, ticks - 1),
      };
      next = replaceBuilding(next, current);
      continue;
    }
    const recipe = getRecipeForBuilding(current, data);
    if (recipe === undefined) continue;
    current = {
      ...current,
      productionProgress: Math.max(current.productionProgress, 1, recipe.ticks - 1),
    };
    next = replaceBuilding(next, current);
  }
  return next;
}
