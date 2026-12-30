/** 对战地图纯数据骨架（M7-04 增量填充；本工作包是唯一新建归属）。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { ContentEntry } from '../registry.ts';

export interface MapStartingBuilding {
  readonly buildingId: ContentId;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
}

export interface MapDef extends ContentEntry {
  readonly family: 'maps';
  readonly mapId: string;
  readonly contentVersion: string;
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly ContentId[];
  readonly startingBuildings: readonly MapStartingBuilding[];
  readonly startingStock: readonly {
    readonly handId: HandId;
    readonly goodId: ContentId;
    readonly quantity: number;
  }[];
  readonly resourceNodes: readonly {
    readonly x: number;
    readonly y: number;
    readonly goodId: ContentId;
  }[];
}

export const versus01Map: MapDef = {
  id: 'base:versus_01',
  family: 'maps',
  mapId: 'versus-01',
  contentVersion: 'base-0.1.0',
  width: 4,
  height: 4,
  tiles: Array.from({ length: 16 }, () => 'base:grass'),
  startingBuildings: [{ buildingId: 'base:warehouse', handId: 'hand:player', x: 0, y: 0 }],
  startingStock: [{ handId: 'hand:player', goodId: 'base:wood', quantity: 20 }],
  resourceNodes: [],
};
