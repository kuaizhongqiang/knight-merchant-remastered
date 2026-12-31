/**
 * 单位内容定义：M3-06 首次登记预置搬运工/建筑工，其余职业由 M5 首次登记。
 * 2026-12-31（#167）：补全原版可招募职业（KMR Unit 索引 1–13 中尚无内容键的 8 类）与军事兵种
 * （KMR Unit 14–22，其中 knight 已存在；soldier/archer 为我方既有通用兵种，保留兼容）。
 * 未核验的攻防/生命/装备为占位（P-4 待锁定）。
 */

import type { ContentId } from '../contracts/ids.ts';
import type { ContentEntry } from './registry.ts';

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

export interface UnitDef extends ContentEntry {
  readonly family: 'units';
  readonly nameKey: string;
  readonly role: UnitRole;
  readonly recruitCost: number;
  readonly ticksPerTile: number;
  readonly visionRadius: number;
  readonly attack?: number;
  readonly defense?: number;
  readonly health?: number;
  readonly equipment?: readonly ContentId[];
}

export const UNITS: readonly UnitDef[] = [
  {
    id: 'base:carrier',
    family: 'units',
    nameKey: 'content.unit.carrier',
    role: 'carrier',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:builder',
    family: 'units',
    nameKey: 'content.unit.builder',
    role: 'builder',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:woodcutter',
    family: 'units',
    nameKey: 'content.unit.woodcutter',
    role: 'woodcutter',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:farmer',
    family: 'units',
    nameKey: 'content.unit.farmer',
    role: 'farmer',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:miner',
    family: 'units',
    nameKey: 'content.unit.miner',
    role: 'miner',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:soldier',
    family: 'units',
    nameKey: 'content.unit.soldier',
    role: 'soldier',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 3,
    attack: 4,
    defense: 2,
    health: 20,
    equipment: ['base:weapon'],
  },
  {
    id: 'base:archer',
    family: 'units',
    nameKey: 'content.unit.archer',
    role: 'archer',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 4,
    attack: 5,
    defense: 1,
    health: 16,
    equipment: ['base:weapon'],
  },
  {
    id: 'base:knight',
    family: 'units',
    nameKey: 'content.unit.knight',
    role: 'knight',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 3,
    attack: 7,
    defense: 4,
    health: 24,
    equipment: ['base:weapon'],
  },
  {
    id: 'base:recruit',
    family: 'units',
    nameKey: 'content.unit.recruit',
    role: 'recruit',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
    health: 10,
  },
  {
    id: 'base:stonemason',
    family: 'units',
    nameKey: 'content.unit.stonemason',
    role: 'stonemason',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:carpenter',
    family: 'units',
    nameKey: 'content.unit.carpenter',
    role: 'carpenter',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:baker',
    family: 'units',
    nameKey: 'content.unit.baker',
    role: 'baker',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:animal_breeder',
    family: 'units',
    nameKey: 'content.unit.animal_breeder',
    role: 'animal_breeder',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:butcher',
    family: 'units',
    nameKey: 'content.unit.butcher',
    role: 'butcher',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:fisherman',
    family: 'units',
    nameKey: 'content.unit.fisherman',
    role: 'fisherman',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:metallurgist',
    family: 'units',
    nameKey: 'content.unit.metallurgist',
    role: 'metallurgist',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:blacksmith',
    family: 'units',
    nameKey: 'content.unit.blacksmith',
    role: 'blacksmith',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 2,
  },
  {
    id: 'base:militia',
    family: 'units',
    nameKey: 'content.unit.militia',
    role: 'militia',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 3,
    attack: 3,
    defense: 1,
    health: 14,
    equipment: ['base:weapon'],
  },
  {
    id: 'base:axe_fighter',
    family: 'units',
    nameKey: 'content.unit.axe_fighter',
    role: 'axe_fighter',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 3,
    attack: 4,
    defense: 1,
    health: 16,
    equipment: ['base:handaxe'],
  },
  {
    id: 'base:sword_fighter',
    family: 'units',
    nameKey: 'content.unit.sword_fighter',
    role: 'sword_fighter',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 3,
    attack: 5,
    defense: 2,
    health: 18,
    equipment: ['base:longsword'],
  },
  {
    id: 'base:bowman',
    family: 'units',
    nameKey: 'content.unit.bowman',
    role: 'bowman',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 4,
    attack: 5,
    defense: 1,
    health: 14,
    equipment: ['base:longbow'],
  },
  {
    id: 'base:crossbowman',
    family: 'units',
    nameKey: 'content.unit.crossbowman',
    role: 'crossbowman',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 4,
    attack: 6,
    defense: 1,
    health: 16,
    equipment: ['base:crossbow'],
  },
  {
    id: 'base:lance_carrier',
    family: 'units',
    nameKey: 'content.unit.lance_carrier',
    role: 'lance_carrier',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 3,
    attack: 4,
    defense: 2,
    health: 18,
    equipment: ['base:lance'],
  },
  {
    id: 'base:pikeman',
    family: 'units',
    nameKey: 'content.unit.pikeman',
    role: 'pikeman',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 3,
    attack: 5,
    defense: 3,
    health: 20,
    equipment: ['base:pike'],
  },
  {
    id: 'base:scout',
    family: 'units',
    nameKey: 'content.unit.scout',
    role: 'scout',
    recruitCost: 1,
    ticksPerTile: 2,
    visionRadius: 5,
    attack: 3,
    defense: 1,
    health: 12,
    equipment: ['base:horse'],
  },
];

export function getUnit(id: ContentId): UnitDef | undefined {
  return UNITS.find((unit) => unit.id === id);
}
