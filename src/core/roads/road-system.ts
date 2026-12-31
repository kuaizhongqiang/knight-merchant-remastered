/** 道路系统：Q-23=A 规划→施工中→完工；仅完工道路并入连通分量。 */

import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { DomainState, GridPoint, RoadCell, RoadState, StockItem } from '../domain.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';
import { getTile } from '../map/tile-map.ts';
import { isPassable } from '../map/terrain-query.ts';
import { getBuildingAt } from '../buildings/placement.ts';
import { removeGoods } from '../inventory/inventory.ts';
import { availableStock } from '../logistics/reservation.ts';
import { idleWithoutTask } from '../logistics/serf.ts';
import { computeRoadConnectivity, updateConnectivity } from './connectivity.ts';
import { getRoadCell } from './road-graph.ts';

function requireDomain(world: WorldState): DomainState {
  if (world.domain === undefined) {
    throw new Error('道路系统需要已初始化的领域状态');
  }
  return world.domain;
}

function addToStock(world: WorldState, handId: HandId, items: readonly StockItem[]): WorldState {
  const stock = world.stock.map((entry) => ({ ...entry }));
  for (const item of items) {
    if (item.quantity <= 0) continue;
    const index = stock.findIndex(
      (entry) => entry.handId === handId && entry.goodId === item.goodId,
    );
    if (index >= 0) {
      stock[index] = { ...stock[index]!, quantity: stock[index]!.quantity + item.quantity };
    } else {
      stock.push({ handId, goodId: item.goodId, quantity: item.quantity, locked: false });
    }
  }
  return { ...world, stock };
}

function canAfford(world: WorldState, handId: HandId, cost: readonly StockItem[]): boolean {
  const needed = new Map<string, number>();
  for (const item of cost) {
    if (item.quantity <= 0) continue;
    needed.set(item.goodId, (needed.get(item.goodId) ?? 0) + item.quantity);
  }
  for (const [goodId, quantity] of needed) {
    if (availableStock(world, handId, goodId as StockItem['goodId']) < quantity) return false;
  }
  return true;
}

function removeFromStock(
  world: WorldState,
  handId: HandId,
  cost: readonly StockItem[],
): { readonly world: WorldState; readonly reason: string | null } {
  let next = world;
  for (const item of cost) {
    if (item.quantity <= 0) continue;
    const removed = removeGoods(next, handId, item.goodId, item.quantity);
    if (removed.reason !== null) return { world, reason: removed.reason };
    next = removed.world;
  }
  return { world: next, reason: null };
}

function withRoads(world: WorldState, roads: RoadState): WorldState {
  const domain = requireDomain(world);
  return { ...world, domain: { ...domain, roads } };
}

/** 规划道路：校验地形与成本，扣减材料至工地待消耗；此时不入连通图。 */
export function planRoad(
  world: WorldState,
  x: number,
  y: number,
  handId: HandId,
  data: GameData,
): { readonly world: WorldState; readonly reason: string | null } {
  const domain = requireDomain(world);
  const { map, roads, buildings } = domain;
  if (getTile(map, x, y) === undefined || !isPassable(map, x, y, data.terrains)) {
    return { world, reason: 'out_of_bounds' };
  }
  if (getRoadCell(roads, x, y) !== undefined) {
    return { world, reason: 'already_exists' };
  }
  if (getBuildingAt(buildings, x, y) !== undefined) {
    return { world, reason: 'occupancy_conflict' };
  }
  if (!canAfford(world, handId, data.roadCost)) {
    return { world, reason: 'no_materials' };
  }
  const cost = data.roadCost.map((item) => ({ ...item }));
  const charged = removeFromStock(world, handId, cost);
  if (charged.reason !== null) {
    return { world, reason: 'no_materials' };
  }
  const cell: RoadCell = {
    x,
    y,
    handId,
    status: 'planned',
    progress: 0,
    requiredTicks: data.roadTicks,
    materials: cost,
  };
  const cells = [...roads.cells, cell].sort((left, right) =>
    left.y !== right.y ? left.y - right.y : left.x - right.x,
  );
  const nextRoads = updateConnectivity({ ...roads, cells }, map.width, map.height, [{ x, y }]);
  return { world: withRoads(charged.world, nextRoads), reason: null };
}

/** 建筑工抵达现场开工：planned → under_construction。 */
export function startRoadConstruction(world: WorldState, x: number, y: number): WorldState {
  const domain = requireDomain(world);
  const { roads } = domain;
  const cells = roads.cells.map((cell) =>
    cell.x === x && cell.y === y && cell.status === 'planned'
      ? { ...cell, status: 'under_construction' as const }
      : cell,
  );
  return withRoads(world, { ...roads, cells });
}

/** 完工：消耗工地材料，并入连通分量（Q-23=A）。 */
export function completeRoad(world: WorldState, x: number, y: number): WorldState {
  const domain = requireDomain(world);
  const { map, roads } = domain;
  const cells = roads.cells.map((cell) =>
    cell.x === x && cell.y === y && cell.status !== 'complete'
      ? { ...cell, status: 'complete' as const, progress: cell.requiredTicks, materials: [] }
      : cell,
  );
  const updated = updateConnectivity({ ...roads, cells }, map.width, map.height, [{ x, y }]);
  return withRoads(world, updated);
}

/** 施工进度推进，达到 requiredTicks 自动完工。 */
export function advanceRoadConstruction(
  world: WorldState,
  x: number,
  y: number,
  ticks: number,
): WorldState {
  const cell = getRoadCell(requireDomain(world).roads, x, y);
  if (cell === undefined || cell.status !== 'under_construction') return world;
  const progress = cell.progress + ticks;
  const domain = requireDomain(world);
  const cells = domain.roads.cells.map((item) =>
    item.x === x && item.y === y
      ? { ...item, progress: Math.min(item.requiredTicks, progress) }
      : item,
  );
  const constructed = withRoads(world, { ...domain.roads, cells });
  return progress >= cell.requiredTicks ? completeRoad(constructed, x, y) : constructed;
}

/** 拆除道路：未完工返还工地材料，完工道路材料已消耗不返还。 */
export function removeRoad(
  world: WorldState,
  x: number,
  y: number,
  handId?: HandId,
): { readonly world: WorldState; readonly reason: string | null } {
  const domain = requireDomain(world);
  const { map, roads } = domain;
  const cell = getRoadCell(roads, x, y);
  if (cell === undefined) return { world, reason: 'not_found' };
  if (handId !== undefined && cell.handId !== handId) {
    return { world, reason: 'cross_faction' };
  }
  const cells = roads.cells.filter((item) => !(item.x === x && item.y === y));
  let next = withRoads(world, { ...roads, cells });
  if (cell.status !== 'complete' && cell.materials.length > 0) {
    next = addToStock(next, cell.handId, cell.materials);
  }
  next = withRoads(
    next,
    updateConnectivity(requireDomain(next).roads, map.width, map.height, [{ x, y }]),
  );
  const units = (next.domain?.units ?? []).map((unit) =>
    unit.status !== 'dead' &&
    unit.task?.kind === 'road' &&
    unit.task.origin?.x === x &&
    unit.task.origin?.y === y
      ? idleWithoutTask(unit)
      : unit,
  );
  return { world: { ...next, domain: { ...requireDomain(next), units } }, reason: null };
}

/** 将已完工道路直接写入权威状态（供道路图/连通单元测试与地图初始化使用）。 */
export function withCompleteRoads(
  world: WorldState,
  points: readonly GridPoint[],
  handId: HandId,
  data: GameData,
): WorldState {
  const domain = requireDomain(world);
  const existing = domain.roads.cells.filter(
    (cell) => !points.some((point) => point.x === cell.x && point.y === cell.y),
  );
  const added: RoadCell[] = points.map(({ x, y }) => ({
    x,
    y,
    handId,
    status: 'complete',
    progress: data.roadTicks,
    requiredTicks: data.roadTicks,
    materials: [],
  }));
  const cells = [...existing, ...added].sort((left, right) =>
    left.y !== right.y ? left.y - right.y : left.x - right.x,
  );
  const connectivity = computeRoadConnectivity(domain.map.width, domain.map.height, cells);
  return withRoads(world, { cells, ...connectivity, version: domain.roads.version + 1 });
}

export function createRoadSystem(data: GameData) {
  return {
    handleCommands(world: WorldState, context: SystemContext): WorldState {
      let next = world;
      for (const command of context.acceptedCommands) {
        if (command.type === 'PLACE_ROAD') {
          const result = planRoad(next, command.payload.x, command.payload.y, command.handId, data);
          if (result.reason !== null) {
            context.events.push({
              tick: context.tick,
              type: 'world_notice',
              code: result.reason,
              messageKey: `alert.${result.reason}`,
              handId: command.handId,
            });
          }
          next = result.world;
        } else if (command.type === 'REMOVE_ROAD') {
          const result = removeRoad(next, command.payload.x, command.payload.y, command.handId);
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
          }
          next = result.world;
        }
      }
      return next;
    },
  };
}
