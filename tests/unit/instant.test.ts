import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createGameSlotRegistry } from '../../src/app/game.ts';
import {
  createSimulation,
  instantCompleteConstruction,
  instantCompleteProduction,
  planRoad,
  type Simulation,
} from '../../src/core/index.ts';
import {
  addCompleteBuilding,
  createSettlementWorld,
  createTestGameData,
  quantityOfWorld,
  TEST_GOODS,
} from '../helpers/game.ts';

const enable = (commandId: number): Command => ({
  commandId,
  handId: LOCAL_PLAYER_HAND_ID,
  type: 'SYSTEM_SET_CHEAT_MODE',
  payload: { enabled: true },
});

const completeTick = (commandId: number): Command => ({
  commandId,
  handId: LOCAL_PLAYER_HAND_ID,
  type: 'CHEAT_COMPLETE_TICK',
  payload: { targetHandId: LOCAL_PLAYER_HAND_ID },
});

function simulationFor(
  world: ReturnType<typeof createSettlementWorld>,
  enabledSlots: readonly ('command_validation' | 'roads_construction' | 'production')[],
): Simulation {
  return createSimulation({
    seed: 11,
    mapId: 'versus-01',
    contentVersion: 'base-0.1.0',
    knownGoods: TEST_GOODS,
    enabledSlots,
    initialStock: world.stock,
    domain: world.domain!,
    nextEntityId: world.nextEntityId,
    slotRegistry: createGameSlotRegistry(createTestGameData()),
  });
}

describe('M6-03 1 tick 完成生产与建造（Q-17b=A 仍按规则结算材料）', () => {
  it('生产：1 tick 完成仍按配方扣除输入并产出，随后正常入仓', () => {
    const data = createTestGameData();
    const settlement = createSettlementWorld({ data });
    const world = addCompleteBuilding(settlement, 'base:sawmill', 3, 1, data, {
      inputStock: [{ goodId: 'base:wood', quantity: 2 }],
    });
    let simulation = simulationFor(world, ['command_validation', 'production'])
      .submit(enable(1))
      .submit(completeTick(2))
      .step();
    const sawmill = () =>
      simulation.world.domain!.buildings.find((building) => building.buildingId === 'base:sawmill');
    expect(sawmill()?.productionProgress).toBe(0);
    expect(sawmill()?.inputStock).toEqual([{ goodId: 'base:wood', quantity: 1 }]);
    expect(sawmill()?.outputStock).toEqual([{ goodId: 'base:plank', quantity: 1 }]);
    expect(quantityOfWorld(simulation.world, 'base:plank')).toBe(100);
    simulation = simulation.step();
    expect(quantityOfWorld(simulation.world, 'base:plank')).toBe(101);
  });

  it('生产：无输入时不凭空完成，默认模式命令被拒绝', () => {
    const data = createTestGameData();
    const settlement = createSettlementWorld({ data });
    const world = addCompleteBuilding(settlement, 'base:sawmill', 3, 1, data, {
      inputStock: [],
    });
    const noInput = simulationFor(world, ['command_validation', 'production'])
      .submit(enable(1))
      .submit(completeTick(2))
      .step();
    const sawmill = noInput.world.domain!.buildings.find(
      (building) => building.buildingId === 'base:sawmill',
    );
    expect(sawmill?.productionProgress).toBe(0);
    expect(sawmill?.outputStock).toEqual([]);
    expect(quantityOfWorld(noInput.world, 'base:plank')).toBe(100);

    const defaultMode = simulationFor(world, ['command_validation', 'production'])
      .submit(completeTick(1))
      .step();
    expect(defaultMode.audit.find((event) => event.type === 'command_rejected')).toMatchObject({
      rejection: { reason: 'CHEAT_MODE_DISABLED' },
    });
    const untouched = defaultMode.world.domain!.buildings.find(
      (building) => building.buildingId === 'base:sawmill',
    );
    expect(untouched?.productionProgress).toBe(0);
  });

  it('建造：1 tick 完成按成本扣除材料并完工，不重复扣减已送达材料', () => {
    const data = createTestGameData();
    const settlement = createSettlementWorld({ data });
    let simulation = simulationFor(settlement, ['command_validation', 'roads_construction'])
      .submit(enable(1))
      .submit({
        commandId: 2,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'PLACE_BUILDING',
        payload: { buildingId: 'base:sawmill', x: 3, y: 1 },
      })
      .step();
    const placed = simulation.world.domain!.buildings.find(
      (building) => building.buildingId === 'base:sawmill',
    );
    expect(placed?.status).not.toBe('complete');
    const stoneBefore = quantityOfWorld(simulation.world, 'base:stone');
    const plankBefore = quantityOfWorld(simulation.world, 'base:plank');

    simulation = simulation.submit(completeTick(3)).step();
    const built = simulation.world.domain!.buildings.find(
      (building) => building.buildingId === 'base:sawmill',
    );
    expect(built?.status).toBe('complete');
    expect(built?.delivered).toEqual([]);
    expect(built?.progress).toBe(built?.requiredTicks);
    expect(quantityOfWorld(simulation.world, 'base:stone')).toBe(stoneBefore - 3);
    expect(quantityOfWorld(simulation.world, 'base:plank')).toBe(plankBefore - 4);
  });

  it('建造：材料不足或被锁定下限阻断时不完工且不部分扣减', () => {
    const data = createTestGameData();
    const settlement = createSettlementWorld({ data });
    const withBuilding = addCompleteBuilding(settlement, 'base:sawmill', 3, 1, data);
    const world = {
      ...withBuilding,
      domain: {
        ...withBuilding.domain!,
        buildings: withBuilding.domain!.buildings.map((building) =>
          building.buildingId === 'base:sawmill'
            ? { ...building, status: 'foundation' as const, progress: 0, delivered: [] }
            : building,
        ),
      },
    };
    const simulation = simulationFor(world, ['command_validation', 'roads_construction'])
      .submit(enable(1))
      .submit({
        commandId: 2,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'CHEAT_LOCK_STOCK',
        payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: 'base:stone', locked: true },
      })
      .submit(completeTick(3))
      .step();
    const built = simulation.world.domain!.buildings.find(
      (building) => building.buildingId === 'base:sawmill',
    );
    expect(built?.status).not.toBe('complete');
    expect(quantityOfWorld(simulation.world, 'base:plank')).toBe(100);
    expect(quantityOfWorld(simulation.world, 'base:stone')).toBe(100);
  });

  it('建造：在建道路按已扣材料直接完工并入连通分量', () => {
    const data = createTestGameData();
    const settlement = createSettlementWorld({ data });
    const planned = planRoad(settlement, 3, 3, LOCAL_PLAYER_HAND_ID, data);
    expect(planned.reason).toBeNull();
    const completed = instantCompleteConstruction(planned.world, LOCAL_PLAYER_HAND_ID, data);
    const cell = completed.domain!.roads.cells.find((item) => item.x === 3 && item.y === 3);
    expect(cell?.status).toBe('complete');
    expect(cell?.materials).toEqual([]);
  });

  it('直接调用 instantCompleteProduction 只消费一次输入', () => {
    const data = createTestGameData();
    const settlement = createSettlementWorld({ data });
    const world = addCompleteBuilding(settlement, 'base:sawmill', 3, 1, data, {
      inputStock: [{ goodId: 'base:wood', quantity: 3 }],
    });
    const forced = instantCompleteProduction(world, LOCAL_PLAYER_HAND_ID, data);
    const sawmill = forced.domain!.buildings.find(
      (building) => building.buildingId === 'base:sawmill',
    );
    expect(sawmill?.inputStock).toEqual([{ goodId: 'base:wood', quantity: 2 }]);
    expect(sawmill?.productionProgress).toBe(9);
  });
});
