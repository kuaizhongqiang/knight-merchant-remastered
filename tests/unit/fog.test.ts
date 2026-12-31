import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createMapFog, getFogCell } from '../../src/render/fog.ts';

describe('开局迷雾（N5）', () => {
  it('只按本地玩家起始建筑计算可见性，不照亮 AI 基地', () => {
    const fog = createMapFog({
      width: 8,
      height: 8,
      startingBuildings: [
        { handId: LOCAL_PLAYER_HAND_ID, x: 0, y: 0 },
        { handId: AI_HAND_ID, x: 7, y: 7 },
      ],
    });
    expect(getFogCell(fog, 0, 0)).toBe('visible');
    expect(getFogCell(fog, 3, 3)).toBe('unexplored');
    expect(getFogCell(fog, 7, 7)).toBe('unexplored');
  });
});
