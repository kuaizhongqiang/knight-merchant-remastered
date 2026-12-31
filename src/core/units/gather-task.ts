/** 采集任务：岗位工人出行至资源点→采集并消耗存量→搬运回仓库入库。 */

import { gatherGoodsForRole, type GameData } from '../data.ts';
import type { GridPoint, UnitState } from '../domain.ts';
import { entranceRoadCells } from '../buildings/entrance.ts';
import { addGoods } from '../inventory/inventory.ts';
import { warehouseCapacity } from '../inventory/warehouse.ts';
import {
  findNearestResourceNode,
  findNearestSowableNode,
  consumeResourceNode,
} from '../resources/resource-node-state.ts';
import { isSowableGood, sowResourceNode } from '../map/resource-node.ts';
import { idleWithoutTask, replaceUnit } from '../logistics/serf.ts';
import { findRoadPath } from './pathfinding.ts';
import { stepMovement } from './movement.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';

/** 每个资源点采集 1 件所需 tick。 */
export const GATHER_TICKS = 5;
/** 农夫播种一次所需 tick（Issue #163 播种—收割周期）。 */
export const SOW_TICKS = 10;
/** 一次播种补回的资源点存量。 */
export const SOW_AMOUNT = 5;

export { gatherGoodsForRole };

function nodeAdjacentRoad(world: WorldState, x: number, y: number): GridPoint | null {
  const roads = world.domain?.roads;
  if (roads === undefined) return null;
  const candidates: GridPoint[] = [
    { x, y: y - 1 },
    { x: x + 1, y },
    { x, y: y + 1 },
    { x: x - 1, y },
  ];
  for (const point of candidates) {
    if (
      roads.cells.some(
        (cell) => cell.x === point.x && cell.y === point.y && cell.status === 'complete',
      )
    ) {
      return point;
    }
  }
  return null;
}

function warehouseRoadPoint(
  world: WorldState,
  handId: UnitState['handId'],
  data: GameData,
): GridPoint | null {
  const warehouses = (world.domain?.buildings ?? [])
    .filter(
      (building) =>
        building.handId === handId &&
        building.status === 'complete' &&
        data.buildings.get(building.buildingId)?.role === 'warehouse',
    )
    .sort((left, right) => left.id - right.id);
  for (const warehouse of warehouses) {
    const roads = entranceRoadCells(world, warehouse);
    if (roads.length > 0) return roads[0]!;
  }
  return null;
}

export function assignGatherTask(world: WorldState, unitId: number, data: GameData): WorldState {
  const domain = world.domain;
  const unit = domain?.units.find((item) => item.id === unitId);
  if (domain === undefined || unit === undefined || unit.task !== null) return world;
  const role = data.units.get(unit.unitId)?.role;
  const goods = gatherGoodsForRole(role);
  if (goods.length === 0) return world;
  let node = findNearestResourceNode(world, goods, { x: unit.x, y: unit.y });
  if (node === undefined && role === 'farmer') {
    // 作物耗尽后农夫仍会前往最近的作物地块播种，再收割（Issue #163）。
    node = findNearestSowableNode(world, goods, { x: unit.x, y: unit.y });
  }
  if (node === undefined) return world;
  const site = nodeAdjacentRoad(world, node.x, node.y);
  const warehousePoint = warehouseRoadPoint(world, unit.handId, data);
  if (site === null || warehousePoint === null) return world;
  const path = findRoadPath(domain.roads, { x: unit.x, y: unit.y }, site);
  if (path === null) return world;
  return replaceUnit(world, {
    ...unit,
    status: 'gathering',
    path,
    pathIndex: 0,
    waitTicks: 0,
    task: {
      kind: 'gather',
      phase: 'to_node',
      targetId: 0,
      goodId: node.goodId,
      quantity: 1,
      origin: { x: node.x, y: node.y },
      destination: warehousePoint,
      reservationId: null,
    },
  });
}

export function advanceGatherTask(
  world: WorldState,
  unitId: number,
  data: GameData,
  context?: SystemContext,
): WorldState {
  const domain = world.domain;
  const unit = domain?.units.find((item) => item.id === unitId);
  if (domain === undefined || unit === undefined || unit.task?.kind !== 'gather') return world;
  const { task } = unit;
  if (task.origin === null || task.destination === null || task.goodId === null) return world;

  if (task.phase === 'to_node') {
    const moved = stepMovement(unit, domain.roads, data);
    if (!moved.arrived) return replaceUnit(world, moved.unit);
    return replaceUnit(world, {
      ...moved.unit,
      status: 'gathering',
      waitTicks: 0,
      task: { ...task, phase: 'harvesting' },
    });
  }

  if (task.phase === 'harvesting') {
    if (unit.waitTicks + 1 < GATHER_TICKS) {
      return replaceUnit(world, { ...unit, waitTicks: unit.waitTicks + 1 });
    }
    const nodeId = `node:${task.origin.x}:${task.origin.y}`;
    const consumed = consumeResourceNode(world, nodeId, 1);
    if (consumed.harvested === 0) {
      const role = data.units.get(unit.unitId)?.role;
      if (role === 'farmer' && isSowableGood(task.goodId)) {
        return replaceUnit(world, {
          ...unit,
          status: 'gathering',
          waitTicks: 0,
          task: { ...task, phase: 'sowing' },
        });
      }
      return replaceUnit(world, { ...unit, status: 'idle', task: null, waitTicks: 0 });
    }
    const returnPath = findRoadPath(
      consumed.world.domain!.roads,
      { x: unit.x, y: unit.y },
      task.destination,
    );
    const carrying: UnitState = {
      ...unit,
      carriedGood: task.goodId,
      carriedQuantity: 1,
      waitTicks: 0,
      path: returnPath ?? [],
      pathIndex: 0,
      task: { ...task, phase: 'to_warehouse' },
    };
    return replaceUnit(consumed.world, carrying);
  }

  if (task.phase === 'sowing') {
    if (unit.waitTicks + 1 < SOW_TICKS) {
      return replaceUnit(world, { ...unit, waitTicks: unit.waitTicks + 1 });
    }
    const sown = sowResourceNode(domain.map, task.origin.x, task.origin.y, SOW_AMOUNT);
    const nextWorld: WorldState =
      sown.added > 0 ? { ...world, domain: { ...domain, map: sown.map } } : world;
    return replaceUnit(nextWorld, {
      ...unit,
      status: 'gathering',
      waitTicks: 0,
      task: { ...task, phase: 'harvesting' },
    });
  }

  if (task.phase === 'to_warehouse') {
    const carriedGood = unit.carriedGood;
    if (carriedGood === null || unit.carriedQuantity !== 1) {
      return replaceUnit(world, { ...unit, status: 'idle', task: null });
    }
    let current = unit;
    if (current.path.length === 0 || current.pathIndex >= current.path.length) {
      const retry = findRoadPath(domain.roads, { x: current.x, y: current.y }, task.destination);
      if (retry === null) return world;
      current = { ...current, path: retry, pathIndex: 0, waitTicks: 0 };
    }
    const moved = stepMovement(current, domain.roads, data);
    if (!moved.arrived) return replaceUnit(world, moved.unit);
    const added = addGoods(world, unit.handId, carriedGood, 1, warehouseCapacity());
    if (added.reason !== null) {
      if (context !== undefined && unit.lastNoticeCode !== added.reason) {
        context.events.push({
          tick: context.tick,
          type: 'world_notice',
          code: added.reason,
          messageKey: `alert.${added.reason}`,
          handId: unit.handId,
        });
      }
      return replaceUnit(world, {
        ...moved.unit,
        carriedGood,
        lastNoticeCode: added.reason,
      });
    }
    context?.events.push({
      tick: context.tick,
      type: 'world_notice',
      code: 'gather_completed',
      messageKey: 'alert.gather_completed',
      handId: unit.handId,
    });
    return replaceUnit(added.world, {
      ...idleWithoutTask(moved.unit),
      carriedGood: null,
      carriedQuantity: 0,
    });
  }
  return world;
}
