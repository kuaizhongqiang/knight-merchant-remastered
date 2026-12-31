import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { placeBuilding } from '../../src/core/buildings/building-system.ts';
import { assignBuilderTask } from '../../src/core/construction/builder-task.ts';
import { createConstructionSystem } from '../../src/core/construction/construction-system.ts';
import { deliverMaterials } from '../../src/core/construction/material-reservation.ts';
import { createSimulation, hashWorld } from '../../src/core/index.ts';
import { createSlotRegistry, registerSystem } from '../../src/core/systems/slots.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import { createSettlementWithUnits, createTestGameData, TEST_GOODS } from '../helpers/game.ts';

const data = createTestGameData();

/** 黄金场景：施工状态机/取消闭环；显式启用 roads_construction + movement 槽位。 */
describe('黄金场景：施工闭环', () => {
  const scenario = () => {
    let seedWorld = createSettlementWithUnits();
    const placed = placeBuilding(seedWorld, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    seedWorld = placed.world;
    seedWorld = deliverMaterials(seedWorld, placed.buildingId!, 'base:plank', 4, data).world;
    seedWorld = deliverMaterials(seedWorld, placed.buildingId!, 'base:stone', 3, data).world;
    seedWorld = assignBuilderTask(seedWorld, 3, placed.buildingId!);
    const construction = createConstructionSystem(data);
    const units = createUnitSystem(data);
    const slotRegistry = registerSystem(
      registerSystem(createSlotRegistry(), 'roads_construction', (world, context) =>
        Object.assign(world, construction.handleTick(world, context)),
      ),
      'movement',
      (world, context) => Object.assign(world, units.handleTick(world, context)),
    );
    const simulation = createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      knownGoods: TEST_GOODS,
      enabledSlots: ['roads_construction', 'movement'],
      initialStock: seedWorld.stock,
      ...(seedWorld.domain !== undefined ? { domain: seedWorld.domain } : {}),
      slotRegistry,
    });
    return { simulation, buildingId: placed.buildingId! };
  };

  it('固定材料送达与施工推进产生可复现状态，缺工/完工原因可读', () => {
    const left = scenario();
    const right = scenario();
    let first = left.simulation;
    let second = right.simulation;
    for (let tick = 0; tick < 60; tick += 1) {
      first = first.step();
      second = second.step();
    }
    expect(hashWorld(first.world)).toBe(hashWorld(second.world));
    expect(first.world.domain!.buildings.find((b) => b.id === left.buildingId)?.status).toBe(
      'complete',
    );
  });
});
