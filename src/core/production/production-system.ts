/** 生产系统：按配方消耗输入并计时产出，输出转入所属阵营仓库；缺料/缺工/断路/满仓可读。 */

import type { GameData } from '../data.ts';
import type { BuildingState } from '../domain.ts';
import { isEntranceConnected } from '../buildings/entrance.ts';
import { addGoods } from '../inventory/inventory.ts';
import { warehouseCapacity } from '../inventory/warehouse.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';
import { advanceRecipe, getRecipeForBuilding, hasRecipeInputs } from './recipe-runner.ts';
import { productionStallReason } from './stall-reason.ts';

function workerStatus(
  world: WorldState,
  handId: BuildingState['handId'],
): 'ok' | 'eating' | 'none' {
  const allUnits = world.domain?.units ?? [];
  if (allUnits.length === 0) return 'ok';
  const units = allUnits.filter((unit) => unit.handId === handId && unit.status !== 'dead');
  if (units.length === 0) return 'none';
  if (units.some((unit) => unit.status !== 'eating' && unit.task?.kind !== 'eat')) return 'ok';
  if (units.some((unit) => unit.status === 'eating' || unit.task?.kind === 'eat')) return 'eating';
  return 'none';
}

/** 将成品缓冲转入仓库；完全转入返回 true，满仓返回 false。 */
function flushOutputs(
  world: WorldState,
  building: BuildingState,
): { readonly world: WorldState; readonly full: boolean } {
  let next = world;
  let outputStock = [...building.outputStock];
  for (let index = 0; index < outputStock.length; index += 1) {
    const item = outputStock[index]!;
    for (let count = 0; count < item.quantity; count += 1) {
      const added = addGoods(next, building.handId, item.goodId, 1, warehouseCapacity());
      if (added.reason !== null) {
        outputStock = outputStock
          .map((entry, current) =>
            current === index ? { ...entry, quantity: entry.quantity - count } : entry,
          )
          .filter((entry) => entry.quantity > 0);
        return {
          world: {
            ...next,
            domain: {
              ...next.domain!,
              buildings: next.domain!.buildings.map((b) =>
                b.id === building.id ? { ...b, outputStock } : b,
              ),
            },
          },
          full: true,
        };
      }
      next = added.world;
    }
  }
  return {
    world: {
      ...next,
      domain: {
        ...next.domain!,
        buildings: next.domain!.buildings.map((b) =>
          b.id === building.id ? { ...b, outputStock: [] } : b,
        ),
      },
    },
    full: false,
  };
}

export function advanceProduction(
  world: WorldState,
  context: SystemContext,
  data: GameData,
): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  let next = world;
  const ids = domain.buildings.map((building) => building.id).sort((a, b) => a - b);
  for (const id of ids) {
    const current = next.domain?.buildings.find((building) => building.id === id);
    if (current === undefined || current.status !== 'complete') continue;
    const recipe = getRecipeForBuilding(current, data);
    if (recipe === undefined) continue;

    const flushed = flushOutputs(next, current);
    next = flushed.world;
    if (flushed.full) {
      next = setBuilding(next, id, { stallReason: 'warehouse_full' });
      continue;
    }

    const building = next.domain!.buildings.find((item) => item.id === id)!;
    const roadConnected = isEntranceConnected(next, building, data);
    const hasInputs = building.productionProgress > 0 || hasRecipeInputs(building, recipe);
    const worker = workerStatus(next, building.handId);
    const baseStall = productionStallReason({
      hasRoad: roadConnected,
      hasInputs,
      hasWorker: worker === 'ok',
      warehouseFull: false,
    });
    const stall = baseStall === 'no_worker' && worker === 'eating' ? 'workers_eating' : baseStall;
    if (stall !== null) {
      next = setBuilding(next, id, { stallReason: stall });
      if (stall !== building.stallReason) {
        context.events.push({
          tick: context.tick,
          type: 'world_notice',
          code: stall,
          messageKey: `alert.${stall}`,
          handId: building.handId,
        });
      }
      continue;
    }
    const advanced = advanceRecipe({ ...building, stallReason: null }, recipe);
    next = setBuilding(next, id, advanced.building);
    if (advanced.completed) {
      context.events.push({
        tick: context.tick,
        type: 'world_notice',
        code: 'production_complete',
        messageKey: 'alert.production_complete',
        handId: building.handId,
      });
    }
  }
  return next;
}

function setBuilding(world: WorldState, id: number, patch: Partial<BuildingState>): WorldState {
  const domain = world.domain!;
  return {
    ...world,
    domain: {
      ...domain,
      buildings: domain.buildings.map((building) =>
        building.id === id ? { ...building, ...patch } : building,
      ),
    },
  };
}

export function createProductionSystem(data: GameData) {
  return {
    handleTick(world: WorldState, context: SystemContext): WorldState {
      return advanceProduction(world, context, data);
    },
  };
}

export { workerStatus };
