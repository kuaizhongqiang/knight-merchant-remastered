/** 任务目标条件原语评估（纯状态查询，无通用脚本语言）。 */

import type { MissionCondition, MissionDefinition } from '../../contracts/mission.ts';
import { findHand, LOCAL_PLAYER_HAND_ID, type HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { MissionObjectiveProgress } from '../mode/game-mode.ts';
import { getStockQuantity } from '../inventory/inventory.ts';
import type { WorldState } from '../systems/slots.ts';

export const MISSION_CONDITION_KINDS = [
  'stock_at_least',
  'building_complete',
  'road_complete',
  'unit_count',
  'canteen_food',
] as const;

export function resolveMissionHand(world: WorldState, mission?: MissionDefinition): HandId {
  if (mission?.handId !== undefined && findHand(world.hands, mission.handId) !== undefined) {
    return mission.handId;
  }
  const local = world.hands.find(
    (hand) => hand.isLocalPlayer === true && hand.id === LOCAL_PLAYER_HAND_ID,
  );
  return local?.id ?? world.hands[0]?.id ?? LOCAL_PLAYER_HAND_ID;
}

/** 评估单个条件原语的指标值；完成阈值统一由目标的 requiredCount 判定。 */
export function evaluateCondition(
  condition: MissionCondition,
  world: WorldState,
  handId: HandId,
  data: GameData,
): number {
  const domain = world.domain;
  if (domain === undefined) return 0;
  switch (condition.kind) {
    case 'stock_at_least':
      return getStockQuantity(world, handId, condition.goodId);
    case 'building_complete':
      return domain.buildings.filter(
        (building) =>
          building.handId === handId &&
          building.status === 'complete' &&
          building.buildingId === condition.buildingId,
      ).length;
    case 'road_complete':
      return domain.roads.cells.filter(
        (cell) => cell.handId === handId && cell.status === 'complete',
      ).length;
    case 'unit_count':
      return domain.units.filter(
        (unit) =>
          unit.handId === handId && unit.status !== 'dead' && unit.unitId === condition.unitId,
      ).length;
    case 'canteen_food':
      return domain.buildings
        .filter(
          (building) =>
            building.handId === handId &&
            building.status === 'complete' &&
            data.buildings.get(building.buildingId)?.role === 'canteen',
        )
        .reduce((sum, building) => sum + building.foodStock, 0);
  }
}

export function evaluateMissionProgress(
  mission: MissionDefinition,
  world: WorldState,
  handId: HandId,
  data: GameData,
): readonly MissionObjectiveProgress[] {
  return mission.objectives.map((objective) => {
    const value = evaluateCondition(objective.condition, world, handId, data);
    const progress = Math.min(objective.requiredCount, Math.max(0, value));
    return { id: objective.id, progress, completed: value >= objective.requiredCount };
  });
}
