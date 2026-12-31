import { describe, expect, it } from 'vitest';
import { baseContentPack, getContentPack } from '../../src/content/index.ts';
import { createRegistryFromEntries, listByFamily } from '../../src/content/registry.ts';
import { validateContentPack, type ContentPack } from '../../src/content/validate.ts';
import { versus01Map } from '../../src/content/maps/versus-01.ts';
import { tutorial01Mission } from '../../src/content/missions/tutorial-01.ts';

describe('本体最小内容包与地图/任务纯数据', () => {
  it('全部条目与引用通过 schema 校验', () => {
    expect(validateContentPack(baseContentPack)).toEqual([]);
    expect(validateContentPack(getContentPack())).toEqual([]);
  });

  it('登记开局库存所需的 base:wood 货物与最小集合', () => {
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
    ]);
    expect(listByFamily(registry, 'recipes').map((entry) => entry.id)).toEqual([
      'base:plank_recipe',
      'base:flour_recipe',
      'base:bread_recipe',
      'base:farm_recipe',
      'base:gold_recipe',
      'base:iron_recipe',
      'base:weapon_recipe',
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
});
