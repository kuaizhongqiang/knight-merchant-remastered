/** 学堂招募：金币 1/人从所属仓库扣减，队列上限 5，按阵营独立（Q-20=C、Q-21=A、Q-26=A）。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { BuildingState } from '../domain.ts';
import { removeGoods } from '../inventory/inventory.ts';
import { availableStock } from '../logistics/reservation.ts';
import type { WorldState } from '../systems/slots.ts';
import {
  enqueueRecruitEntry,
  handQueue,
  RECRUIT_COST_GOLD,
  RECRUIT_QUEUE_LIMIT,
  RECRUIT_TICKS,
  refundRecruitGold,
  removeRecruitEntry,
} from './recruit-queue.ts';

export type RecruitRejection =
  | 'unknown_school'
  | 'unknown_unit'
  | 'not_trainable'
  | 'cross_faction'
  | 'not_complete'
  | 'queue_full'
  | 'no_stock'
  | 'unknown_entity';

/** 学堂可训练职业白名单（Q-21=A）：军事兵种必须经兵营新兵+装备训练，不由学堂直接产出。 */
export const SCHOOL_TRAINABLE_ROLES: readonly string[] = [
  'carrier',
  'builder',
  'woodcutter',
  'farmer',
  'miner',
  'recruit',
];

export function isSchoolTrainable(unitId: ContentId, data: GameData): boolean {
  const role = data.units.get(unitId)?.role;
  return role !== undefined && SCHOOL_TRAINABLE_ROLES.includes(role);
}

export function isSchoolBuilding(building: BuildingState, data: GameData): boolean {
  return data.buildings.get(building.buildingId)?.role === 'school';
}

export function recruit(
  world: WorldState,
  handId: HandId,
  schoolEntityId: number,
  unitId: ContentId,
  data: GameData,
): { readonly world: WorldState; readonly reason: RecruitRejection | null } {
  const domain = world.domain;
  if (domain === undefined) return { world, reason: 'unknown_entity' };
  const school = domain.buildings.find((building) => building.id === schoolEntityId);
  if (school === undefined) return { world, reason: 'unknown_school' };
  if (!isSchoolBuilding(school, data)) return { world, reason: 'unknown_school' };
  if (school.handId !== handId) return { world, reason: 'cross_faction' };
  if (school.status !== 'complete') return { world, reason: 'not_complete' };
  if (!data.units.has(unitId)) return { world, reason: 'unknown_unit' };
  if (!isSchoolTrainable(unitId, data)) return { world, reason: 'not_trainable' };
  if (handQueue(world, handId).length >= RECRUIT_QUEUE_LIMIT) {
    return { world, reason: 'queue_full' };
  }
  if (availableStock(world, handId, 'base:gold') < RECRUIT_COST_GOLD) {
    return { world, reason: 'no_stock' };
  }
  const paid = removeGoods(world, handId, 'base:gold', RECRUIT_COST_GOLD);
  if (paid.reason !== null) return { world, reason: 'no_stock' };
  const enqueued = enqueueRecruitEntry(paid.world, handId, schoolEntityId, unitId, RECRUIT_TICKS);
  return { world: enqueued.world, reason: null };
}

export function cancelRecruit(
  world: WorldState,
  handId: HandId,
  entryId: number,
): { readonly world: WorldState; readonly reason: RecruitRejection | null } {
  const entry = world.domain?.recruitQueue.find((item) => item.id === entryId);
  if (entry === undefined) return { world, reason: 'unknown_entity' };
  if (entry.handId !== handId) return { world, reason: 'cross_faction' };
  const removed = removeRecruitEntry(world, entryId);
  const refunded = refundRecruitGold(removed, handId);
  if (refunded.reason !== null) return { world, reason: 'no_stock' };
  return { world: refunded.world, reason: null };
}
