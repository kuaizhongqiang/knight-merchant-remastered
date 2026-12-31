/** S4b 拥堵与避让：每格 1 单位、迎面相遇侧身多花 10 tick、可改道。 */

import type { GridPoint, UnitState } from '../domain.ts';
import { findRoadPathAvoiding } from './pathfinding.ts';
import type { WorldState } from '../systems/slots.ts';

export const CROWD_SIDESTEP_TICKS = 10;

export function tileOccupants(
  world: WorldState,
  x: number,
  y: number,
  excludeUnitId?: number,
): readonly UnitState[] {
  return (world.domain?.units ?? []).filter(
    (unit) => unit.id !== excludeUnitId && unit.status !== 'dead' && unit.x === x && unit.y === y,
  );
}

export function isTileOccupied(
  world: WorldState,
  x: number,
  y: number,
  excludeUnitId?: number,
): boolean {
  return tileOccupants(world, x, y, excludeUnitId).length >= 1;
}

/** 单位下一步将进入的格子（跳过与当前坐标重复的路径起点）。 */
export function nextPointOf(unit: UnitState): GridPoint | undefined {
  let index = unit.pathIndex;
  while (
    index < unit.path.length &&
    unit.path[index]!.x === unit.x &&
    unit.path[index]!.y === unit.y
  ) {
    index += 1;
  }
  return unit.path[index];
}

export interface CrowdResolution {
  readonly world: WorldState;
  readonly unit: UnitState;
  /** 被静止单位阻挡，本 tick 不推进。 */
  readonly blocked: boolean;
  /** 发生迎面相遇侧身，额外增加 10 tick。 */
  readonly sidestep: boolean;
  /** 是否已改道。 */
  readonly rerouted: boolean;
  /** 迎面相遇无法改道时需与之交换位置的对方单位 ID（侧身后通过）。 */
  readonly swapWith?: number;
}

/** 处理单步前的拥堵：迎面相遇加 10 tick 并尝试改道；静止占位则等待或改道。 */
export function resolveCrowdBeforeMove(world: WorldState, unit: UnitState): CrowdResolution {
  const domain = world.domain;
  let index = unit.pathIndex;
  while (
    index < unit.path.length &&
    unit.path[index]!.x === unit.x &&
    unit.path[index]!.y === unit.y
  ) {
    index += 1;
  }
  if (domain === undefined || index >= unit.path.length) {
    return { world, unit, blocked: false, sidestep: false, rerouted: false };
  }
  // 侧身延迟进行中（含延迟结束但尚未迈出下一步）：不再重复叠加惩罚，防止原地活锁。
  if (unit.sidestepPending === true) {
    return { world, unit, blocked: false, sidestep: false, rerouted: false };
  }
  const next = unit.path[index]!;
  const target = unit.path[unit.path.length - 1]!;
  // 到达目标格视为可进入（送达/抵达不被占用格阻断）。
  if (next.x === target.x && next.y === target.y) {
    return { world, unit, blocked: false, sidestep: false, rerouted: false };
  }
  const occupants = tileOccupants(world, next.x, next.y, unit.id);
  if (occupants.length === 0) {
    return { world, unit, blocked: false, sidestep: false, rerouted: false };
  }
  // 已处于侧身延迟中的单位不再叠加惩罚，等待 stepMovement 自然推进。
  if (unit.waitTicks < 0) {
    return { world, unit, blocked: false, sidestep: false, rerouted: false };
  }
  const occupied = new Set(
    (domain.units ?? [])
      .filter((other) => other.id !== unit.id && other.status !== 'dead')
      .map((other) => `${other.x}:${other.y}`),
  );
  const alternate = findRoadPathAvoiding(domain.roads, { x: unit.x, y: unit.y }, target, occupied);
  const headOnUnit = occupants.find((other) => {
    const otherNext = nextPointOf(other);
    return otherNext !== undefined && otherNext.x === unit.x && otherNext.y === unit.y;
  });
  const headOn = headOnUnit !== undefined;
  const alternateNext = alternate?.[1];
  const usefulAlternate =
    alternate !== null &&
    alternateNext !== undefined &&
    (alternateNext.x !== next.x || alternateNext.y !== next.y);
  if (usefulAlternate) {
    // 改道已经避开占用格：不扣减 waitTicks；沿替代路径移动前跳过重复改道判定。
    const rerouted: UnitState = {
      ...unit,
      path: alternate,
      pathIndex: 1,
      ...(headOn ? { sidestepPending: true } : {}),
    };
    return { world, unit: rerouted, blocked: false, sidestep: false, rerouted: true };
  }
  if (headOn) {
    const waiting: UnitState = {
      ...unit,
      waitTicks: unit.waitTicks - CROWD_SIDESTEP_TICKS,
      sidestepPending: true,
    };
    return {
      world,
      unit: waiting,
      blocked: false,
      sidestep: true,
      rerouted: false,
      ...(headOnUnit !== undefined ? { swapWith: headOnUnit.id } : {}),
    };
  }
  return { world, unit, blocked: true, sidestep: false, rerouted: false };
}

export function occupiedTiles(world: WorldState): ReadonlySet<string> {
  return new Set(
    (world.domain?.units ?? [])
      .filter((unit) => unit.status !== 'dead')
      .map((unit) => `${unit.x}:${unit.y}`),
  );
}

export function unitTiles(world: WorldState): readonly GridPoint[] {
  return (world.domain?.units ?? [])
    .filter((unit) => unit.status !== 'dead')
    .map((unit) => ({ x: unit.x, y: unit.y }));
}
