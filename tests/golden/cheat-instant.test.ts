import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createGameSlotRegistry } from '../../src/app/game.ts';
import {
  createSimulation,
  deserialize,
  hashWorld,
  restoreSimulation,
  serialize,
  type Simulation,
} from '../../src/core/index.ts';
import {
  createSettlementWorld,
  createTestGameData,
  quantityOfWorld,
  TEST_GOODS,
} from '../helpers/game.ts';

const data = createTestGameData();

function freshSimulation(): Simulation {
  const world = createSettlementWorld({ data });
  return createSimulation({
    seed: 20261229,
    mapId: 'versus-01',
    contentVersion: 'base-0.1.0',
    knownGoods: TEST_GOODS,
    enabledSlots: ['command_validation', 'roads_construction', 'production'],
    initialStock: world.stock,
    domain: world.domain!,
    nextEntityId: world.nextEntityId,
    slotRegistry: createGameSlotRegistry(data),
  });
}

const commands: readonly (readonly [number, Command])[] = [
  [
    1,
    {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'SYSTEM_SET_CHEAT_MODE',
      payload: { enabled: true },
    },
  ],
  [
    1,
    {
      commandId: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'PLACE_BUILDING',
      payload: { buildingId: 'base:sawmill', x: 3, y: 1 },
    },
  ],
  [
    2,
    {
      commandId: 3,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_COMPLETE_TICK',
      payload: { targetHandId: LOCAL_PLAYER_HAND_ID },
    },
  ],
];

describe('黄金场景：1 tick 完成生产与建造', () => {
  it('固定种子与命令序列下可回放，且中途存读档继续与不中断一致', () => {
    const run = () => {
      let simulation = freshSimulation();
      let restored: Simulation | null = null;
      for (let tick = 1; tick <= 8; tick += 1) {
        for (const [atTick, command] of commands) {
          if (atTick !== tick) continue;
          simulation = simulation.submit(command);
          if (restored !== null) restored = restored.submit(command);
        }
        simulation = simulation.step();
        if (tick === 4) {
          restored = restoreSimulation(deserialize(JSON.stringify(serialize(simulation))), {
            knownGoods: TEST_GOODS,
            slotRegistry: createGameSlotRegistry(data),
          });
        } else if (restored !== null) {
          restored = restored.step();
          expect(hashWorld(restored.world)).toBe(hashWorld(simulation.world));
        }
      }
      return { simulation, restored };
    };
    const first = run();
    const second = run();
    expect(hashWorld(first.simulation.world)).toBe(hashWorld(second.simulation.world));
    const building = first.simulation.world.domain!.buildings.find(
      (item) => item.buildingId === 'base:sawmill',
    );
    expect(building?.status).toBe('complete');
    expect(quantityOfWorld(first.simulation.world, 'base:plank')).toBe(96);
    expect(quantityOfWorld(first.simulation.world, 'base:stone')).toBe(97);
    expect(first.restored).not.toBeNull();
    expect(first.simulation.audit.some((event) => event.type === 'cheat_command_executed')).toBe(
      true,
    );
  });
});
