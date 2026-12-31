/** 地图资源点状态：存量、耗尽与确定性生长（采集循环由 M4-06 接入）。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { MapState, ResourceNodeState } from '../domain.ts';
import { inBounds, sortedResourceNodes } from './tile-map.ts';

export function getResourceNodeAt(
  map: MapState,
  x: number,
  y: number,
): ResourceNodeState | undefined {
  if (!inBounds(x, y, map.width, map.height)) return undefined;
  return map.resourceNodes.find((node) => node.x === x && node.y === y);
}

export function harvestResourceNode(
  map: MapState,
  x: number,
  y: number,
  quantity: number,
): { readonly map: MapState; readonly harvested: number } {
  const index = map.resourceNodes.findIndex((node) => node.x === x && node.y === y);
  if (index < 0 || !Number.isInteger(quantity) || quantity <= 0) {
    return { map, harvested: 0 };
  }
  const node = map.resourceNodes[index]!;
  const harvested = Math.min(node.remaining, quantity);
  const updated = map.resourceNodes.map((current, currentIndex) =>
    currentIndex === index ? { ...current, remaining: current.remaining - harvested } : current,
  );
  return { map: { ...map, resourceNodes: updated }, harvested };
}

export function regrowResourceNodes(map: MapState): MapState {
  let changed = false;
  const resourceNodes = map.resourceNodes.map((node) => {
    if (node.regrowPerTick <= 0 || node.remaining >= node.max) return node;
    changed = true;
    return { ...node, remaining: Math.min(node.max, node.remaining + node.regrowPerTick) };
  });
  return changed ? { ...map, resourceNodes } : map;
}

/** 资源点生长态（Issue #163）：充盈/生长/耗尽，渲染层据此选择资源点三态贴图。 */
export type ResourceNodeStage = 'full' | 'growing' | 'depleted';

/** 农夫可播种—收割的作物货物（Issue #163）。 */
export const SOWABLE_GOODS: readonly ContentId[] = ['base:wheat', 'base:grapes'];

export function isSowableGood(goodId: ContentId): boolean {
  return SOWABLE_GOODS.includes(goodId);
}

export function resourceNodeStage(node: ResourceNodeState): ResourceNodeStage {
  if (node.remaining <= 0) return 'depleted';
  if (node.remaining < node.max) return 'growing';
  return 'full';
}

/** 播种：把已耗尽/稀疏的作物资源点恢复到至少指定存量（不超过 max）。 */
export function sowResourceNode(
  map: MapState,
  x: number,
  y: number,
  quantity: number,
): { readonly map: MapState; readonly added: number } {
  const index = map.resourceNodes.findIndex((node) => node.x === x && node.y === y);
  if (index < 0 || !Number.isInteger(quantity) || quantity <= 0) {
    return { map, added: 0 };
  }
  const node = map.resourceNodes[index]!;
  const next = Math.min(node.max, node.remaining + quantity);
  const added = next - node.remaining;
  if (added <= 0) return { map, added: 0 };
  return {
    map: {
      ...map,
      resourceNodes: map.resourceNodes.map((current, currentIndex) =>
        currentIndex === index ? { ...current, remaining: next } : current,
      ),
    },
    added,
  };
}

export function iterateResourceNodes(map: MapState): readonly ResourceNodeState[] {
  return sortedResourceNodes(map);
}
