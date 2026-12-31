/** Q-06=B 战争迷雾渲染只读输入：只消费核心权威可见性状态，占位阶段仅冒烟。 */

import { LOCAL_PLAYER_HAND_ID, type HandId } from '../contracts/world.ts';

export type FogVisibility = 'visible' | 'explored' | 'unexplored';

export interface FogState {
  readonly width: number;
  readonly height: number;
  readonly cells: readonly FogVisibility[];
}

export interface FogPresentation {
  readonly label: string;
  readonly fillAlpha: number;
  readonly hatchSpacing: number;
}

export const FOG_PRESENTATION: Readonly<Record<FogVisibility, FogPresentation>> = {
  visible: { label: '可见', fillAlpha: 0, hatchSpacing: 0 },
  explored: { label: '已探索', fillAlpha: 0.24, hatchSpacing: 12 },
  unexplored: { label: '未探索', fillAlpha: 0.72, hatchSpacing: 6 },
};

export const FOG_VISIBILITIES: readonly FogVisibility[] = ['visible', 'explored', 'unexplored'];

export function getFogCell(fog: FogState, x: number, y: number): FogVisibility {
  if (x < 0 || y < 0 || x >= fog.width || y >= fog.height) return 'unexplored';
  return fog.cells[y * fog.width + x] ?? 'unexplored';
}

export function createSmokeFog(width: number, height: number): FogState {
  const cells: FogVisibility[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const distance = Math.abs(x - width / 2) + Math.abs(y - height / 2);
      cells.push(distance <= 1 ? 'visible' : distance <= 3 ? 'explored' : 'unexplored');
    }
  }
  return { width, height, cells };
}
export interface FogBuilding {
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
}

export interface FogMapSource {
  readonly width: number;
  readonly height: number;
  readonly startingBuildings: readonly FogBuilding[];
}

/** Derive visibility from the local player's starting buildings only (N5). */
export function createMapFog(map: FogMapSource): FogState {
  const playerBuildings = map.startingBuildings.filter(
    (building) => building.handId === LOCAL_PLAYER_HAND_ID,
  );
  const cells: FogVisibility[] = [];
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const nearest = playerBuildings.reduce((min, building) => {
        const distance = Math.abs(x - building.x) + Math.abs(y - building.y);
        return Math.min(min, distance);
      }, Number.POSITIVE_INFINITY);
      cells.push(nearest <= 2 ? 'visible' : nearest <= 3 ? 'explored' : 'unexplored');
    }
  }
  return { width: map.width, height: map.height, cells };
}
