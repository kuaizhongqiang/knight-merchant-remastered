import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import type { BuildingState, DomainState } from '../../src/core/index.ts';
import {
  createAiCommander,
  createAiObservation,
  hashWorld,
  type Simulation,
} from '../../src/core/index.ts';
import { createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();

function withHiddenPlayerBuilding(): DomainState {
  const hidden: BuildingState = {
    id: 900,
    buildingId: 'base:warehouse',
    handId: LOCAL_PLAYER_HAND_ID,
    x: 10,
    y: 0,
    width: 2,
    height: 2,
    entrance: { x: 10, y: 2 },
    status: 'complete',
    requiredTicks: 0,
    progress: 0,
    delivered: [],
    stallReason: null,
    productionProgress: 0,
    inputStock: [],
    outputStock: [],
    foodStock: 0,
    foodCapacity: 0,
  };
  return { ...setup.baseDomain, buildings: [...setup.baseDomain.buildings, hidden] };
}

function run(ticks: number): { readonly simulation: Simulation; readonly sawmillSites: string[] } {
  let simulation = createRealSimulation({
    domain: withHiddenPlayerBuilding(),
    nextEntityId: 1000,
  });
  const commander = createAiCommander(AI_HAND_ID, setup.data);
  const sawmillSites: string[] = [];
  for (let tick = 0; tick < ticks; tick += 1) {
    simulation = simulation.step();
    for (const command of commander.decide(
      simulation.world,
      simulation.commandQueue.nextCommandId,
    )) {
      if (command.type === 'PLACE_BUILDING' && command.payload.buildingId === 'base:sawmill') {
        sawmillSites.push(`${command.payload.x},${command.payload.y}`);
      }
      simulation = simulation.submit(command);
    }
    if (
      simulation.world.domain!.buildings.some(
        (building) =>
          building.handId === AI_HAND_ID &&
          building.buildingId === 'base:sawmill' &&
          building.status === 'complete',
      )
    ) {
      break;
    }
  }
  return { simulation, sawmillSites };
}

describe('标准 AI 对不可见占位的选址反馈闭环（Issue #153）', () => {
  it('迷雾中的玩家建筑不在 AI 观察内，AI 首次被拒后改选其它地块完成锯木厂且不刷屏', () => {
    const initial = createRealSimulation({
      domain: withHiddenPlayerBuilding(),
      nextEntityId: 1000,
    });
    const initialObservation = createAiObservation(initial.world, AI_HAND_ID, setup.data);
    expect(initialObservation.visibleEnemyUnits).toEqual([]);
    expect(initialObservation.visibleEnemyBuildings).toEqual([]);
    expect(initialObservation.visibleEnemySquads).toEqual([]);

    const first = run(400);
    const second = run(400);
    expect(hashWorld(first.simulation.world)).toBe(hashWorld(second.simulation.world));
    expect(first.sawmillSites).toEqual(second.sawmillSites);

    const built = first.simulation.world.domain!.buildings.find(
      (building) =>
        building.handId === AI_HAND_ID &&
        building.buildingId === 'base:sawmill' &&
        building.status === 'complete',
    );
    expect(built).toBeDefined();
    expect(`${built!.x},${built!.y}`).not.toBe('11,1');

    // 被隐藏占位拒绝后不再对同一格重复下单，并在有限次尝试内换地块完成。
    expect(first.sawmillSites[0]).toBe('11,1');
    expect(first.sawmillSites.filter((site) => site === '11,1')).toHaveLength(1);
    expect(first.sawmillSites.length).toBeLessThanOrEqual(4);

    const conflicts = first.simulation.audit.filter(
      (event) =>
        event.type === 'world_notice' &&
        event.code === 'occupancy_conflict' &&
        event.handId === AI_HAND_ID,
    );
    expect(conflicts.length).toBeGreaterThan(0);
    expect(conflicts.length).toBeLessThanOrEqual(3);
    expect(
      first.simulation.audit.filter(
        (event) => event.type === 'command_rejected' && event.rejection.handId === AI_HAND_ID,
      ),
    ).toEqual([]);
    // AI 不读取隐藏占位：初始观察中不含该建筑。
    expect(initialObservation.visibleEnemyBuildings.some((building) => building.id === 900)).toBe(
      false,
    );
  });
});
