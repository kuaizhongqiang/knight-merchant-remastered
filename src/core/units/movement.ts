/** 步行移动与窄路降效最小计算（S4a，M3-06）；每格 1 单位/侧身拥堵归 M4-04。 */

import type { GameData } from '../data.ts';
import type { GridPoint, RoadState, UnitState } from '../domain.ts';
import { ROAD_DIRECTIONS } from '../roads/road-graph.ts';

/** 20 分钟 × 20 Hz。 */
export const SATIETY_MAX_TICKS = 20 * 60 * 20;
/** Q-24=A：饱食低于上限 1/4 触发用餐。 */
export const SATIETY_EAT_THRESHOLD = Math.floor(SATIETY_MAX_TICKS / 4);

/** 窄路判定：完工道路格 4 向连接数 ≤ 2 且无并行邻道，降低移动效率。 */
export function isNarrowRoad(roads: RoadState, x: number, y: number): boolean {
  const complete = new Set(
    roads.cells.filter((cell) => cell.status === 'complete').map((cell) => `${cell.x}:${cell.y}`),
  );
  if (!complete.has(`${x}:${y}`)) return true;
  let neighborCount = 0;
  let parallel = false;
  for (const direction of ROAD_DIRECTIONS) {
    if (complete.has(`${x + direction.x}:${y + direction.y}`)) neighborCount += 1;
  }
  // 存在同行或同列的相邻道路（如双车道）视为宽路。
  if (complete.has(`${x + 1}:${y}`) || complete.has(`${x - 1}:${y}`)) {
    if (complete.has(`${x + 1}:${y - 1}`) || complete.has(`${x - 1}:${y - 1}`)) parallel = true;
    if (complete.has(`${x + 1}:${y + 1}`) || complete.has(`${x - 1}:${y + 1}`)) parallel = true;
  }
  return !parallel && neighborCount <= 2;
}

export function movementTicksForTile(
  unit: UnitState,
  roads: RoadState,
  point: GridPoint,
  data: GameData,
): number {
  const base = data.units.get(unit.unitId)?.ticksPerTile ?? 2;
  return base + (isNarrowRoad(roads, point.x, point.y) ? 1 : 0);
}

/** 单位已实际移动或路径结束：清除侧身延迟标记，允许下一次相遇重新判定。 */
export function clearSidestepPending(unit: UnitState): UnitState {
  if (unit.sidestepPending !== true) return unit;
  const cleared = { ...unit };
  delete cleared.sidestepPending;
  return cleared;
}

/** 沿路径推进 1 tick；未到下一格则 waitTicks 递增，禁止瞬移。跳过与当前坐标重复的路径起点。 */
export function stepMovement(
  unit: UnitState,
  roads: RoadState,
  data: GameData,
): { readonly unit: UnitState; readonly arrived: boolean; readonly moved: boolean } {
  let index = unit.pathIndex;
  while (
    index < unit.path.length &&
    unit.path[index]!.x === unit.x &&
    unit.path[index]!.y === unit.y
  ) {
    index += 1;
  }
  const normalized: UnitState =
    index === unit.pathIndex ? unit : { ...unit, pathIndex: index, waitTicks: 0 };
  if (index >= normalized.path.length) {
    return { unit: clearSidestepPending(normalized), arrived: true, moved: false };
  }
  const next = normalized.path[index]!;
  const required = movementTicksForTile(normalized, roads, next, data);
  if (normalized.waitTicks + 1 < required) {
    return {
      unit: { ...normalized, waitTicks: normalized.waitTicks + 1 },
      arrived: false,
      moved: false,
    };
  }
  const arrived = index + 1 >= normalized.path.length;
  return {
    unit: {
      ...clearSidestepPending(normalized),
      x: next.x,
      y: next.y,
      pathIndex: index + 1,
      waitTicks: 0,
      status: arrived ? 'idle' : normalized.status,
    },
    arrived,
    moved: true,
  };
}
