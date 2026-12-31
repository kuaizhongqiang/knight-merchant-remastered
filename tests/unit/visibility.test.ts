import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createMapState } from '../../src/core/map/tile-map.ts';
import {
  getVisibility,
  isExploredBy,
  isVisibleTo,
  updateVisibility,
  visibleTiles,
  type VisionSource,
} from '../../src/core/map/visibility.ts';
import { minimalMapSource } from '../fixtures/maps/minimal.ts';

const hands = [LOCAL_PLAYER_HAND_ID, AI_HAND_ID] as const;

describe('M3-01 Q-06=B 可见性与迷雾状态', () => {
  it('未探索/已探索/当前可见三态按确定性半径更新且不回退', () => {
    let map = createMapState(minimalMapSource, hands);
    expect(getVisibility(map, LOCAL_PLAYER_HAND_ID, 0, 0)).toBe(0);
    const sources: readonly VisionSource[] = [
      { handId: LOCAL_PLAYER_HAND_ID, x: 1, y: 1, radius: 2 },
    ];
    map = updateVisibility(map, hands, sources);
    expect(getVisibility(map, LOCAL_PLAYER_HAND_ID, 1, 1)).toBe(2);
    expect(getVisibility(map, LOCAL_PLAYER_HAND_ID, 3, 1)).toBe(2);
    expect(getVisibility(map, LOCAL_PLAYER_HAND_ID, 4, 3)).toBe(0);
    expect(visibleTiles(map, LOCAL_PLAYER_HAND_ID)).toHaveLength(11);
    // AI 只消费自身视野，不共享玩家视野
    expect(isVisibleTo(map, AI_HAND_ID, 1, 1)).toBe(false);

    map = updateVisibility(map, hands, []);
    expect(getVisibility(map, LOCAL_PLAYER_HAND_ID, 1, 1)).toBe(1);
    expect(isExploredBy(map, LOCAL_PLAYER_HAND_ID, 1, 1)).toBe(true);
    expect(isVisibleTo(map, LOCAL_PLAYER_HAND_ID, 1, 1)).toBe(false);
    expect(getVisibility(map, LOCAL_PLAYER_HAND_ID, 4, 3)).toBe(0);
  });

  it('相同输入重复更新结果完全一致', () => {
    const map = createMapState(minimalMapSource, hands);
    const sources: readonly VisionSource[] = [
      { handId: LOCAL_PLAYER_HAND_ID, x: 0, y: 0, radius: 1 },
      { handId: AI_HAND_ID, x: 4, y: 3, radius: 1 },
    ];
    expect(updateVisibility(map, hands, sources)).toEqual(updateVisibility(map, hands, sources));
  });
});
