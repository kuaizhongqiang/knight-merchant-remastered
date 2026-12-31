import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { placeBuilding } from '../../src/core/buildings/building-system.ts';
import { advanceBuilderTask, assignBuilderTask } from '../../src/core/construction/builder-task.ts';
import { deliverMaterials } from '../../src/core/construction/material-reservation.ts';
import { advanceRoadTask, assignRoadTask } from '../../src/core/construction/road-task.ts';
import { planRoad, startRoadConstruction } from '../../src/core/roads/road-system.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import { createSettlementWithUnits, createTestGameData } from '../helpers/game.ts';

const data = createTestGameData();
const context: SystemContext = {
  tick: 1,
  events: [],
  acceptedCommands: [],
  rejections: [],
  drawRandom: () => 0,
};

describe('M3-06 建筑工任务与修路任务', () => {
  it('赴工地→消耗送达材料推进施工→完工释放占用', () => {
    let world = createSettlementWithUnits();
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const id = placed.buildingId!;
    world = deliverMaterials(world, id, 'base:plank', 4, data).world;
    world = deliverMaterials(world, id, 'base:stone', 3, data).world;
    world = assignBuilderTask(world, 3, id);
    expect(world.domain!.units.find((unit) => unit.id === 3)?.task?.kind).toBe('build');
    for (let tick = 0; tick < 60; tick += 1) {
      world = advanceBuilderTask(world, 3, data, context);
    }
    expect(world.domain!.buildings.find((b) => b.id === id)?.status).toBe('complete');
    expect(world.domain!.units.find((unit) => unit.id === 3)?.task).toBeNull();
  });

  it('Q-23=A 建筑工到现场推进道路施工，完工后才并入连通分量', () => {
    let world = createSettlementWithUnits();
    world = planRoad(world, 6, 4, LOCAL_PLAYER_HAND_ID, data).world;
    world = startRoadConstruction(world, 6, 4);
    expect(world.domain!.roads.components[46]).toBe(-1);
    world = assignRoadTask(world, 3, { x: 6, y: 4 });
    expect(world.domain!.units.find((unit) => unit.id === 3)?.task?.kind).toBe('road');
    for (let tick = 0; tick < 30; tick += 1) {
      world = advanceRoadTask(world, 3, data);
    }
    const cell = world.domain!.roads.cells.find((item) => item.x === 6 && item.y === 4);
    expect(cell?.status).toBe('complete');
    expect(world.domain!.roads.components[46]).toBe(0);
    expect(world.domain!.units.find((unit) => unit.id === 3)?.task).toBeNull();
  });
});
