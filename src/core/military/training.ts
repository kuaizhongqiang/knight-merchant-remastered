/** 兵营训练（Q-21=A）：消耗学堂招募的新兵 + 装备训练为士兵，装备在训练完成时绑定到具体单位。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { GameData } from '../data.ts';
import type { BuildingState, TrainingQueueEntry, UnitState } from '../domain.ts';
import { entranceRoadCells } from '../buildings/entrance.ts';
import { createUnit } from '../units/unit.ts';
import { SATIETY_MAX_TICKS } from '../units/movement.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';
import {
  bindEquipment,
  consumeEquipment,
  equipmentAvailable,
  requiredEquipment,
} from './equipment.ts';

/** 训练周期占位值（P-4 待锁定）。 */
export const TRAINING_TICKS = 20;
/** 兵营默认训练的兵种。 */
export const BARRACKS_UNIT_ID: ContentId = 'base:soldier';

function replaceBarracks(world: WorldState, building: BuildingState): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  return {
    ...world,
    domain: {
      ...domain,
      buildings: domain.buildings.map((item) => (item.id === building.id ? building : item)),
    },
  };
}

function spawnTrainedUnit(
  world: WorldState,
  handId: UnitState['handId'],
  unitId: ContentId,
  equipmentIds: readonly ContentId[],
  barracksId: number,
  data: GameData,
): WorldState {
  const domain = world.domain!;
  const barracks = domain.buildings.find((building) => building.id === barracksId);
  const point = barracks === undefined ? undefined : entranceRoadCells(world, barracks)[0];
  const x = point?.x ?? barracks?.entrance.x ?? 0;
  const y = point?.y ?? barracks?.entrance.y ?? 0;
  const base = createUnit(world.nextEntityId, unitId, handId, x, y, SATIETY_MAX_TICKS);
  const bound = bindEquipment(base, equipmentIds, data);
  return {
    ...world,
    nextEntityId: world.nextEntityId + 1,
    domain: { ...domain, units: [...domain.units, bound] },
  };
}

function findIdleRecruit(
  world: WorldState,
  handId: UnitState['handId'],
  data: GameData,
): UnitState | undefined {
  return (world.domain?.units ?? [])
    .filter(
      (unit) =>
        unit.handId === handId &&
        unit.status === 'idle' &&
        unit.task === null &&
        data.units.get(unit.unitId)?.role === 'recruit',
    )
    .sort((left, right) => left.id - right.id)[0];
}

export function advanceTraining(
  world: WorldState,
  data: GameData,
  context?: SystemContext,
): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  let next = world;
  const barracksIds = (next.domain?.buildings ?? [])
    .filter(
      (building) =>
        building.status === 'complete' &&
        data.buildings.get(building.buildingId)?.role === 'barracks',
    )
    .map((building) => building.id)
    .sort((left, right) => left - right);

  for (const barracksId of barracksIds) {
    const barracks = next.domain!.buildings.find((building) => building.id === barracksId)!;
    const queueIndex = next.domain!.trainingQueue.findIndex(
      (entry) => entry.buildingId === barracksId && entry.handId === barracks.handId,
    );
    if (queueIndex < 0) {
      const recruit = findIdleRecruit(next, barracks.handId, data);
      if (recruit === undefined) {
        if (barracks.stallReason !== 'no_recruit') {
          next = replaceBarracks(next, { ...barracks, stallReason: 'no_recruit' });
        }
        continue;
      }
      const equipmentIds = requiredEquipment(BARRACKS_UNIT_ID, data);
      if (!equipmentAvailable(next, barracks.handId, equipmentIds)) {
        if (barracks.stallReason !== 'no_equipment') {
          next = replaceBarracks(next, { ...barracks, stallReason: 'no_equipment' });
        }
        continue;
      }
      const consumedEquipment = consumeEquipment(next, barracks.handId, equipmentIds);
      if (consumedEquipment.reason !== null) continue;
      const withoutRecruit = {
        ...consumedEquipment.world,
        domain: {
          ...consumedEquipment.world.domain!,
          units: consumedEquipment.world.domain!.units.filter((unit) => unit.id !== recruit.id),
        },
      };
      const entryId = withoutRecruit.nextEntityId;
      const entry: TrainingQueueEntry = {
        id: entryId,
        handId: barracks.handId,
        buildingId: barracksId,
        unitId: BARRACKS_UNIT_ID,
        equipmentIds: [...equipmentIds],
        remainingTicks: TRAINING_TICKS,
      };
      next = {
        ...withoutRecruit,
        nextEntityId: entryId + 1,
        domain: {
          ...withoutRecruit.domain!,
          trainingQueue: [...withoutRecruit.domain!.trainingQueue, entry],
        },
      };
      next = replaceBarracks(next, { ...barracks, stallReason: null });
      continue;
    }
    const entry = next.domain!.trainingQueue[queueIndex]!;
    const remainingTicks = entry.remainingTicks - 1;
    if (remainingTicks > 0) {
      next = {
        ...next,
        domain: {
          ...next.domain!,
          trainingQueue: next.domain!.trainingQueue.map((item) =>
            item.id === entry.id ? { ...item, remainingTicks } : item,
          ),
        },
      };
      continue;
    }
    next = {
      ...next,
      domain: {
        ...next.domain!,
        trainingQueue: next.domain!.trainingQueue.filter((item) => item.id !== entry.id),
      },
    };
    next = spawnTrainedUnit(
      next,
      entry.handId,
      entry.unitId,
      entry.equipmentIds,
      entry.buildingId,
      data,
    );
    const finishedBarracks = next.domain!.buildings.find((building) => building.id === barracksId);
    if (finishedBarracks !== undefined) {
      next = replaceBarracks(next, { ...finishedBarracks, stallReason: null });
    }
    context?.events.push({
      tick: context.tick,
      type: 'world_notice',
      code: 'training_completed',
      messageKey: 'alert.training_completed',
      handId: entry.handId,
    });
  }
  return next;
}

export function createTrainingSystem(data: GameData) {
  return {
    handleTick(world: WorldState, context: SystemContext): WorldState {
      return advanceTraining(world, data, context);
    },
  };
}
