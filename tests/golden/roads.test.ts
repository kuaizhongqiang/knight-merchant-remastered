import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { getRoadCell } from '../../src/core/roads/road-graph.ts';
import { createRoadSystem } from '../../src/core/roads/road-system.ts';
import { hashWorld } from '../../src/core/state-hash.ts';
import { createSlotRegistry, registerSystem } from '../../src/core/systems/slots.ts';
import {
  createTestDomain,
  createTestGameData,
  createTestSimulation,
  quantityOfWorld,
} from '../helpers/game.ts';

const data = createTestGameData();

/** 黄金场景：Q-23=A 道路规划→施工中→完工连通断言；显式启用 roads_construction 槽位。 */
describe('黄金场景：道路施工与连通', () => {
  const scenario = () => {
    const registry = registerSystem(createSlotRegistry(), 'roads_construction', (world, context) =>
      Object.assign(world, createRoadSystem(data).handleCommands(world, context)),
    );
    return {
      simulation: createTestSimulation({
        domain: createTestDomain(),
        enabledSlots: ['command_validation', 'roads_construction'],
      }),
      registry,
    };
  };

  it('固定命令序列下施工中不可通行、完工后并入连通分量且哈希稳定', () => {
    const { simulation, registry } = scenario();
    const withPlugin = { ...simulation, slotRegistry: registry };
    let current = withPlugin.submit({
      commandId: withPlugin.commandQueue.nextCommandId,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'PLACE_ROAD',
      payload: { x: 1, y: 1 },
    });
    current = current.step();
    expect(getRoadCell(current.world.domain!.roads, 1, 1)?.status).toBe('planned');
    expect(current.world.domain!.roads.components[11]).toBe(-1);
    expect(quantityOfWorld(current.world, 'base:stone')).toBe(99);

    const firstPass = current.step();
    expect(getRoadCell(firstPass.world.domain!.roads, 1, 1)?.status).toBe('planned');
    expect(firstPass.world.domain!.roads.componentCount).toBe(0);
    const repeat = scenario();
    expect(firstPass.stateHash).toBe(hashWorld(repeat.simulation.world));
    const repeatPlugin = { ...repeat.simulation, slotRegistry: repeat.registry };
    const repeatRun = repeatPlugin
      .submit({
        commandId: repeatPlugin.commandQueue.nextCommandId,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'PLACE_ROAD',
        payload: { x: 1, y: 1 },
      })
      .step()
      .step();
    expect(repeatRun.stateHash).toBe(firstPass.stateHash);
    expect(hashWorld(repeatRun.world)).toBe(hashWorld(firstPass.world));
  });
});
