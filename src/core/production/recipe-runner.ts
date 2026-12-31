/** 配方执行：按配方消耗输入、计时产出；输出进入建筑成品缓冲后由生产系统转入仓库。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { GameData, RecipeInfo } from '../data.ts';
import type { BuildingState, StockItem } from '../domain.ts';

export function getRecipeForBuilding(
  building: BuildingState,
  data: GameData,
): RecipeInfo | undefined {
  const recipes = data.recipes.filter((recipe) => recipe.buildingId === building.buildingId);
  if (recipes.length === 0) return undefined;
  return recipes.find((recipe) => hasRecipeInputs(building, recipe)) ?? recipes[0];
}

export function stockQuantity(items: readonly StockItem[], goodId: ContentId): number {
  return items.find((item) => item.goodId === goodId)?.quantity ?? 0;
}

export function addStockItem(
  items: readonly StockItem[],
  goodId: ContentId,
  quantity: number,
): readonly StockItem[] {
  const index = items.findIndex((item) => item.goodId === goodId);
  if (index < 0)
    return [...items, { goodId, quantity }].sort((a, b) =>
      a.goodId < b.goodId ? -1 : a.goodId > b.goodId ? 1 : 0,
    );
  return items.map((item, current) =>
    current === index ? { ...item, quantity: item.quantity + quantity } : item,
  );
}

export function removeStockItem(
  items: readonly StockItem[],
  goodId: ContentId,
  quantity: number,
): readonly StockItem[] {
  return items
    .map((item) =>
      item.goodId === goodId ? { ...item, quantity: item.quantity - quantity } : item,
    )
    .filter((item) => item.quantity > 0);
}

export function hasRecipeInputs(building: BuildingState, recipe: RecipeInfo): boolean {
  return recipe.inputs.every(
    (input) => stockQuantity(building.inputStock, input.goodId) >= input.quantity,
  );
}

export function consumeRecipeInputs(building: BuildingState, recipe: RecipeInfo): BuildingState {
  let inputStock = building.inputStock;
  for (const input of recipe.inputs) {
    inputStock = removeStockItem(inputStock, input.goodId, input.quantity);
  }
  return { ...building, inputStock };
}

export function addRecipeOutputs(building: BuildingState, recipe: RecipeInfo): BuildingState {
  let outputStock = building.outputStock;
  for (const output of recipe.outputs) {
    outputStock = addStockItem(outputStock, output.goodId, output.quantity);
  }
  return { ...building, outputStock };
}

/** 推进 1 tick：开始新周期（消耗输入）或累加进度并在完成时生成产出。 */
export function advanceRecipe(
  building: BuildingState,
  recipe: RecipeInfo,
): { readonly building: BuildingState; readonly completed: boolean } {
  if (building.status !== 'complete') return { building, completed: false };
  if (building.productionProgress === 0) {
    if (!hasRecipeInputs(building, recipe)) return { building, completed: false };
    const consumed = consumeRecipeInputs(building, recipe);
    // ticks <= 1（含非法 <= 0 的防御口径）在同一 tick 内完成消耗、产出与进度归零。
    if (recipe.ticks <= 1) {
      const produced = addRecipeOutputs({ ...consumed, productionProgress: 0 }, recipe);
      return { building: produced, completed: true };
    }
    return {
      building: { ...consumed, productionProgress: 1 },
      completed: false,
    };
  }
  const nextProgress = building.productionProgress + 1;
  if (nextProgress < recipe.ticks) {
    return { building: { ...building, productionProgress: nextProgress }, completed: false };
  }
  const produced = addRecipeOutputs({ ...building, productionProgress: 0 }, recipe);
  return { building: produced, completed: true };
}

export function totalInputs(recipe: RecipeInfo): number {
  return recipe.inputs.reduce((sum, item) => sum + item.quantity, 0);
}

export function recipeDataFor(id: ContentId, data: GameData): RecipeInfo | undefined {
  return data.recipes.find((recipe) => recipe.id === id);
}
