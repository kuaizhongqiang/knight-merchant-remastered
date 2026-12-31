/**
 * 配方内容定义：M4-01 首次登记生产链（原木→木板、小麦→面粉→面包）与金币两步链（金矿石→金币）。
 * 2026-12-31（#167）：按原版 26 栋建筑作业链补全配方（KMR House 索引对应建筑）：
 * 武器/盔甲工坊、养猪场/马厩/屠宰场/制革坊、炼铁厂/炼金厂、武器/盔甲铁匠铺、葡萄园；
 * 数值（投入产出数量/耗时）未核验项按占位值并待 P-4 锁定；既有 `mint`/`smelter` 配方保留兼容。
 */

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
    // 原创近似（待试玩核验）：农舍以 1 份小麦作种，40 tick 后收获 2 份小麦，形成再生食物链起点。
    id: 'base:farm_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.farm_recipe',
    buildingId: 'base:farm',
    inputs: [{ goodId: 'base:wheat', quantity: 1 }],
    outputs: [{ goodId: 'base:wheat', quantity: 2 }],
    ticks: 40,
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
  {
    // 武器工坊：木板×2 → 手斧 / 长弓 / 长矛（三选一，对应原版 Weapons workshop）。
    id: 'base:handaxe_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.handaxe_recipe',
    buildingId: 'base:weapons_workshop',
    inputs: [{ goodId: 'base:plank', quantity: 2 }],
    outputs: [{ goodId: 'base:handaxe', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:longbow_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.longbow_recipe',
    buildingId: 'base:weapons_workshop',
    inputs: [{ goodId: 'base:plank', quantity: 2 }],
    outputs: [{ goodId: 'base:longbow', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:lance_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.lance_recipe',
    buildingId: 'base:weapons_workshop',
    inputs: [{ goodId: 'base:plank', quantity: 2 }],
    outputs: [{ goodId: 'base:lance', quantity: 1 }],
    ticks: 10,
  },
  {
    // 盔甲工坊：木板×1 → 木盾；皮革×1 → 皮甲（对应原版 Armory workshop）。
    id: 'base:wooden_shield_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.wooden_shield_recipe',
    buildingId: 'base:armory_workshop',
    inputs: [{ goodId: 'base:plank', quantity: 1 }],
    outputs: [{ goodId: 'base:wooden_shield', quantity: 1 }],
    ticks: 10,
  },
  {
    id: 'base:leather_armor_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.leather_armor_recipe',
    buildingId: 'base:armory_workshop',
    inputs: [{ goodId: 'base:leather', quantity: 1 }],
    outputs: [{ goodId: 'base:leather_armor', quantity: 1 }],
    ticks: 10,
  },
  {
    // 养猪场：小麦（原版 Corn）×1 → 猪 + 生皮（原版 4 轮喂养序列，耗时为占位）。
    id: 'base:pig_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.pig_recipe',
    buildingId: 'base:swine_farm',
    inputs: [{ goodId: 'base:wheat', quantity: 1 }],
    outputs: [
      { goodId: 'base:pig', quantity: 1 },
      { goodId: 'base:skin', quantity: 1 },
    ],
    ticks: 20,
  },
  {
    id: 'base:horse_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.horse_recipe',
    buildingId: 'base:stables',
    inputs: [{ goodId: 'base:wheat', quantity: 1 }],
    outputs: [{ goodId: 'base:horse', quantity: 1 }],
    ticks: 20,
  },
  {
    id: 'base:sausage_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.sausage_recipe',
    buildingId: 'base:butchery',
    inputs: [{ goodId: 'base:pig', quantity: 1 }],
    outputs: [{ goodId: 'base:sausage', quantity: 1 }],
    ticks: 15,
  },
  {
    id: 'base:leather_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.leather_recipe',
    buildingId: 'base:tannery',
    inputs: [{ goodId: 'base:skin', quantity: 1 }],
    outputs: [{ goodId: 'base:leather', quantity: 1 }],
    ticks: 15,
  },
  {
    // 炼铁厂：铁矿石×1 + 煤×1 → 铁×1（对应原版 Iron Smithy）。
    id: 'base:iron_smithy_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.iron_smithy_recipe',
    buildingId: 'base:iron_smithy',
    inputs: [
      { goodId: 'base:iron_ore', quantity: 1 },
      { goodId: 'base:coal', quantity: 1 },
    ],
    outputs: [{ goodId: 'base:iron', quantity: 1 }],
    ticks: 10,
  },
  {
    // 炼金厂：金矿石×1 + 煤×1 → 金币×1（对应原版 Metallurgist's）。
    id: 'base:metallurgist_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.metallurgist_recipe',
    buildingId: 'base:metallurgist_shop',
    inputs: [
      { goodId: 'base:gold_ore', quantity: 1 },
      { goodId: 'base:coal', quantity: 1 },
    ],
    outputs: [{ goodId: 'base:gold', quantity: 1 }],
    ticks: 15,
  },
  {
    // 武器铁匠铺：铁×1 + 煤×1 → 长剑 / 长枪 / 弩（三选一）。
    id: 'base:longsword_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.longsword_recipe',
    buildingId: 'base:weapon_smithy',
    inputs: [
      { goodId: 'base:iron', quantity: 1 },
      { goodId: 'base:coal', quantity: 1 },
    ],
    outputs: [{ goodId: 'base:longsword', quantity: 1 }],
    ticks: 15,
  },
  {
    id: 'base:crossbow_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.crossbow_recipe',
    buildingId: 'base:weapon_smithy',
    inputs: [
      { goodId: 'base:iron', quantity: 1 },
      { goodId: 'base:coal', quantity: 1 },
    ],
    outputs: [{ goodId: 'base:crossbow', quantity: 1 }],
    ticks: 15,
  },
  {
    id: 'base:pike_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.pike_recipe',
    buildingId: 'base:weapon_smithy',
    inputs: [
      { goodId: 'base:iron', quantity: 1 },
      { goodId: 'base:coal', quantity: 1 },
    ],
    outputs: [{ goodId: 'base:pike', quantity: 1 }],
    ticks: 15,
  },
  {
    // 盔甲铁匠铺：铁×1 + 煤×1 → 长盾 / 铁甲。
    id: 'base:long_shield_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.long_shield_recipe',
    buildingId: 'base:armor_smithy',
    inputs: [
      { goodId: 'base:iron', quantity: 1 },
      { goodId: 'base:coal', quantity: 1 },
    ],
    outputs: [{ goodId: 'base:long_shield', quantity: 1 }],
    ticks: 15,
  },
  {
    id: 'base:iron_armament_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.iron_armament_recipe',
    buildingId: 'base:armor_smithy',
    inputs: [
      { goodId: 'base:iron', quantity: 1 },
      { goodId: 'base:coal', quantity: 1 },
    ],
    outputs: [{ goodId: 'base:iron_armament', quantity: 1 }],
    ticks: 15,
  },
  {
    id: 'base:wine_recipe',
    family: 'recipes',
    nameKey: 'content.recipe.wine_recipe',
    buildingId: 'base:vineyard',
    inputs: [{ goodId: 'base:grapes', quantity: 1 }],
    outputs: [{ goodId: 'base:wine', quantity: 1 }],
    ticks: 15,
  },
];

export function getRecipe(id: ContentId): RecipeDef | undefined {
  return RECIPES.find((recipe) => recipe.id === id);
}
