import { describe, expect, it } from 'vitest';
import {
  baseContentPack,
  findMap,
  getContentPack,
  getRecipe,
  REACHABILITY_ALLOWLIST,
  validateContentReachability,
} from '../../src/content/index.ts';
import { createRegistryFromEntries, listByFamily } from '../../src/content/registry.ts';
import { validateContentPack, type ContentPack } from '../../src/content/validate.ts';
import { versus01Map } from '../../src/content/maps/versus-01.ts';
import { tutorial01Mission } from '../../src/content/missions/tutorial-01.ts';
import {
  gatherGoodsForRole,
  isMilitaryRole,
  isSchoolTrainableRole,
  MILITARY_ROLES,
  SCHOOL_TRAINABLE_ROLES,
  type UnitRole,
} from '../../src/core/data.ts';

describe('本体最小内容包与地图/任务纯数据', () => {
  it('全部条目与引用通过 schema 校验', () => {
    expect(validateContentPack(baseContentPack)).toEqual([]);
    expect(validateContentPack(getContentPack())).toEqual([]);
  });

  it('登记开局库存所需的 base:wood 货物与全量内容集合', () => {
    const registry = createRegistryFromEntries(baseContentPack.entries);
    expect(listByFamily(registry, 'goods').map((entry) => entry.id)).toEqual([
      'base:wood',
      'base:stone',
      'base:plank',
      'base:wheat',
      'base:flour',
      'base:bread',
      'base:gold_ore',
      'base:gold',
      'base:iron_ore',
      'base:iron',
      'base:weapon',
      'base:coal',
      'base:wine',
      'base:leather',
      'base:sausage',
      'base:pig',
      'base:skin',
      'base:wooden_shield',
      'base:long_shield',
      'base:leather_armor',
      'base:iron_armament',
      'base:handaxe',
      'base:longsword',
      'base:lance',
      'base:pike',
      'base:longbow',
      'base:crossbow',
      'base:horse',
      'base:fish',
      'base:grapes',
    ]);
    expect(listByFamily(registry, 'recipes').map((entry) => entry.id)).toEqual([
      'base:plank_recipe',
      'base:flour_recipe',
      'base:bread_recipe',
      'base:farm_recipe',
      'base:gold_recipe',
      'base:iron_recipe',
      'base:weapon_recipe',
      'base:handaxe_recipe',
      'base:longbow_recipe',
      'base:lance_recipe',
      'base:wooden_shield_recipe',
      'base:leather_armor_recipe',
      'base:pig_recipe',
      'base:horse_recipe',
      'base:sausage_recipe',
      'base:leather_recipe',
      'base:iron_smithy_recipe',
      'base:metallurgist_recipe',
      'base:longsword_recipe',
      'base:crossbow_recipe',
      'base:pike_recipe',
      'base:long_shield_recipe',
      'base:iron_armament_recipe',
      'base:wine_recipe',
    ]);
    expect(listByFamily(registry, 'units').map((entry) => entry.id)).toEqual([
      'base:carrier',
      'base:builder',
      'base:woodcutter',
      'base:farmer',
      'base:miner',
      'base:soldier',
      'base:archer',
      'base:knight',
      'base:recruit',
      'base:stonemason',
      'base:carpenter',
      'base:baker',
      'base:animal_breeder',
      'base:butcher',
      'base:fisherman',
      'base:metallurgist',
      'base:blacksmith',
      'base:militia',
      'base:axe_fighter',
      'base:sword_fighter',
      'base:bowman',
      'base:crossbowman',
      'base:lance_carrier',
      'base:pikeman',
      'base:scout',
    ]);
    expect(listByFamily(registry, 'buildings').map((entry) => entry.id)).toEqual([
      'base:warehouse',
      'base:sawmill',
      'base:mill',
      'base:bakery',
      'base:mint',
      'base:woodcutter_hut',
      'base:farm',
      'base:quarry',
      'base:gold_mine',
      'base:school',
      'base:smelter',
      'base:barracks',
      'base:canteen',
      'base:iron_smithy',
      'base:weapon_smithy',
      'base:coal_mine',
      'base:iron_mine',
      'base:fisherman_hut',
      'base:armor_smithy',
      'base:stables',
      'base:metallurgist_shop',
      'base:swine_farm',
      'base:watchtower',
      'base:weapons_workshop',
      'base:armory_workshop',
      'base:butchery',
      'base:tannery',
      'base:vineyard',
    ]);
    expect(versus01Map.tiles).toHaveLength(versus01Map.width * versus01Map.height);
    expect(tutorial01Mission.mapId).toBe(versus01Map.mapId);
  });

  it('重复登记 ID 触发失败路径', () => {
    const duplicated: ContentPack = {
      ...baseContentPack,
      entries: [...baseContentPack.entries, baseContentPack.entries[0]!],
    };
    expect(validateContentPack(duplicated).join('\n')).toContain('重复内容 ID');
    expect(() => createRegistryFromEntries(duplicated.entries)).toThrow('重复');
  });

  it('两次组装顺序与内容完全一致', () => {
    expect(baseContentPack.entries.map((entry) => entry.id)).toEqual(
      getContentPack().entries.map((entry) => entry.id),
    );
  });

  it('角色能力集合覆盖原版职业/兵种且不交叉（#167）', () => {
    const originalCivilians = [
      'carrier',
      'builder',
      'stonemason',
      'woodcutter',
      'carpenter',
      'farmer',
      'baker',
      'animal_breeder',
      'butcher',
      'fisherman',
      'metallurgist',
      'blacksmith',
      'miner',
      'recruit',
    ];
    const originalMilitary = [
      'militia',
      'axe_fighter',
      'sword_fighter',
      'bowman',
      'crossbowman',
      'lance_carrier',
      'pikeman',
      'scout',
      'knight',
    ];
    for (const role of [...originalCivilians, 'soldier', 'archer']) {
      expect(SCHOOL_TRAINABLE_ROLES.has(role as UnitRole), role).toBe(
        originalCivilians.includes(role),
      );
    }
    for (const role of [...originalMilitary, 'soldier', 'archer']) {
      expect(MILITARY_ROLES.has(role as UnitRole), role).toBe(true);
      expect(isMilitaryRole(role as UnitRole), role).toBe(true);
      expect(isSchoolTrainableRole(role as UnitRole), role).toBe(false);
    }
    expect(gatherGoodsForRole('stonemason')).toEqual(['base:stone']);
    expect(gatherGoodsForRole('farmer')).toEqual(['base:wheat', 'base:grapes']);
    expect(gatherGoodsForRole('baker')).toEqual([]);
  });

  it('货物来源可达性：#178 煤与长枪可达、葡萄/鱼资源点可达且配方输入/装备无未声明缺口', () => {
    const pack = getContentPack();
    const map = findMap(pack, 'versus-01');
    expect(map).toBeDefined();
    expect(validateContentReachability(pack, map!)).toEqual([]);
    expect(map!.resourceNodes.filter((node) => node.goodId === 'base:coal').length).toBeGreaterThan(
      0,
    );
    for (const goodId of ['base:grapes', 'base:fish']) {
      expect(
        map!.resourceNodes.filter((node) => node.goodId === goodId).length,
        goodId,
      ).toBeGreaterThan(0);
    }
    expect(REACHABILITY_ALLOWLIST['base:grapes']).toBeUndefined();
    expect(gatherGoodsForRole('miner')).toEqual([
      'base:stone',
      'base:gold_ore',
      'base:iron_ore',
      'base:coal',
    ]);
    expect(getRecipe('base:pike_recipe')?.buildingId).toBe('base:weapon_smithy');
    expect(getRecipe('base:pike_recipe')?.outputs).toEqual([{ goodId: 'base:pike', quantity: 1 }]);
    const withoutCoal = {
      ...map!,
      resourceNodes: map!.resourceNodes.filter((node) => node.goodId !== 'base:coal'),
    };
    const failures = validateContentReachability(pack, withoutCoal);
    expect(failures.join('\n')).toContain('base:coal 不可达');
    const withoutGrapesAndFish = {
      ...map!,
      resourceNodes: map!.resourceNodes.filter(
        (node) => node.goodId !== 'base:grapes' && node.goodId !== 'base:fish',
      ),
      startingStock: map!.startingStock.filter(
        (entry) => entry.goodId !== 'base:grapes' && entry.goodId !== 'base:fish',
      ),
    };
    const missingGrapesFish = validateContentReachability(pack, withoutGrapesAndFish);
    expect(missingGrapesFish.join('\n')).toContain('base:grapes 不可达');
  });
});
