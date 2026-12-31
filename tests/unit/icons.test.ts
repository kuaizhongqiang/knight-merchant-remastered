import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUILDINGS, GOODS } from '../../src/content/index.ts';

const root = process.cwd();
const iconsSvg = readFileSync(join(root, 'mockups/shared/icons.svg'), 'utf8');

const GOOD_ICON: Readonly<Record<string, string>> = {
  'base:wood': 'icon-log',
  'base:stone': 'icon-stone',
  'base:plank': 'icon-plank',
  'base:wheat': 'icon-wheat',
  'base:flour': 'icon-flour',
  'base:bread': 'icon-bread',
  'base:gold_ore': 'icon-gold-ore',
  'base:gold': 'icon-gold',
  'base:iron_ore': 'icon-iron-ore',
  'base:iron': 'icon-iron',
  'base:weapon': 'icon-sword',
  'base:coal': 'icon-coal',
  'base:wine': 'icon-wine',
  'base:leather': 'icon-leather',
  'base:sausage': 'icon-sausage',
  'base:pig': 'icon-pig',
  'base:skin': 'icon-skin',
  'base:wooden_shield': 'icon-shield',
  'base:long_shield': 'icon-shield',
  'base:leather_armor': 'icon-leather-armor',
  'base:iron_armament': 'icon-iron-armament',
  'base:handaxe': 'icon-axe',
  'base:longsword': 'icon-sword',
  'base:lance': 'icon-lance',
  'base:pike': 'icon-pike',
  'base:longbow': 'icon-bow',
  'base:crossbow': 'icon-crossbow',
  'base:horse': 'icon-horse',
  'base:fish': 'icon-fish',
  'base:grapes': 'icon-grapes',
};

const BUILDING_ROLE_ICON: Readonly<Record<string, string>> = {
  warehouse: 'icon-storehouse',
  sawmill: 'icon-sawmill',
  mill: 'icon-mill',
  bakery: 'icon-bakery',
  woodcutter: 'icon-woodcutter',
  quarry: 'icon-quarry',
  school: 'icon-school',
  barracks: 'icon-barracks',
  canteen: 'icon-inn',
  mint: 'icon-gold',
  farm: 'icon-barn',
  gold_mine: 'icon-mine',
  smelter: 'icon-workshop',
  iron_smithy: 'icon-workshop',
  weapon_smithy: 'icon-sword',
  coal_mine: 'icon-mine',
  iron_mine: 'icon-mine',
  armor_smithy: 'icon-shield',
  stables: 'icon-barn',
  metallurgist_shop: 'icon-workshop',
  swine_farm: 'icon-barn',
  watchtower: 'icon-tower',
  weapons_workshop: 'icon-axe',
  armory_workshop: 'icon-shield',
  vineyard: 'icon-grapes',
  fisherman_hut: 'icon-fisherman-hut',
  butchery: 'icon-butchery',
  tannery: 'icon-tannery',
};

const RESOURCE_ICON = [
  'icon-resource-wood',
  'icon-resource-wheat',
  'icon-resource-stone',
  'icon-resource-gold-ore',
  'icon-resource-iron-ore',
  'icon-resource-coal',
] as const;

const STALL_ICON = [
  'icon-status-no-materials',
  'icon-status-no-road',
  'icon-status-no-worker',
  'icon-status-workers-eating',
  'icon-status-warehouse-full',
  'icon-status-no-input',
  'icon-status-no-food',
  'icon-status-no-equipment',
  'icon-status-no-recruit',
] as const;

function symbols(): readonly string[] {
  return [...iconsSvg.matchAll(/<symbol id="([^"]+)"/g)].map((match) => match[1]!);
}

describe('Issue #165 mockup 图标与内容键对齐', () => {
  it('icons.svg 含 95 个唯一 symbol，全部为 48×48 currentColor 线性图标', () => {
    const ids = symbols();
    expect(ids).toHaveLength(95);
    expect(new Set(ids).size).toBe(ids.length);
    expect(iconsSvg).not.toMatch(/(?:fill|stroke|stop-color)="#[0-9a-fA-F]{3,8}"/);
    expect(iconsSvg).not.toMatch(/(?:fill|stroke)="(?:rgb|hsl)\(/);
    const blocks = iconsSvg.match(/<symbol[\s\S]*?<\/symbol>/g) ?? [];
    expect(blocks).toHaveLength(95);
    for (const block of blocks) {
      expect(block).toContain('viewBox="0 0 48 48"');
      expect(block).toContain('currentColor');
    }
  });

  it('30 货物、6 资源、28 建筑 role、9 类停工原因都有对应 symbol', () => {
    const ids = new Set(symbols());
    expect(GOODS).toHaveLength(30);
    for (const good of GOODS) {
      const icon = GOOD_ICON[good.id];
      expect(icon, good.id).toBeDefined();
      expect(ids.has(icon!), `${good.id} -> ${icon}`).toBe(true);
    }
    expect(BUILDINGS).toHaveLength(28);
    for (const building of BUILDINGS) {
      const icon = BUILDING_ROLE_ICON[building.role];
      expect(icon, building.role).toBeDefined();
      expect(ids.has(icon!), `${building.role} -> ${icon}`).toBe(true);
    }
    expect(Object.keys(BUILDING_ROLE_ICON)).toHaveLength(28);
    for (const icon of [...RESOURCE_ICON, ...STALL_ICON]) {
      expect(ids.has(icon), icon).toBe(true);
    }
  });

  it('mockup 页面引用的 icons.svg symbol 全部存在', () => {
    const ids = new Set(symbols());
    const pages = [
      'mockups/styleguide/index.html',
      'mockups/hud/index.html',
      'mockups/build-production/index.html',
      'mockups/management/index.html',
      'mockups/cheat-console/index.html',
      'mockups/flows/index.html',
      'mockups/classic/index.html',
    ];
    for (const page of pages) {
      const html = readFileSync(join(root, page), 'utf8');
      const refs = [...html.matchAll(/href="\/mockups\/shared\/icons\.svg#([a-z0-9-]+)"/g)].map(
        (match) => match[1]!,
      );
      for (const ref of refs) {
        expect(ids.has(ref), `${page} -> ${ref}`).toBe(true);
      }
    }
  });

  it('组件样张展示新增图标与 9 类停工原因', () => {
    const styleguide = readFileSync(join(root, 'mockups/styleguide/index.html'), 'utf8');
    for (const icon of [
      'icon-gold-ore',
      'icon-fish',
      'icon-fisherman-hut',
      'icon-butchery',
      'icon-tannery',
      ...STALL_ICON,
    ]) {
      expect(styleguide).toContain(`icons.svg#${icon}`);
    }
  });
});
