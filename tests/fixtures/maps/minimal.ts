/** M3-01 最小地图夹具：5×4，含水域、林地与确定性资源点。 */

import type { ContentId } from '../../../src/contracts/ids.ts';
import type { MapDataSource } from '../../../src/core/map/tile-map.ts';

export const minimalMapSource: MapDataSource = {
  width: 5,
  height: 4,
  tiles: [
    'base:grass',
    'base:grass',
    'base:grass',
    'base:grass',
    'base:grass',
    'base:grass',
    'base:water',
    'base:grass',
    'base:forest',
    'base:grass',
    'base:grass',
    'base:grass',
    'base:stone',
    'base:grass',
    'base:grass',
    'base:grass',
    'base:grass',
    'base:grass',
    'base:grass',
    'base:grass',
  ] as readonly ContentId[],
  resourceNodes: [
    {
      x: 3,
      y: 1,
      resourceId: 'base:tree',
      goodId: 'base:wood',
      remaining: 10,
      max: 10,
      regrowPerTick: 1,
    },
    {
      x: 2,
      y: 2,
      resourceId: 'base:stone_deposit',
      goodId: 'base:stone',
      remaining: 6,
      max: 6,
      regrowPerTick: 0,
    },
    {
      x: 0,
      y: 0,
      resourceId: 'base:gold_deposit',
      goodId: 'base:gold_ore',
      remaining: 8,
      max: 8,
      regrowPerTick: 0,
    },
  ],
};
