/** 配方注册表骨架：M4-01 起首次登记生产链与金币链配方，本工作包不登记条目。 */

import type { ContentId } from '../contracts/ids.ts';
import type { ContentEntry } from './registry.ts';

export interface RecipeDef extends ContentEntry {
  readonly family: 'recipes';
  readonly nameKey: string;
}

export const RECIPES: readonly RecipeDef[] = [];

export function getRecipe(id: ContentId): RecipeDef | undefined {
  return RECIPES.find((recipe) => recipe.id === id);
}
