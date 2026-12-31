/** 兵营训练（Q-21=A、Issue #163）：消耗学堂招募的新兵 + 装备训练为选定军事兵种，装备在训练完成时绑定到具体单位。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import { isMilitaryRole, type GameData } from '../data.ts';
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

export type TrainingRejection =
  | 'unknown_entity'
  | 'unknown_building'
  | 'cross_faction'
  | 'not_complete'
  | 'unknown_unit'
  | 'not_trainable';

export function isBarracksTrainableUnit(unitId: ContentId, data: GameData): boolean {
  const unit = data.units.get(unitId);
  return unit !== undefined && isMilitaryRole(unit.role);
}

/** 选择兵营当前训练的军事兵种（Issue #163：archer/knight 等军事兵种可达入口）。 */
export function setBarracksUnit(
  world: WorldState,
  handId: HandId,
  barracksEntityId: number,
  unitId: ContentId,
  data: GameData,
): { readonly world: WorldState; readonly reason: TrainingRejection | null } {
  const domain = world.domain;
  if (domain === undefined) return { world, reason: 'unknown_entity' };
  const barracks = domain.buildings.find((building) => building.id === barracksEntityId);
  if (barracks === undefined) return { world, reason: 'unknown_entity' };
  if (data.buildings.get(barracks.buildingId)?.role !== 'barracks') {
    return { world, reason: 'unknown_building' };
  }
  if (barracks.handId !== handId) return { world, reason: 'cross_faction' };
  if (barracks.status !== 'complete') return { world, reason: 'not_complete' };
  if (!data.units.has(unitId)) return { world, reason: 'unknown_unit' };
  if (!isBarracksTrainableUnit(unitId, data)) return { world, reason: 'not_trainable' };
  if (barracks.trainingUnitId === unitId) return { world, reason: null };
  return {
    world: replaceBarracks(world, { ...barracks, trainingUnitId: unitId }),
    reason: null,
  };
}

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
      const targetUnitId =
        barracks.trainingUnitId !== undefined &&
        isBarracksTrainableUnit(barracks.trainingUnitId, data)
          ? barracks.trainingUnitId
          : BARRACKS_UNIT_ID;
      const equipmentIds = requiredEquipment(targetUnitId, data);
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
        unitId: targetUnitId,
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
    handleCommands(world: WorldState, context: SystemContext): WorldState {
      let next = world;
      for (const command of context.acceptedCommands) {
        if (command.type !== 'SET_BARRACKS_UNIT') continue;
        const result = setBarracksUnit(
          next,
          command.handId,
          command.payload.barracksEntityId,
          command.payload.unitId,
          data,
        );
        if (result.reason !== null) {
          if (result.reason === 'cross_faction') {
            context.events.push({
              tick: context.tick,
              type: 'command_rejected',
              rejection: {
                commandId: command.commandId,
                tick: context.tick,
                handId: command.handId,
                type: command.type,
                reason: 'CROSS_FACTION',
              },
            });
          }
          context.events.push({
            tick: context.tick,
            type: 'world_notice',
            code: result.reason,
            messageKey: `alert.${result.reason}`,
            handId: command.handId,
          });
        }
        next = result.world;
      }
      return next;
    },
    handleTick(world: WorldState, context: SystemContext): WorldState {
      const afterCommands = this.handleCommands(world, context);
      return advanceTraining(afterCommands, data, context);
    },
  };
}
