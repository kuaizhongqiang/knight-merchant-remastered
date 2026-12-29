import { describe, expect, it } from 'vitest';
import { compareDepth, depthOf, sortByDepth, type DepthEntry } from '../../src/render/depth.ts';

describe('稳定深度排序', () => {
  it('按等距深度 x + y 升序', () => {
    expect(depthOf({ x: 0, y: 0 })).toBe(0);
    expect(depthOf({ x: 3, y: 4 })).toBe(7);
    const items: DepthEntry[] = [
      { id: 'far', tile: { x: 4, y: 4 } },
      { id: 'near', tile: { x: 0, y: 0 } },
      { id: 'mid', tile: { x: 2, y: 1 } },
    ];
    expect(sortByDepth(items).map((item) => item.id)).toEqual(['near', 'mid', 'far']);
  });

  it('同深度按层序号再按稳定 ID 排序，不依赖输入顺序', () => {
    const items: DepthEntry[] = [
      { id: 'b', tile: { x: 2, y: 2 }, layerOrder: 1 },
      { id: 'z', tile: { x: 2, y: 2 }, layerOrder: 0 },
      { id: 'a', tile: { x: 2, y: 2 }, layerOrder: 1 },
      { id: 'm', tile: { x: 2, y: 2 }, layerOrder: 0 },
    ];
    expect(sortByDepth(items).map((item) => item.id)).toEqual(['m', 'z', 'a', 'b']);
    expect(sortByDepth([...items].reverse()).map((item) => item.id)).toEqual(['m', 'z', 'a', 'b']);
  });

  it('不修改原数组', () => {
    const items: DepthEntry[] = [
      { id: 'second', tile: { x: 1, y: 1 } },
      { id: 'first', tile: { x: 0, y: 0 } },
    ];
    sortByDepth(items);
    expect(items.map((item) => item.id)).toEqual(['second', 'first']);
    expect(compareDepth(items[0]!, items[1]!)).toBeGreaterThan(0);
  });
});
