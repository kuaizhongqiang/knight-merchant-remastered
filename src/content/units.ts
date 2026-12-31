/** 单位内容定义：M3-06 首次登记预置搬运工/建筑工，其余职业由 M5 首次登记。 */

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
  | 'knight';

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
];

export function getUnit(id: ContentId): UnitDef | undefined {
  return UNITS.find((unit) => unit.id === id);
}
