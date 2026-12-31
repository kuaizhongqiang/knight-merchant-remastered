/** 资源点存量、生长与就近查询：资源点是地图上的真实来源，不是装饰。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { GridPoint, ResourceNodeState } from '../domain.ts';
import { harvestResourceNode, regrowResourceNodes } from '../map/resource-node.ts';
import type { WorldState } from '../systems/slots.ts';

export function tickResourceNodes(world: WorldState): WorldState {
  const domain = world.domain;
  if (domain === undefined) return world;
  const map = regrowResourceNodes(domain.map);
  return map === domain.map ? world : { ...world, domain: { ...domain, map } };
}

export function consumeResourceNode(
  world: WorldState,
  nodeId: string,
  quantity: number,
): { readonly world: WorldState; readonly harvested: number } {
  const domain = world.domain;
  const node = domain?.map.resourceNodes.find((item) => item.id === nodeId);
  if (domain === undefined || node === undefined) return { world, harvested: 0 };
  const result = harvestResourceNode(domain.map, node.x, node.y, quantity);
  if (result.harvested === 0) return { world, harvested: 0 };
  return {
    world: { ...world, domain: { ...domain, map: result.map } },
    harvested: result.harvested,
  };
}

/** 最近的可播种作物资源点（耗尽或未满，供农夫播种—收割循环；Issue #163）。 */
export function findNearestSowableNode(
  world: WorldState,
  goodIds: readonly ContentId[],
  from: GridPoint,
): ResourceNodeState | undefined {
  const nodes = (world.domain?.map.resourceNodes ?? [])
    .filter((node) => node.remaining < node.max && goodIds.includes(node.goodId))
    .sort((left, right) => {
      const leftDistance = Math.abs(left.x - from.x) + Math.abs(left.y - from.y);
      const rightDistance = Math.abs(right.x - from.x) + Math.abs(right.y - from.y);
      if (leftDistance !== rightDistance) return leftDistance - rightDistance;
      if (left.y !== right.y) return left.y - right.y;
      return left.x - right.x;
    });
  return nodes[0];
}

export function findNearestResourceNode(
  world: WorldState,
  goodIds: readonly ContentId[],
  from: GridPoint,
): ResourceNodeState | undefined {
  const nodes = (world.domain?.map.resourceNodes ?? [])
    .filter((node) => node.remaining > 0 && goodIds.includes(node.goodId))
    .sort((left, right) => {
      const leftDistance = Math.abs(left.x - from.x) + Math.abs(left.y - from.y);
      const rightDistance = Math.abs(right.x - from.x) + Math.abs(right.y - from.y);
      if (leftDistance !== rightDistance) return leftDistance - rightDistance;
      if (left.y !== right.y) return left.y - right.y;
      return left.x - right.x;
    });
  return nodes[0];
}
