/** core 系统消费的内容定义接口：由组合根从 content 层装配，core 不直接依赖 content（ADR-0007）。 */

import type { ContentId } from '../contracts/ids.ts';
import type { MissionDefinition } from '../contracts/mission.ts';
import type { GridPoint, StockItem } from './domain.ts';

export interface TerrainInfo {
  readonly id: ContentId;
  readonly walkable: boolean;
  readonly buildable: boolean;
}

export interface RecipeInfo {
  readonly id: ContentId;
  readonly buildingId: ContentId;
  readonly inputs: readonly StockItem[];
  readonly outputs: readonly StockItem[];
  readonly ticks: number;
}

export type BuildingRole =
  | 'warehouse'
  | 'school'
  | 'canteen'
  | 'barracks'
  | 'sawmill'
  | 'mill'
  | 'bakery'
  | 'mint'
  | 'woodcutter'
  | 'farm'
  | 'quarry'
  | 'gold_mine'
  | 'iron_mine'
  | 'watchtower'
  | 'smelter';

export interface BuildingInfo {
  readonly id: ContentId;
  readonly width: number;
  readonly height: number;
  /** 入口相对建筑左上角的偏移，默认取 (0, height)。 */
  readonly entranceOffset: GridPoint;
  readonly cost: readonly StockItem[];
  readonly buildTicks: number;
  readonly unlockAfter: readonly ContentId[];
  readonly role: BuildingRole;
  readonly visionRadius: number;
  readonly foodCapacity?: number;
}

export type UnitRole =
  | 'carrier'
  | 'builder'
  | 'woodcutter'
  | 'farmer'
  | 'miner'
  | 'recruit'
  | 'soldier'
  | 'archer'
  | 'knight';

export interface UnitInfo {
  readonly id: ContentId;
  readonly role: UnitRole;
  readonly recruitCost: number;
  readonly ticksPerTile: number;
  readonly visionRadius: number;
  readonly attack?: number;
  readonly defense?: number;
  readonly health?: number;
  readonly equipment?: readonly ContentId[];
}

export interface GameData {
  readonly terrains: ReadonlyMap<ContentId, TerrainInfo>;
  readonly buildings: ReadonlyMap<ContentId, BuildingInfo>;
  readonly recipes: readonly RecipeInfo[];
  readonly units: ReadonlyMap<ContentId, UnitInfo>;
  readonly goods: readonly ContentId[];
  readonly roadCost: readonly StockItem[];
  readonly roadTicks: number;
  readonly missions?: ReadonlyMap<string, MissionDefinition>;
}
