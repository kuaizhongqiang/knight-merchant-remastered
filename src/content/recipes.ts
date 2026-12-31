/** 配方内容定义：M4-01 首次登记生产链（原木→木板、小麦→面粉→面包）与金币两步链（金矿石→金币）。 */

import type { ContentId } from '../contracts/ids.ts';
import type { ContentEntry } from './registry.ts';

export interface RecipeCostItem {
  readonly goodId: ContentId;
  readonly quantity: number;
}

export interface RecipeDef extends ContentEntry {
  readonly family: 'recipes';
  readonly nameKey: string;
  readonly buildingId: ContentId;
  readonly inputs: readonly RecipeCostItem[];
  readonly outputs: readonly RecipeCostItem[];
  readonly ticks: number;
}

/** 数值为原创近似（待核验）：原版公示耗时未核验，先按 10 tick/件占位。 */
export const RECIPES: readonly RecipeDef[] = [
  {
    id: 'base:plank_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.plank_recipe',
    buildingId: 'base:sawmill',
    inputs: [{ goodId: 'base:wood', quantity: 1 }],
    outputs: [{ goodId: 'base:plank', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:flour_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.flour_recipe',
    buildingId: 'base:mill',
    inputs: [{ goodId: 'base:wheat', quantity: 1 }],
    outputs: [{ goodId: 'base:flour', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:bread_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.bread_recipe',
    buildingId: 'base:bakery',
    inputs: [{ goodId: 'base:flour', quantity: 1 }],
    outputs: [{ goodId: 'base:bread', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:gold_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.gold_recipe',
    buildingId: 'base:mint',
    inputs: [{ goodId: 'base:gold_ore', quantity: 1 }],
    outputs: [{ goodId: 'base:gold', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:iron_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.iron_recipe',
    buildingId: 'base:smelter',
    inputs: [{ goodId: 'base:iron_ore', quantity: 1 }],
    outputs: [{ goodId: 'base:iron', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:weapon_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.weapon_recipe',
    buildingId: 'base:smelter',
    inputs: [{ goodId: 'base:iron', quantity: 1 }],
    outputs: [{ goodId: 'base:weapon', quantity: 1 }],
    ticks: 10,
  },
];

export function getRecipe(id: ContentId): RecipeDef | undefined {
  return RECIPES.find((recipe) => recipe.id === id);
}
