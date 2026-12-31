import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import type { ContentId } from '../../src/contracts/ids.ts';
import type { TerrainInfo } from '../../src/core/data.ts';
import {
  createMapState,
  getTile,
  inBounds,
  setTile,
  sortedResourceNodes,
  tileIndex,
} from '../../src/core/map/tile-map.ts';
import { isBuildable, isInsideMap, isPassable } from '../../src/core/map/terrain-query.ts';
import {
  getResourceNodeAt,
  harvestResourceNode,
  iterateResourceNodes,
  regrowResourceNodes,
} from '../../src/core/map/resource-node.ts';
import { minimalMapSource } from '../fixtures/maps/minimal.ts';

const terrains = new Map<ContentId, TerrainInfo>([
  ['base:grass', { id: 'base:grass', walkable: true, buildable: true }],
  ['base:stone', { id: 'base:stone', walkable: true, buildable: true }],
  ['base:water', { id: 'base:water', walkable: false, buildable: false }],
  ['base:forest', { id: 'base:forest', walkable: true, buildable: false }],
]);

describe('M3-01 地图、地块与通行查询', () => {
  it('边界与行优先索引一致', () => {
    const map = createMapState(minimalMapSource, [LOCAL_PLAYER_HAND_ID]);
    expect(tileIndex(3, 1, map.width)).toBe(8);
    expect(getTile(map, 3, 1)).toBe('base:forest');
    expect(getTile(map, -1, 0)).toBeUndefined();
    expect(getTile(map, 5, 0)).toBeUndefined();
    expect(getTile(map, 0, 4)).toBeUndefined();
    expect(inBounds(4, 3, map.width, map.height)).toBe(true);
    expect(isInsideMap(map, 4, 3)).toBe(true);
    expect(isInsideMap(map, 5, 3)).toBe(false);
  });

  it('不可通行与不可建造地块返回明确结果', () => {
    const map = createMapState(minimalMapSource);
    expect(isPassable(map, 1, 1, terrains)).toBe(false);
    expect(isBuildable(map, 1, 1, terrains)).toBe(false);
    expect(isPassable(map, 3, 1, terrains)).toBe(true);
    expect(isBuildable(map, 3, 1, terrains)).toBe(false);
    expect(isPassable(map, 0, 0, terrains)).toBe(true);
    expect(isBuildable(map, 0, 0, terrains)).toBe(true);
    expect(setTile(map, 1, 1, 'base:grass').tiles[tileIndex(1, 1, map.width)]).toBe('base:grass');
    expect(setTile(map, -1, 1, 'base:grass')).toBe(map);
  });

  it('资源点确定性遍历、采集与生长', () => {
    const map = createMapState(minimalMapSource, [LOCAL_PLAYER_HAND_ID]);
    expect(iterateResourceNodes(map).map((node) => node.id)).toEqual([
      'node:0:0',
      'node:3:1',
      'node:2:2',
    ]);
    expect(sortedResourceNodes(map).map((node) => node.goodId)).toEqual([
      'base:gold_ore',
      'base:wood',
      'base:stone',
    ]);
    expect(getResourceNodeAt(map, 3, 1)?.goodId).toBe('base:wood');
    const harvested = harvestResourceNode(map, 3, 1, 4);
    expect(harvested.harvested).toBe(4);
    expect(getResourceNodeAt(harvested.map, 3, 1)?.remaining).toBe(6);
    expect(regrowResourceNodes(harvested.map).resourceNodes.find((n) => n.x === 3)?.remaining).toBe(
      7,
    );
    const exhausted = harvestResourceNode(harvested.map, 3, 1, 100);
    expect(exhausted.harvested).toBe(6);
    expect(getResourceNodeAt(exhausted.map, 3, 1)?.remaining).toBe(0);
  });
});
