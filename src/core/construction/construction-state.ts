/** 施工状态机：地基→待料→施工→完成；缺料/断路/无工/满仓给出可读停工原因。 */

import type { BuildingState, StallReason } from '../domain.ts';

export function withConstructionState(
  building: BuildingState,
  status: BuildingState['status'],
  stallReason: StallReason | null,
): BuildingState {
  return { ...building, status, stallReason };
}

/** 按当前输入计算下一状态；不直接改库存，由 material-reservation 与 construction-system 协同。 */
export function transitionConstruction(
  building: BuildingState,
  context: {
    readonly materialsComplete: boolean;
    readonly roadConnected: boolean;
    readonly workerAvailable: boolean;
    readonly warehouseFull: boolean;
    readonly workersEating?: boolean;
  },
): BuildingState {
  if (building.status === 'complete') return building;
  let reason: StallReason | null = null;
  if (context.warehouseFull) reason = 'warehouse_full';
  else if (!context.roadConnected) reason = 'no_road';
  else if (!context.materialsComplete) reason = 'no_materials';
  else if (!context.workerAvailable) {
    reason = context.workersEating === true ? 'workers_eating' : 'no_worker';
  }

  if (reason !== null) {
    return withConstructionState(
      building,
      reason === 'no_materials' ? 'waiting_materials' : 'stalled',
      reason,
    );
  }
  return withConstructionState(building, 'constructing', null);
}

export function completeConstruction(building: BuildingState): BuildingState {
  return {
    ...withConstructionState(building, 'complete', null),
    progress: building.requiredTicks,
    delivered: [],
  };
}
