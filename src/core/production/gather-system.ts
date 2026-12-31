/** 采集系统：资源点生长与岗位工人采集任务派发（木工/农夫/矿工）。 */

import type { GameData } from '../data.ts';
import { tickResourceNodes } from '../resources/resource-node-state.ts';
import { assignGatherTask, gatherGoodsForRole } from '../units/gather-task.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

export function advanceGather(world: WorldState, data: GameData): WorldState {
  let next = tickResourceNodes(world);
  const domain = next.domain;
  if (domain === undefined) return next;
  const unitIds = domain.units
    .filter((unit) => {
      if (unit.status !== 'idle' || unit.task !== null || unit.handId === undefined) return false;
      const role = data.units.get(unit.unitId)?.role;
      return gatherGoodsForRole(role).length > 0;
    })
    .map((unit) => unit.id)
    .sort((left, right) => left - right);
  for (const unitId of unitIds) {
    next = assignGatherTask(next, unitId, data);
  }
  return next;
}

export function createGatherSystem(data: GameData) {
  return {
    handleTick(world: WorldState, context: SystemContext): WorldState {
      void context;
      return advanceGather(world, data);
    },
  };
}
