/** 本体最小内容包：按稳定顺序汇总条目与引用，供注册表校验。 */

import { BASE_NAMESPACE } from '../contracts/ids.ts';
import { BUILDINGS } from './buildings.ts';
import { versus01Map } from './maps/versus-01.ts';
import { MISSIONS, tutorial01Mission } from './missions/tutorial-01.ts';
import { GOODS } from './goods.ts';
import { RECIPES } from './recipes.ts';
import { TERRAIN } from './terrain.ts';
import { UNITS } from './units.ts';
import type { ContentPack, ContentReference } from './validate.ts';

const CONTENT_VERSION = 'base-0.1.0';

const REFERENCES: readonly ContentReference[] = [
  ...[...new Set(versus01Map.tiles)].map((tile) => ({
    from: versus01Map.id,
    family: 'maps' as const,
    to: tile,
    toFamily: 'terrain' as const,
  })),
  ...versus01Map.startingBuildings.map((building) => ({
    from: versus01Map.id,
    family: 'maps' as const,
    to: building.buildingId,
    toFamily: 'buildings' as const,
  })),
  ...versus01Map.startingStock.map((entry) => ({
    from: versus01Map.id,
    family: 'maps' as const,
    to: entry.goodId,
    toFamily: 'goods' as const,
  })),
  ...(versus01Map.startingUnits ?? []).map((unit) => ({
    from: versus01Map.id,
    family: 'maps' as const,
    to: unit.unitId,
    toFamily: 'units' as const,
  })),
  {
    from: tutorial01Mission.id,
    family: 'missions',
    to: versus01Map.id,
    toFamily: 'maps',
  },
  ...tutorial01Mission.objectives.flatMap((objective): readonly ContentReference[] => {
    const condition = objective.condition;
    if (condition.kind === 'stock_at_least') {
      return [
        {
          from: tutorial01Mission.id,
          family: 'missions',
          to: condition.goodId,
          toFamily: 'goods',
        },
      ];
    }
    if (condition.kind === 'building_complete') {
      return [
        {
          from: tutorial01Mission.id,
          family: 'missions',
          to: condition.buildingId,
          toFamily: 'buildings',
        },
      ];
    }
    if (condition.kind === 'unit_count') {
      return [
        {
          from: tutorial01Mission.id,
          family: 'missions',
          to: condition.unitId,
          toFamily: 'units',
        },
      ];
    }
    return [];
  }),
];

export const baseContentPack: ContentPack = {
  namespace: BASE_NAMESPACE,
  contentVersion: CONTENT_VERSION,
  entries: [...GOODS, ...RECIPES, ...UNITS, ...BUILDINGS, ...TERRAIN, versus01Map, ...MISSIONS],
  references: REFERENCES,
};
