/** 饿死判定：饱食归零即死亡，携带货物退回仓库库存以保持守恒（Q-24=A）。 */

import type { UnitState } from '../domain.ts';
import { addGoods } from '../inventory/inventory.ts';
import { warehouseCapacity } from '../inventory/warehouse.ts';
import { releaseReservation } from '../logistics/reservation.ts';
import { replaceUnit } from '../logistics/serf.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

export function starveUnit(
  world: WorldState,
  unit: UnitState,
  context?: SystemContext,
): WorldState {
  let next = world;
  let retainedCargo = false;
  if (unit.carriedGood !== null && unit.carriedQuantity > 0) {
    const added = addGoods(
      next,
      unit.handId,
      unit.carriedGood,
      unit.carriedQuantity,
      warehouseCapacity(),
    );
    if (added.reason === null) {
      next = added.world;
    } else {
      // 满仓无法退货：货物保留在尸体上并输出明确事件，不得静默丢失。
      retainedCargo = true;
      context?.events.push({
        tick: context.tick,
        type: 'world_notice',
        code: added.reason,
        messageKey: `alert.${added.reason}`,
        handId: unit.handId,
      });
    }
  }
  if (unit.task?.reservationId !== null && unit.task?.reservationId !== undefined) {
    next = releaseReservation(next, unit.task.reservationId);
  }
  context?.events.push({
    tick: context.tick,
    type: 'world_notice',
    code: 'unit_starved',
    messageKey: 'alert.unit_starved',
    handId: unit.handId,
  });
  return replaceUnit(next, {
    ...unit,
    status: 'dead',
    task: null,
    path: [],
    pathIndex: 0,
    waitTicks: 0,
    satiety: 0,
    ...(retainedCargo ? {} : { carriedGood: null, carriedQuantity: 0 }),
  });
}

/** 结算所有饱食归零且尚未死亡的单位。 */
export function applyStarvation(world: WorldState, context?: SystemContext): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  let next = world;
  const ids = domain.units
    .filter((unit) => unit.status !== 'dead' && unit.satiety <= 0)
    .map((unit) => unit.id)
    .sort((left, right) => left - right);
  for (const id of ids) {
    const unit = next.domain?.units.find((item) => item.id === id);
    if (unit === undefined || unit.status === 'dead') continue;
    next = starveUnit(next, unit, context);
  }
  return next;
}
