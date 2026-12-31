import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createGatherSystem } from '../../src/core/production/gather-system.ts';
import { assignGatherTask } from '../../src/core/units/gather-task.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import { createGatherWorld, createTestGameData, quantityOfWorld } from '../helpers/game.ts';

const data = createTestGameData();
const context = (tick: number): SystemContext => ({
  tick,
  events: [],
  acceptedCommands: [],
  rejections: [],
  drawRandom: () => 0,
});

describe('M4-06 资源点存量、生长与岗位采集', () => {
  it('工人出行至资源点、消耗存量并搬运回仓库入库', () => {
    let world = createGatherWorld([{ id: 2, unitId: 'base:woodcutter' }]);
    const woodBefore = quantityOfWorld(world, 'base:wood');
    const gather = createGatherSystem(data);
    const units = createUnitSystem(data);
    world = gather.handleTick(world, context(1));
    expect(world.domain!.units.find((unit) => unit.id === 2)?.task?.kind).toBe('gather');
    for (let tick = 2; tick <= 60; tick += 1) {
      world = units.handleTick(world, context(tick));
    }
    expect(quantityOfWorld(world, 'base:wood')).toBe(woodBefore + 1);
    expect(
      world.domain!.map.resourceNodes.find((node) => node.goodId === 'base:wood')?.remaining,
    ).toBe(4);
    expect(world.domain!.units.find((unit) => unit.id === 2)?.task).toBeNull();
  });

  it('资源耗尽后不再采集，重生节点可按速率恢复', () => {
    let world = createGatherWorld([{ id: 2, unitId: 'base:woodcutter' }]);
    world = assignGatherTask(world, 2, data);
    const exhausted = {
      ...world,
      domain: {
        ...world.domain!,
        map: {
          ...world.domain!.map,
          resourceNodes: world.domain!.map.resourceNodes.map((node) =>
            node.goodId === 'base:wood' ? { ...node, remaining: 0, regrowPerTick: 2 } : node,
          ),
        },
      },
    };
    const gather = createGatherSystem(data);
    const regrown = gather.handleTick(exhausted, context(1));
    expect(
      regrown.domain!.map.resourceNodes.find((node) => node.goodId === 'base:wood')?.remaining,
    ).toBe(2);
    expect(regrown.domain!.units.find((unit) => unit.id === 2)?.task?.kind).toBe('gather');
    expect(LOCAL_PLAYER_HAND_ID).toBe('hand:player');
  });
});
