/** 最小地形族：纯数据，不含加载副作用；地图具体地块与通行查询归 M3-01。 */

import type { ContentId } from '../contracts/ids.ts';
import type { ContentEntry } from './registry.ts';

export interface TerrainDef extends ContentEntry {
  readonly family: 'terrain';
  readonly nameKey: string;
  readonly walkable: boolean;
  readonly buildable: boolean;
}

export const TERRAIN: readonly TerrainDef[] = [
  {
    id: 'base:grass',
    family: 'terrain',
    nameKey: 'content.terrain.grass',
    walkable: true,
    buildable: true,
  },
  {
    id: 'base:stone',
    family: 'terrain',
    nameKey: 'content.terrain.stone',
    walkable: true,
    buildable: true,
  },
  {
    id: 'base:water',
    family: 'terrain',
    nameKey: 'content.terrain.water',
    walkable: false,
    buildable: false,
  },
  {
    id: 'base:forest',
    family: 'terrain',
    nameKey: 'content.terrain.forest',
    walkable: true,
    buildable: false,
  },
];

export function getTerrain(id: ContentId): TerrainDef | undefined {
  return TERRAIN.find((terrain) => terrain.id === id);
}
