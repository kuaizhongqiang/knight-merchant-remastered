import { describe, expect, it } from 'vitest';
import { createFogFromVisibility, getFogCell } from '../../src/render/fog.ts';

describe('战争迷雾来自权威可见性（Issue #162）', () => {
  it('直接把本地玩家可见性数组转换为迷雾格，不按起始建筑推导', () => {
    const fog = createFogFromVisibility(2, 2, ['visible', 'explored', 'unexplored', 'visible']);
    expect(getFogCell(fog, 0, 0)).toBe('visible');
    expect(getFogCell(fog, 1, 0)).toBe('explored');
    expect(getFogCell(fog, 0, 1)).toBe('unexplored');
    expect(getFogCell(fog, 1, 1)).toBe('visible');
    expect(getFogCell(fog, 9, 9)).toBe('unexplored');
  });
});
