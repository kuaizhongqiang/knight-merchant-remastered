/** 1 tick 完成建造（Q-17b=A）：仍按施工规则结算材料并校验入口连通，只跳过计时。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { GameData } from '../data.ts';
import type { BuildingState, StockItem, UnitState } from '../domain.ts';
import { isEntranceConnected } from '../buildings/entrance.ts';
import { completeConstruction } from '../construction/construction-state.ts';
import { requiredMaterials } from '../construction/material-reservation.ts';
import { addGoods, removeGoods } from '../inventory/inventory.ts';
import { warehouseCapacity } from '../inventory/warehouse.ts';
import { idleWithoutTask } from '../logistics/serf.ts';
import { completeRoad } from '../roads/road-system.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

function replaceBuilding(world: WorldState, building: BuildingState): WorldState {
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

interface IncomingToBuilding {
  readonly affectedUnitIds: readonly number[];
  readonly carriedByGood: ReadonlyMap<ContentId, number>;
  /** refunding 等待退回仓库的携带货物：不得抵作施工材料，必须作为 excess 退回。 */
  readonly refundableByGood: ReadonlyMap<ContentId, number>;
}

/**
 * 收集目标工地的在途搬运与建筑工：这些任务引用的预留与携带货物必须在完工前结清，
 * 否则完工后到达的材料会写入成品的 inputStock 并造成重复扣料。
 */
function collectIncoming(world: WorldState, building: BuildingState): IncomingToBuilding {
  const domain = world.domain;
  const reservationTarget = `building:${building.id}`;
  const affectedUnitIds: number[] = [];
  const carriedByGood = new Map<ContentId, number>();
  const refundableByGood = new Map<ContentId, number>();
  for (const unit of domain?.units ?? []) {
    if (unit.handId !== building.handId || unit.status === 'dead' || unit.task === null) continue;
    const task = unit.task;
    const reservation =
      task.reservationId === null
        ? undefined
        : domain?.reservations.find((item) => item.id === task.reservationId);
    const referencesTarget =
      (task.kind === 'haul' && task.targetId === building.id) ||
      (task.kind === 'build' && task.targetId === building.id) ||
      reservation?.target === reservationTarget;
    if (!referencesTarget) continue;
    affectedUnitIds.push(unit.id);
    if (task.kind === 'haul' && unit.carriedGood !== null && unit.carriedQuantity > 0) {
      if (task.phase === 'to_destination') {
        carriedByGood.set(
          unit.carriedGood,
          (carriedByGood.get(unit.carriedGood) ?? 0) + unit.carriedQuantity,
        );
      } else if (task.phase === 'refunding') {
        refundableByGood.set(
          unit.carriedGood,
          (refundableByGood.get(unit.carriedGood) ?? 0) + unit.carriedQuantity,
        );
      }
    }
  }
  return { affectedUnitIds, carriedByGood, refundableByGood };
}

/** 计算在途货物中可抵作施工材料的部分与超出的需退回部分。 */
function allocateIncoming(
  required: readonly StockItem[],
  delivered: readonly StockItem[],
  carriedByGood: ReadonlyMap<ContentId, number>,
): {
  readonly consumed: ReadonlyMap<ContentId, number>;
  readonly excess: readonly StockItem[];
} {
  const consumed = new Map<ContentId, number>();
  const excess: StockItem[] = [];
  const deliveredOf = (goodId: ContentId): number =>
    delivered.find((item) => item.goodId === goodId)?.quantity ?? 0;
  for (const need of required) {
    const carried = carriedByGood.get(need.goodId) ?? 0;
    if (carried <= 0) continue;
    const room = Math.max(0, need.quantity - deliveredOf(need.goodId));
    const usable = Math.min(carried, room);
    if (usable > 0) consumed.set(need.goodId, usable);
    if (carried > usable) excess.push({ goodId: need.goodId, quantity: carried - usable });
  }
  for (const [goodId, quantity] of carriedByGood) {
    if (required.some((item) => item.goodId === goodId)) continue;
    excess.push({ goodId, quantity });
  }
  return { consumed, excess };
}

function idleAfterStake(unit: UnitState): UnitState {
  return { ...idleWithoutTask(unit), carriedGood: null, carriedQuantity: 0 };
}

/**
 * 立即完成指定阵营的建造与在建道路：
 * - 建筑必须入口连通且仓库中有足够未锁定材料；先结清目标工地的在途搬运与预留，
 *   在途货物抵作已送达材料，仓库仅补扣剩余成本，完工建筑 inputStock 不残留施工材料。
 * - 道路按规划时已扣材料结算，完工后并入连通分量。
 */
export function instantCompleteConstruction(
  world: WorldState,
  handId: BuildingState['handId'],
  data: GameData,
  context?: SystemContext,
): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  let next = world;
  const ids = domain.buildings
    .filter((building) => building.handId === handId && building.status !== 'complete')
    .map((building) => building.id)
    .sort((left, right) => left - right);
  for (const id of ids) {
    const building = next.domain?.buildings.find((item) => item.id === id);
    if (building === undefined || building.status === 'complete') continue;
    if (!isEntranceConnected(next, building, data)) continue;
    const incoming = collectIncoming(next, building);
    const required = requiredMaterials(building, data);
    const { consumed, excess } = allocateIncoming(
      required,
      building.delivered,
      incoming.carriedByGood,
    );
    // refunding 携带货物已在取货时扣离仓库但尚未送达，必须原数退回；与超出的在途货物一起先入仓，
    // 满仓则本次跳过并保持世界不变，等仓库腾出空间。
    const refunds: StockItem[] = [
      ...excess,
      ...[...incoming.refundableByGood].map(([goodId, quantity]) => ({ goodId, quantity })),
    ];

    let staged = next;
    let excessFailed = false;
    for (const item of refunds) {
      const added = addGoods(
        staged,
        building.handId,
        item.goodId,
        item.quantity,
        warehouseCapacity(),
      );
      if (added.reason !== null) {
        excessFailed = true;
        break;
      }
      staged = added.world;
    }
    if (excessFailed) continue;

    const remaining: StockItem[] = required
      .map((item) => ({
        goodId: item.goodId,
        quantity:
          item.quantity -
          (building.delivered.find((entry) => entry.goodId === item.goodId)?.quantity ?? 0) -
          (consumed.get(item.goodId) ?? 0),
      }))
      .filter((item) => item.quantity > 0);
    let paid = staged;
    let affordable = true;
    for (const item of remaining) {
      const removed = removeGoods(paid, building.handId, item.goodId, item.quantity);
      if (removed.reason !== null) {
        affordable = false;
        break;
      }
      paid = removed.world;
    }
    if (!affordable) continue;

    const affected = new Set(incoming.affectedUnitIds);
    const reservationTarget = `building:${building.id}`;
    const domainAfter = paid.domain!;
    const units = domainAfter.units.map((unit) =>
      affected.has(unit.id) ? idleAfterStake(unit) : unit,
    );
    const reservations = domainAfter.reservations.map((reservation) =>
      reservation.status === 'reserved' && reservation.target === reservationTarget
        ? { ...reservation, status: 'cancelled' as const }
        : reservation,
    );
    const settled: WorldState = {
      ...paid,
      domain: { ...domainAfter, units, reservations },
    };
    const current = settled.domain!.buildings.find((item) => item.id === id) ?? building;
    const completed = completeConstruction(current);
    next = replaceBuilding(settled, completed);
    context?.events.push({
      tick: context.tick,
      type: 'world_notice',
      code: 'construction_complete',
      messageKey: 'alert.construction_complete',
      handId,
    });
  }
  const roads = (next.domain?.roads.cells ?? [])
    .filter((cell) => cell.handId === handId && cell.status !== 'complete')
    .map((cell) => ({ x: cell.x, y: cell.y }))
    .sort((left, right) => (left.y !== right.y ? left.y - right.y : left.x - right.x));
  for (const point of roads) {
    next = completeRoad(next, point.x, point.y);
  }
  return next;
}
