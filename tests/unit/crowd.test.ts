import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { withCompleteRoads } from '../../src/core/roads/road-system.ts';
import {
  CROWD_SIDESTEP_TICKS,
  isTileOccupied,
  resolveCrowdBeforeMove,
} from '../../src/core/units/crowd.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { createTestDomain, createTestGameData, createTestSimulation } from '../helpers/game.ts';

const data = createTestGameData();

function worldWithUnits(positions: readonly { id: number; x: number; y: number }[]) {
  const base = withCompleteRoads(
    createTestSimulation({ domain: createTestDomain() }).world,
    [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
      { x: 4, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 2 },
      { x: 3, y: 2 },
      { x: 4, y: 2 },
    ],
    LOCAL_PLAYER_HAND_ID,
    data,
  );
  const units = positions.map((position) =>
    createUnit(
      position.id,
      position.id === 1 ? 'base:carrier' : 'base:builder',
      LOCAL_PLAYER_HAND_ID,
      position.x,
      position.y,
    ),
  );
  return { ...base, domain: { ...base.domain!, units } };
}

describe('M4-04 每格 1 单位、侧身 10 tick 与改道', () => {
  it('每格 1 单位占用判定与死亡单位释放', () => {
    const world = worldWithUnits([{ id: 1, x: 2, y: 1 }]);
    expect(isTileOccupied(world, 2, 1)).toBe(true);
    expect(isTileOccupied(world, 3, 1)).toBe(false);
    const dead = {
      ...world,
      domain: {
        ...world.domain!,
        units: world.domain!.units.map((unit) => ({ ...unit, status: 'dead' as const })),
      },
    };
    expect(isTileOccupied(dead, 2, 1)).toBe(false);
  });

  it('迎面相遇侧身多花 10 tick，且可改道避开占用格', () => {
    const world = worldWithUnits([
      { id: 1, x: 2, y: 1 },
      { id: 2, x: 3, y: 1 },
    ]);
    const left = {
      ...world.domain!.units[0]!,
      status: 'hauling' as const,
      path: [
        { x: 2, y: 1 },
        { x: 3, y: 1 },
        { x: 4, y: 1 },
      ],
      pathIndex: 0,
    };
    const right = {
      ...world.domain!.units[1]!,
      status: 'hauling' as const,
      path: [
        { x: 3, y: 1 },
        { x: 2, y: 1 },
        { x: 1, y: 1 },
      ],
      pathIndex: 0,
    };
    const withPaths = {
      ...world,
      domain: { ...world.domain!, units: [left, right] },
    };
    // 双排道路提供改道路径：应改道而非等待
    const rerouted = resolveCrowdBeforeMove(withPaths, left);
    expect(rerouted.rerouted).toBe(true);
    expect(rerouted.unit.path.some((point) => point.y === 2)).toBe(true);

    // 单排道路无法改道：迎面相遇增加 10 tick
    const singleRow = withCompleteRoads(
      createTestSimulation({ domain: createTestDomain() }).world,
      [
        { x: 1, y: 1 },
        { x: 2, y: 1 },
        { x: 3, y: 1 },
        { x: 4, y: 1 },
      ],
      LOCAL_PLAYER_HAND_ID,
      data,
    );
    const narrowWorld = {
      ...singleRow,
      domain: {
        ...singleRow.domain!,
        units: [
          {
            ...left,
            path: [
              { x: 2, y: 1 },
              { x: 3, y: 1 },
              { x: 4, y: 1 },
            ],
          },
          {
            ...right,
            path: [
              { x: 3, y: 1 },
              { x: 2, y: 1 },
              { x: 1, y: 1 },
            ],
          },
        ],
      },
    };
    const sidestep = resolveCrowdBeforeMove(narrowWorld, narrowWorld.domain!.units[0]!);
    expect(sidestep.sidestep).toBe(true);
    expect(sidestep.unit.waitTicks).toBe(-CROWD_SIDESTEP_TICKS);
  });
});
