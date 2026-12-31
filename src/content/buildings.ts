/** 建筑内容定义：M3-03 仅补全已有 base:warehouse 的占地/入口/解锁字段，其余建筑由后续工作包首次登记。 */

import type { ContentId } from '../contracts/ids.ts';
import type { ContentEntry } from './registry.ts';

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

export interface BuildingCostItem {
  readonly goodId: ContentId;
  readonly quantity: number;
}

export interface BuildingDef extends ContentEntry {
  readonly family: 'buildings';
  readonly nameKey: string;
  readonly width: number;
  readonly height: number;
  readonly entranceOffset: { readonly x: number; readonly y: number };
  readonly cost: readonly BuildingCostItem[];
  readonly buildTicks: number;
  readonly unlockAfter: readonly ContentId[];
  readonly role: BuildingRole;
  readonly visionRadius: number;
  readonly foodCapacity?: number;
}

export const BUILDINGS: readonly BuildingDef[] = [
  {
    id: 'base:warehouse',
    family: 'buildings',
    nameKey: 'content.building.warehouse',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [],
    buildTicks: 0,
    unlockAfter: [],
    role: 'warehouse',
    visionRadius: 4,
  },
  {
    id: 'base:sawmill',
    family: 'buildings',
    nameKey: 'content.building.sawmill',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'sawmill',
    visionRadius: 3,
  },
  {
    id: 'base:mill',
    family: 'buildings',
    nameKey: 'content.building.mill',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'mill',
    visionRadius: 3,
  },
  {
    id: 'base:bakery',
    family: 'buildings',
    nameKey: 'content.building.bakery',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:mill'],
    role: 'bakery',
    visionRadius: 3,
  },
  {
    id: 'base:mint',
    family: 'buildings',
    nameKey: 'content.building.mint',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'mint',
    visionRadius: 3,
  },
  {
    id: 'base:woodcutter_hut',
    family: 'buildings',
    nameKey: 'content.building.woodcutter',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 3 },
      { goodId: 'base:stone', quantity: 2 },
    ],
    buildTicks: 10,
    unlockAfter: ['base:warehouse'],
    role: 'woodcutter',
    visionRadius: 3,
  },
  {
    id: 'base:farm',
    family: 'buildings',
    nameKey: 'content.building.farm',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'farm',
    visionRadius: 3,
  },
  {
    id: 'base:quarry',
    family: 'buildings',
    nameKey: 'content.building.quarry',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 3 },
      { goodId: 'base:stone', quantity: 2 },
    ],
    buildTicks: 10,
    unlockAfter: ['base:warehouse'],
    role: 'quarry',
    visionRadius: 3,
  },
  {
    id: 'base:gold_mine',
    family: 'buildings',
    nameKey: 'content.building.gold_mine',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 3 },
      { goodId: 'base:stone', quantity: 2 },
    ],
    buildTicks: 10,
    unlockAfter: ['base:warehouse'],
    role: 'gold_mine',
    visionRadius: 3,
  },
  {
    id: 'base:school',
    family: 'buildings',
    nameKey: 'content.building.school',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 6 },
      { goodId: 'base:stone', quantity: 5 },
    ],
    buildTicks: 20,
    unlockAfter: ['base:warehouse'],
    role: 'school',
    visionRadius: 3,
  },
  {
    id: 'base:smelter',
    family: 'buildings',
    nameKey: 'content.building.smelter',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'smelter',
    visionRadius: 3,
  },
  {
    id: 'base:barracks',
    family: 'buildings',
    nameKey: 'content.building.barracks',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 6 },
      { goodId: 'base:stone', quantity: 6 },
    ],
    buildTicks: 20,
    unlockAfter: ['base:school'],
    role: 'barracks',
    visionRadius: 3,
  },
  {
    id: 'base:canteen',
    family: 'buildings',
    nameKey: 'content.building.canteen',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 6 },
      { goodId: 'base:stone', quantity: 5 },
    ],
    buildTicks: 20,
    unlockAfter: ['base:warehouse'],
    role: 'canteen',
    visionRadius: 3,
    foodCapacity: 100,
  },
];

export function getBuilding(id: ContentId): BuildingDef | undefined {
  return BUILDINGS.find((building) => building.id === id);
}
