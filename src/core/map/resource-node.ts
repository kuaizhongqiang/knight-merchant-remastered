/** 地图资源点状态：存量、耗尽与确定性生长（采集循环由 M4-06 接入）。 */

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

export function iterateResourceNodes(map: MapState): readonly ResourceNodeState[] {
  return sortedResourceNodes(map);
}
