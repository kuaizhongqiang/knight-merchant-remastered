/** 学堂招募队列：按阵营独立、上限 5、顺序推进与取消退费（Q-21=A / Q-26=A）。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { RecruitQueueEntry } from '../domain.ts';
import { entranceRoadCells } from '../buildings/entrance.ts';
import { addGoods } from '../inventory/inventory.ts';
import { warehouseCapacity } from '../inventory/warehouse.ts';
import { createUnit } from '../units/unit.ts';
import { SATIETY_MAX_TICKS } from '../units/movement.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

export const RECRUIT_QUEUE_LIMIT = 5;
export const RECRUIT_COST_GOLD = 1;
export const RECRUIT_TICKS = 10;

export function handQueue(world: WorldState, handId: HandId): readonly RecruitQueueEntry[] {
  return (world.domain?.recruitQueue ?? [])
    .filter((entry) => entry.handId === handId)
    .sort((left, right) => left.id - right.id);
}

export function enqueueRecruitEntry(
  world: WorldState,
  handId: HandId,
  schoolId: number,
  unitId: ContentId,
  ticks: number = RECRUIT_TICKS,
): { readonly world: WorldState; readonly entry: RecruitQueueEntry } {
  const domain = world.domain!;
  const id = world.nextEntityId;
  const entry: RecruitQueueEntry = {
    id,
    handId,
    unitId,
    schoolId,
    remainingTicks: ticks,
  };
  return {
    world: {
      ...world,
      nextEntityId: id + 1,
      domain: { ...domain, recruitQueue: [...domain.recruitQueue, entry] },
    },
    entry,
  };
}

export function removeRecruitEntry(world: WorldState, entryId: number): WorldState {
  const domain = world.domain!;
  return {
    ...world,
    domain: {
      ...domain,
      recruitQueue: domain.recruitQueue.filter((entry) => entry.id !== entryId),
    },
  };
}

export function refundRecruitGold(
  world: WorldState,
  handId: HandId,
): { readonly world: WorldState; readonly reason: string | null } {
  const added = addGoods(world, handId, 'base:gold', RECRUIT_COST_GOLD, warehouseCapacity());
  if (added.reason !== null) return { world, reason: 'warehouse_full' };
  return { world: added.world, reason: null };
}

function spawnRecruitUnit(
  world: WorldState,
  handId: HandId,
  unitId: ContentId,
  schoolId: number,
  data: GameData,
): WorldState {
  const domain = world.domain!;
  const school = domain.buildings.find((building) => building.id === schoolId);
  const roadPoint = school === undefined ? undefined : entranceRoadCells(world, school)[0];
  const x = roadPoint?.x ?? school?.entrance.x ?? 0;
  const y = roadPoint?.y ?? school?.entrance.y ?? 0;
  const info = data.units.get(unitId);
  const unit = createUnit(world.nextEntityId, unitId, handId, x, y, SATIETY_MAX_TICKS);
  return {
    ...world,
    nextEntityId: world.nextEntityId + 1,
    domain: {
      ...domain,
      units: [
        ...domain.units,
        {
          ...unit,
          ...(info?.health !== undefined ? { health: info.health } : {}),
        },
      ],
    },
  };
}

/** 每 tick 推进各阵营队首项；完成后在学堂入口生成带 HandId 与饱食状态的人形单位。 */
export function advanceRecruitQueue(
  world: WorldState,
  data: GameData,
  context?: SystemContext,
): WorldState {
  const domain = world.domain;
  if (domain === undefined || domain.recruitQueue.length === 0) return world;
  let next = world;
  const handIds = [...new Set(next.domain!.recruitQueue.map((entry) => entry.handId))].sort();
  for (const handId of handIds) {
    const queue = handQueue(next, handId);
    const head = queue[0];
    if (head === undefined) continue;
    const remainingTicks = head.remainingTicks - 1;
    if (remainingTicks > 0) {
      next = {
        ...next,
        domain: {
          ...next.domain!,
          recruitQueue: next.domain!.recruitQueue.map((entry) =>
            entry.id === head.id ? { ...entry, remainingTicks } : entry,
          ),
        },
      };
      continue;
    }
    next = removeRecruitEntry(next, head.id);
    next = spawnRecruitUnit(next, head.handId, head.unitId, head.schoolId, data);
    context?.events.push({
      tick: context.tick,
      type: 'world_notice',
      code: 'recruit_completed',
      messageKey: 'alert.recruit_completed',
      handId: head.handId,
    });
  }
  return next;
}
