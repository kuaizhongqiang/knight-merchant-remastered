import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { placeBuilding } from '../../src/core/buildings/building-system.ts';
import { createConstructionSystem } from '../../src/core/construction/construction-system.ts';
import { assignBuilderTask, advanceBuilderTask } from '../../src/core/construction/builder-task.ts';
import {
  deliverMaterials,
  remainingMaterials,
} from '../../src/core/construction/material-reservation.ts';
import { hashWorld } from '../../src/core/state-hash.ts';
import {
  createSlotRegistry,
  registerSystem,
  type SystemContext,
} from '../../src/core/systems/slots.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import { createSettlementWithUnits, createTestGameData } from '../helpers/game.ts';

const data = createTestGameData();

/** 黄金场景：材料送达才施工；显式启用 roads_construction + movement 槽位。 */
describe('黄金场景：材料送达才施工', () => {
  const scenario = () => {
    let world = createSettlementWithUnits();
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const slotRegistry = registerSystem(
      registerSystem(createSlotRegistry(), 'roads_construction', (draft, context) =>
        Object.assign(draft, createConstructionSystem(data).handleTick(draft, context)),
      ),
      'movement',
      (draft, context) => Object.assign(draft, createUnitSystem(data).handleTick(draft, context)),
    );
    return { world, buildingId: placed.buildingId!, slotRegistry };
  };
  const context = (tick: number): SystemContext => ({
    tick,
    events: [],
    acceptedCommands: [],
    rejections: [],
    drawRandom: () => 0,
  });

  it('未送达材料时施工停滞，送达并由建筑工处理后完工，哈希可复现', () => {
    const { world, buildingId } = scenario();
    const construction = createConstructionSystem(data);
    const stalled = construction.handleTick(world, context(1));
    expect(stalled.domain!.buildings.find((b) => b.id === buildingId)?.stallReason).toBe(
      'no_materials',
    );
    expect(stalled.domain!.buildings.find((b) => b.id === buildingId)?.progress).toBe(0);

    let delivered = deliverMaterials(stalled, buildingId, 'base:plank', 4, data).world;
    delivered = deliverMaterials(delivered, buildingId, 'base:stone', 3, data).world;
    expect(
      remainingMaterials(
        delivered.domain!.buildings.find((b) => b.id === buildingId)!,
        data,
      ),
    ).toEqual([]);
    const assigned = assignBuilderTask(delivered, 3, buildingId);
    let finished = assigned;
    for (let tick = 2; tick <= 60; tick += 1) {
      finished = advanceBuilderTask(finished, 3, data, context(tick));
    }
    expect(finished.domain!.buildings.find((b) => b.id === buildingId)?.status).toBe('complete');
    expect(hashWorld(finished)).toBe(hashWorld(finished));
    expect(hashWorld(delivered)).not.toBe(hashWorld(finished));
  });
});
