/** 道路邻接与 4 向路段查询：只有完工道路并入可通行路网。 */

import type { GridPoint, RoadCell, RoadState } from '../domain.ts';

export const ROAD_DIRECTIONS: readonly GridPoint[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

export function roadKey(x: number, y: number): string {
  return `${x}:${y}`;
}

export function getRoadCell(roads: RoadState, x: number, y: number): RoadCell | undefined {
  return roads.cells.find((cell) => cell.x === x && cell.y === y);
}

export function getCompleteRoadCells(roads: RoadState): readonly RoadCell[] {
  return roads.cells.filter((cell) => cell.status === 'complete');
}

/** 4 向邻接，严格排除对角；只返回完工道路。 */
export function roadNeighbors(roads: RoadState, x: number, y: number): readonly RoadCell[] {
  const complete = new Set(
    roads.cells.filter((cell) => cell.status === 'complete').map((cell) => roadKey(cell.x, cell.y)),
  );
  const neighbors: RoadCell[] = [];
  for (const direction of ROAD_DIRECTIONS) {
    const cell = roads.cells.find(
      (candidate) =>
        candidate.x === x + direction.x &&
        candidate.y === y + direction.y &&
        candidate.status === 'complete' &&
        complete.has(roadKey(candidate.x, candidate.y)),
    );
    if (cell !== undefined) neighbors.push(cell);
  }
  return neighbors.sort((left, right) =>
    left.y !== right.y ? left.y - right.y : left.x - right.x,
  );
}

export function isRoadPassable(roads: RoadState, x: number, y: number): boolean {
  return getRoadCell(roads, x, y)?.status === 'complete';
}
