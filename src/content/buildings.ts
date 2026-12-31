/**
 * 建筑内容定义：M3-03 仅补全已有 base:warehouse 的占地/入口/解锁字段，其余建筑由后续工作包首次登记。
 * 2026-12-31（#167）：补全原版 26 栋口径中缺失的 15 栋（KMR House 索引 1/2/3/4/6/10/12/15/16/17/19/20/24/25/28），
 * 保留我方设计 `base:mint`（铸币厂）与 `base:smelter`（合并冶炼/锻造的通用冶炼厂）以兼容既有存档/测试；
 * 建造成本取手册附录（木板/石料），未列/未核验项按同档工坊占位；解锁顺序与配方耗时仍待 P-4 锁定。
 */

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
  {
    id: 'base:iron_smithy',
    family: 'buildings',
    nameKey: 'content.building.iron_smithy',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'iron_smithy',
    visionRadius: 3,
  },
  {
    id: 'base:weapon_smithy',
    family: 'buildings',
    nameKey: 'content.building.weapon_smithy',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'weapon_smithy',
    visionRadius: 3,
  },
  {
    id: 'base:coal_mine',
    family: 'buildings',
    nameKey: 'content.building.coal_mine',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 3 },
      { goodId: 'base:stone', quantity: 2 },
    ],
    buildTicks: 10,
    unlockAfter: ['base:warehouse'],
    role: 'coal_mine',
    visionRadius: 3,
  },
  {
    id: 'base:iron_mine',
    family: 'buildings',
    nameKey: 'content.building.iron_mine',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 3 },
      { goodId: 'base:stone', quantity: 2 },
    ],
    buildTicks: 10,
    unlockAfter: ['base:warehouse'],
    role: 'iron_mine',
    visionRadius: 3,
  },
  {
    id: 'base:fisherman_hut',
    family: 'buildings',
    nameKey: 'content.building.fisherman_hut',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'fisherman_hut',
    visionRadius: 3,
  },
  {
    id: 'base:armor_smithy',
    family: 'buildings',
    nameKey: 'content.building.armor_smithy',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'armor_smithy',
    visionRadius: 3,
  },
  {
    id: 'base:stables',
    family: 'buildings',
    nameKey: 'content.building.stables',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 6 },
      { goodId: 'base:stone', quantity: 5 },
    ],
    buildTicks: 20,
    unlockAfter: ['base:warehouse'],
    role: 'stables',
    visionRadius: 3,
  },
  {
    id: 'base:metallurgist_shop',
    family: 'buildings',
    nameKey: 'content.building.metallurgist_shop',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    // 手册附录未列炼金厂成本，按同档工坊（4 木板/3 石料）占位，待核验。
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'metallurgist_shop',
    visionRadius: 3,
  },
  {
    id: 'base:swine_farm',
    family: 'buildings',
    nameKey: 'content.building.swine_farm',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'swine_farm',
    visionRadius: 3,
  },
  {
    id: 'base:watchtower',
    family: 'buildings',
    nameKey: 'content.building.watchtower',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 3 },
      { goodId: 'base:stone', quantity: 2 },
    ],
    buildTicks: 10,
    unlockAfter: ['base:warehouse'],
    role: 'watchtower',
    visionRadius: 5,
  },
  {
    id: 'base:weapons_workshop',
    family: 'buildings',
    nameKey: 'content.building.weapons_workshop',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'weapons_workshop',
    visionRadius: 3,
  },
  {
    id: 'base:armory_workshop',
    family: 'buildings',
    nameKey: 'content.building.armory_workshop',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'armory_workshop',
    visionRadius: 3,
  },
  {
    id: 'base:butchery',
    family: 'buildings',
    nameKey: 'content.building.butchery',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'butchery',
    visionRadius: 3,
  },
  {
    id: 'base:tannery',
    family: 'buildings',
    nameKey: 'content.building.tannery',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'tannery',
    visionRadius: 3,
  },
  {
    id: 'base:vineyard',
    family: 'buildings',
    nameKey: 'content.building.vineyard',
    width: 2,
    height: 2,
    entranceOffset: { x: 0, y: 2 },
    cost: [
      { goodId: 'base:plank', quantity: 4 },
      { goodId: 'base:stone', quantity: 3 },
    ],
    buildTicks: 15,
    unlockAfter: ['base:warehouse'],
    role: 'vineyard',
    visionRadius: 3,
  },
];

export function getBuilding(id: ContentId): BuildingDef | undefined {
  return BUILDINGS.find((building) => building.id === id);
}
