/** 施工系统：按 tick 推进、缺料/断路/无工停工原因、取消与材料返还。 */

import type { GameData } from '../data.ts';
import type { BuildingState } from '../domain.ts';
import { isEntranceConnected } from '../buildings/entrance.ts';
import { addGoods } from '../inventory/inventory.ts';
import { warehouseCapacity } from '../inventory/warehouse.ts';
import { idleWithoutTask, replaceUnit } from '../logistics/serf.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';
import { completeConstruction, transitionConstruction } from './construction-state.ts';
import {
  materialsComplete,
  refundDeliveredMaterials,
  releaseConstructionReservations,
} from './material-reservation.ts';

function builderStatus(
  world: WorldState,
  building: BuildingState,
  data: GameData,
): 'ok' | 'eating' | 'none' {
  const units = world.domain?.units ?? [];
  if (units.length === 0) return 'ok'; // M3-04 independent state-machine verification: no unit entities yet
  const builders = units.filter(
    (unit) =>
      unit.handId === building.handId &&
      unit.status !== 'dead' &&
      data.units.get(unit.unitId)?.role === 'builder',
  );
  if (builders.some((unit) => unit.status !== 'eating' && unit.task?.kind !== 'eat')) return 'ok';
  if (builders.some((unit) => unit.status === 'eating' || unit.task?.kind === 'eat'))
    return 'eating';
  return builders.length > 0 ? 'ok' : 'none';
}

export function advanceConstruction(
  world: WorldState,
  context: SystemContext,
  data: GameData,
): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  const buildings = [...domain.buildings].sort((left, right) => left.id - right.id);
  let changed = false;
  for (let index = 0; index < buildings.length; index += 1) {
    const building = buildings[index]!;
    if (building.status === 'complete') continue;
    const status = builderStatus(world, building, data);
    const next = transitionConstruction(building, {
      materialsComplete: materialsComplete(building, data),
      roadConnected: isEntranceConnected(world, building, data),
      workerAvailable: status === 'ok',
      workersEating: status === 'eating',
    });
    let updated = next;
    if (next.status === 'constructing' && domain.units.length === 0) {
      // 有建筑工实体时进度由 builder-task 推进；M3-04 独立状态机验证时才在此推进。
      const progress = Math.min(building.requiredTicks, building.progress + 1);
      updated = { ...next, progress };
      if (progress >= building.requiredTicks && building.requiredTicks > 0) {
        updated = completeConstruction(updated);
        context.events.push({
          tick: context.tick,
          type: 'world_notice',
          code: 'construction_complete',
          messageKey: 'alert.construction_complete',
          handId: building.handId,
        });
      }
    } else if (next.stallReason !== null && next.stallReason !== building.stallReason) {
      context.events.push({
        tick: context.tick,
        type: 'world_notice',
        code: next.stallReason,
        messageKey: `alert.${next.stallReason}`,
        handId: building.handId,
      });
    }
    if (
      updated.status !== building.status ||
      updated.progress !== building.progress ||
      updated.stallReason !== building.stallReason
    ) {
      buildings[index] = updated;
      changed = true;
    }
  }
  return changed ? { ...world, domain: { ...domain, buildings } } : world;
}

export function cancelConstruction(
  world: WorldState,
  buildingEntityId: number,
  handId: BuildingState['handId'],
): { readonly world: WorldState; readonly reason: string | null } {
  const domain = world.domain;
  const building = domain?.buildings.find((item) => item.id === buildingEntityId);
  if (domain === undefined || building === undefined) return { world, reason: 'unknown_entity' };
  if (building.handId !== handId) return { world, reason: 'cross_faction' };
  if (building.status === 'complete') return { world, reason: 'already_complete' };
  const refunded = refundDeliveredMaterials(world, building);
  if (refunded.reason !== null) return { world, reason: refunded.reason };
  const reservationTarget = `building:${buildingEntityId}`;
  const affectedReservations = new Set<string>(
    domain.reservations
      .filter(
        (reservation) =>
          reservation.target === reservationTarget && reservation.status === 'reserved',
      )
      .map((reservation) => reservation.id),
  );
  const released = releaseConstructionReservations(refunded.world, buildingEntityId);
  let nextWorld = released;
  const unitIds = (released.domain ?? domain).units
    .map((unit) => unit.id)
    .sort((left, right) => left - right);
  for (const unitId of unitIds) {
    const unit = nextWorld.domain?.units.find((item) => item.id === unitId);
    if (unit === undefined || unit.status === 'dead' || unit.task === null) continue;
    const task = unit.task;
    const affectedByReservation =
      task.reservationId !== null && affectedReservations.has(task.reservationId);
    const affectedByTarget =
      (task.kind === 'build' && task.targetId === buildingEntityId) ||
      (task.kind === 'haul' && task.targetId === buildingEntityId);
    if (!affectedByReservation && !affectedByTarget) continue;
    if (unit.carriedGood !== null && unit.carriedQuantity > 0) {
      const returned = addGoods(
        nextWorld,
        unit.handId,
        unit.carriedGood,
        unit.carriedQuantity,
        warehouseCapacity(),
      );
      if (returned.reason === null) {
        nextWorld = returned.world;
        nextWorld = replaceUnit(nextWorld, {
          ...idleWithoutTask(unit),
          carriedGood: null,
          carriedQuantity: 0,
        });
      } else {
        nextWorld = replaceUnit(nextWorld, {
          ...idleWithoutTask(unit),
          lastNoticeCode: returned.reason,
        });
      }
    } else {
      nextWorld = replaceUnit(nextWorld, idleWithoutTask(unit));
    }
  }
  const releasedDomain = nextWorld.domain ?? domain;
  const removed = releasedDomain.buildings.filter((item) => item.id !== buildingEntityId);
  return {
    world: { ...nextWorld, domain: { ...releasedDomain, buildings: removed } },
    reason: null,
  };
}

export function createConstructionSystem(data: GameData) {
  return {
    handleCommands(world: WorldState, context: SystemContext): WorldState {
      let next = world;
      for (const command of context.acceptedCommands) {
        if (command.type !== 'CANCEL_CONSTRUCTION') continue;
        const result = cancelConstruction(next, command.payload.buildingEntityId, command.handId);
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
        if (result.reason !== null) {
          context.events.push({
            tick: context.tick,
            type: 'world_notice',
            code: result.reason,
            messageKey: `alert.${result.reason}`,
            handId: command.handId,
          });
        } else {
          context.events.push({
            tick: context.tick,
            type: 'world_notice',
            code: 'construction_cancelled',
            messageKey: 'alert.construction_cancelled',
            handId: command.handId,
          });
        }
        next = result.world;
      }
      return next;
    },
    handleTick(world: WorldState, context: SystemContext): WorldState {
      const afterCommands = this.handleCommands(world, context);
      return advanceConstruction(afterCommands, context, data);
    },
  };
}
