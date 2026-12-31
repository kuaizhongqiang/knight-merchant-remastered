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
  | 'smelter'
  | 'coal_mine'
  | 'fisherman_hut'
  | 'stables'
  | 'swine_farm'
  | 'weapons_workshop'
  | 'armory_workshop'
  | 'butchery'
  | 'tannery'
  | 'vineyard'
  | 'iron_smithy'
  | 'weapon_smithy'
  | 'armor_smithy'
  | 'metallurgist_shop';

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
  | 'knight'
  | 'stonemason'
  | 'carpenter'
  | 'baker'
  | 'animal_breeder'
  | 'butcher'
  | 'fisherman'
  | 'metallurgist'
  | 'blacksmith'
  | 'militia'
  | 'axe_fighter'
  | 'sword_fighter'
  | 'bowman'
  | 'crossbowman'
  | 'lance_carrier'
  | 'pikeman'
  | 'scout';

/** 军事角色（原版 TSK 九兵种 + 既有通用士兵/弓手，后者保留兼容）。 */
export const MILITARY_ROLES: ReadonlySet<UnitRole> = new Set<UnitRole>([
  'soldier',
  'archer',
  'knight',
  'militia',
  'axe_fighter',
  'sword_fighter',
  'bowman',
  'crossbowman',
  'lance_carrier',
  'pikeman',
  'scout',
]);

/** 学堂可训练平民职业（原版 14 种：13 工种 + 新兵；军事兵种只能经兵营换装）。 */
export const SCHOOL_TRAINABLE_ROLES: ReadonlySet<UnitRole> = new Set<UnitRole>([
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
]);

export function isMilitaryRole(role: UnitRole | undefined): boolean {
  return role !== undefined && MILITARY_ROLES.has(role);
}

export function isSchoolTrainableRole(role: UnitRole | undefined): boolean {
  return role !== undefined && SCHOOL_TRAINABLE_ROLES.has(role);
}

/** 采集职业 → 可采集货物 ID（岗位行为归属；矿工含 stone/gold_ore/iron_ore/coal，#178 补煤；#163 补渔夫捕鱼）。 */
export const GATHER_GOODS_BY_ROLE: Readonly<Partial<Record<UnitRole, readonly ContentId[]>>> = {
  woodcutter: ['base:wood'],
  farmer: ['base:wheat', 'base:grapes'],
  miner: ['base:stone', 'base:gold_ore', 'base:iron_ore', 'base:coal'],
  stonemason: ['base:stone'],
  fisherman: ['base:fish'],
};

export function gatherGoodsForRole(role: UnitRole | undefined): readonly ContentId[] {
  if (role === undefined) return [];
  return GATHER_GOODS_BY_ROLE[role] ?? [];
}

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
