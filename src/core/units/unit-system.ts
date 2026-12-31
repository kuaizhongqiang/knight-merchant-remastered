/** 单位任务编排：每 tick 按稳定 ID 顺序推进搬运/施工/修路任务，预留饱食扣减。 */

import type { GameData } from '../data.ts';
import { advanceBuilderTask } from '../construction/builder-task.ts';
import { advanceRoadTask } from '../construction/road-task.ts';
import { advanceHaulTask } from '../logistics/haul-task.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

export function advanceUnits(
  world: WorldState,
  context: SystemContext,
  data: GameData,
): WorldState {
  const domain = world.domain;
  if (domain === undefined || domain.units.length === 0) return world;
  let next = world;
  const unitIds = domain.units.map((unit) => unit.id).sort((left, right) => left - right);
  for (const unitId of unitIds) {
    const unit = next.domain?.units.find((item) => item.id === unitId);
    if (unit === undefined || unit.status === 'dead') continue;
    switch (unit.task?.kind) {
      case 'haul':
        next = advanceHaulTask(next, unitId, data, context);
        break;
      case 'build':
        next = advanceBuilderTask(next, unitId, data, context);
        break;
      case 'road':
        next = advanceRoadTask(next, unitId, data);
        break;
      default:
        break;
    }
  }
  return next;
}

export function createUnitSystem(data: GameData) {
  return {
    handleTick(world: WorldState, context: SystemContext): WorldState {
      return advanceUnits(world, context, data);
    },
  };
}
