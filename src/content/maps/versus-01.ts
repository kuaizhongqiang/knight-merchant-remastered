/** 对战地图（M7-04 填充）：20×12 等距世界，双方基地以道路走廊对称展开。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { ContentEntry } from '../registry.ts';

export interface MapStartingBuilding {
  readonly buildingId: ContentId;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
}

export interface MapStartingStock {
  readonly handId: HandId;
  readonly goodId: ContentId;
  readonly quantity: number;
}

export interface MapStartingRoad {
  readonly x: number;
  readonly y: number;
  readonly handId: HandId;
}

export interface MapStartingUnit {
  readonly unitId: ContentId;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
}

export interface MapResourceNodeDef {
  readonly x: number;
  readonly y: number;
  readonly goodId: ContentId;
}

export interface MapDef extends ContentEntry {
  readonly family: 'maps';
  readonly mapId: string;
  readonly contentVersion: string;
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly ContentId[];
  readonly startingBuildings: readonly MapStartingBuilding[];
  readonly startingStock: readonly MapStartingStock[];
  readonly resourceNodes: readonly MapResourceNodeDef[];
  readonly startingRoads?: readonly MapStartingRoad[];
  readonly startingUnits?: readonly MapStartingUnit[];
}

const WIDTH = 20;
const HEIGHT = 12;

function corridor(
  handId: HandId,
  xFrom: number,
  xTo: number,
  connectorX: number,
): readonly MapStartingRoad[] {
  const roads: MapStartingRoad[] = [];
  for (let x = xFrom; x <= xTo; x += 1) {
    roads.push({ x, y: 4, handId });
    roads.push({ x, y: 8, handId });
  }
  for (let y = 5; y <= 7; y += 1) {
    roads.push({ x: connectorX, y, handId });
  }
  return roads;
}

export const versus01Map: MapDef = {
  id: 'base:versus_01',
  family: 'maps',
  mapId: 'versus-01',
  contentVersion: 'base-0.1.0',
  width: WIDTH,
  height: HEIGHT,
  tiles: Array.from({ length: WIDTH * HEIGHT }, () => 'base:grass'),
  startingBuildings: [
    { buildingId: 'base:warehouse', handId: 'hand:player', x: 1, y: 1 },
    { buildingId: 'base:warehouse', handId: 'hand:ai', x: 17, y: 1 },
  ],
  startingStock: [
    { handId: 'hand:player', goodId: 'base:wood', quantity: 12 },
    { handId: 'hand:player', goodId: 'base:stone', quantity: 30 },
    { handId: 'hand:player', goodId: 'base:plank', quantity: 30 },
    { handId: 'hand:player', goodId: 'base:bread', quantity: 10 },
    { handId: 'hand:player', goodId: 'base:gold', quantity: 10 },
    { handId: 'hand:player', goodId: 'base:weapon', quantity: 2 },
    { handId: 'hand:ai', goodId: 'base:wood', quantity: 12 },
    { handId: 'hand:ai', goodId: 'base:stone', quantity: 40 },
    { handId: 'hand:ai', goodId: 'base:plank', quantity: 36 },
    { handId: 'hand:ai', goodId: 'base:bread', quantity: 15 },
    { handId: 'hand:ai', goodId: 'base:gold', quantity: 20 },
    { handId: 'hand:ai', goodId: 'base:gold_ore', quantity: 6 },
    { handId: 'hand:ai', goodId: 'base:iron_ore', quantity: 8 },
    { handId: 'hand:ai', goodId: 'base:weapon', quantity: 4 },
  ],
  resourceNodes: [
    // 玩家资源点：位于道路走廊旁。
    { x: 3, y: 3, goodId: 'base:wood' },
    { x: 5, y: 3, goodId: 'base:wheat' },
    // 葡萄与渔场资源点（Issue #163）：供农夫采葡萄（葡萄园酿酒链）与渔夫捕鱼。
    { x: 6, y: 3, goodId: 'base:grapes' },
    { x: 8, y: 3, goodId: 'base:fish' },
    { x: 7, y: 3, goodId: 'base:stone' },
    { x: 2, y: 7, goodId: 'base:gold_ore' },
    { x: 4, y: 7, goodId: 'base:iron_ore' },
    // 煤矿资源点（Issue #178）：供矿工采集 base:coal，支撑 6 条含煤配方。
    { x: 7, y: 7, goodId: 'base:coal' },
    // AI 资源点：金矿点最靠近基地便于首轮采集。
    { x: 12, y: 3, goodId: 'base:gold_ore' },
    { x: 14, y: 3, goodId: 'base:wheat' },
    { x: 16, y: 3, goodId: 'base:wood' },
    { x: 15, y: 3, goodId: 'base:stone' },
    { x: 18, y: 3, goodId: 'base:fish' },
    { x: 13, y: 7, goodId: 'base:iron_ore' },
    { x: 14, y: 7, goodId: 'base:grapes' },
    { x: 17, y: 7, goodId: 'base:wood' },
    { x: 15, y: 7, goodId: 'base:stone' },
    { x: 16, y: 7, goodId: 'base:coal' },
  ],
  startingRoads: [...corridor('hand:player', 1, 8, 8), ...corridor('hand:ai', 11, 18, 11)],
  startingUnits: [],
};
