import { describe, expect, it } from 'vitest';
import type { ContentId } from '../../src/contracts/ids.ts';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import type { BuildingState, DomainState, Simulation } from '../../src/core/index.ts';
import {
  createAiCommander,
  createAiObservation,
  deserialize,
  hashWorld,
  restoreSimulation,
  serialize,
} from '../../src/core/index.ts';
import { createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();

function hiddenObstacleDomain(): DomainState {
  // 位于 AI 首选地块上方且入口/原点均在 AI 初始视野之外（视野半径 2）。
  const hidden: BuildingState = {
    id: 900,
    buildingId: 'base:warehouse',
    handId: LOCAL_PLAYER_HAND_ID,
    x: 11,
    y: 0,
    width: 2,
    height: 2,
    entrance: { x: 11, y: 1 },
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

describe('AI 指挥官反馈记忆存读档一致性（Issue #159）', () => {
  it('中途存读档后阻塞格与待验证下令恢复，后续世界哈希、命令与通知计数与不中断运行一致', () => {
    let simulation = createRealSimulation({
      domain: hiddenObstacleDomain(),
      nextEntityId: 1000,
      mode: 'none',
    });
    const commander = createAiCommander(AI_HAND_ID, setup.data);
    const initialObservation = createAiObservation(simulation.world, AI_HAND_ID, setup.data);
    expect(initialObservation.visibleEnemyBuildings).toEqual([]);

    let restored: Simulation | null = null;
    let restoredCommander: ReturnType<typeof createAiCommander> | null = null;
    const uninterruptedCommands: string[] = [];
    const restoredCommands: string[] = [];

    for (let tick = 1; tick <= 60; tick += 1) {
      simulation = simulation.step();
      const commands = commander.decide(simulation.world, simulation.commandQueue.nextCommandId);
      for (const command of commands) simulation = simulation.submit(command);
      if (tick > 20)
        uninterruptedCommands.push(...commands.map((command) => JSON.stringify(command)));

      if (tick === 20) {
        const memory = commander.snapshotMemory();
        expect(memory.handId).toBe(AI_HAND_ID);
        expect(memory.blockedSites).toEqual(['11:1']);
        expect(memory.pendingPlacement).not.toBeNull();
        const save = serialize(simulation, { speed: 1 }, { ai: memory });
        expect(save.ai).toEqual(memory);
        const loaded = deserialize(JSON.stringify(save));
        restored = restoreSimulation(loaded, {
          slotRegistry: simulation.slotRegistry,
          knownGoods: setup.knownGoods as readonly ContentId[],
          mapId: setup.map.mapId,
          contentVersion: setup.pack.contentVersion,
        });
        restoredCommander = createAiCommander(AI_HAND_ID, setup.data, loaded.ai ?? null);
        expect(restoredCommander.snapshotMemory()).toEqual(memory);
        expect(hashWorld(restored.world)).toBe(hashWorld(simulation.world));
        continue;
      }
      if (restored !== null && restoredCommander !== null) {
        restored = restored.step();
        const restoredBatch = restoredCommander.decide(
          restored.world,
          restored.commandQueue.nextCommandId,
        );
        for (const command of restoredBatch) {
          restored = restored.submit(command);
          restoredCommands.push(JSON.stringify(command));
        }
        expect(hashWorld(restored.world)).toBe(hashWorld(simulation.world));
        expect(restoredCommander.snapshotMemory()).toEqual(commander.snapshotMemory());
      }
    }

    expect(restored).not.toBeNull();
    expect(restoredCommands).toEqual(uninterruptedCommands);
    const occupancyConflicts = (value: Simulation): number =>
      value.audit.filter(
        (event) =>
          event.type === 'world_notice' &&
          event.code === 'occupancy_conflict' &&
          event.handId === AI_HAND_ID,
      ).length;
    expect(occupancyConflicts(simulation)).toBe(2);
    expect(occupancyConflicts(restored!)).toBe(occupancyConflicts(simulation));
    expect(
      simulation.audit.filter(
        (event) => event.type === 'command_rejected' && event.rejection.handId === AI_HAND_ID,
      ),
    ).toEqual([]);
    const sawmill = restored!.world.domain!.buildings.find(
      (building) => building.handId === AI_HAND_ID && building.buildingId === 'base:sawmill',
    );
    expect(sawmill).toBeDefined();
    expect(`${sawmill!.x},${sawmill!.y}`).toBe('13,1');
  });
});
