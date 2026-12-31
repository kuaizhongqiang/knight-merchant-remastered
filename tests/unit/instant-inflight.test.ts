import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { checkReservationInvariants, createSimulation } from '../../src/core/index.ts';
import { createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();

function quantity(world: ReturnType<typeof createRealSimulation>['world'], goodId: string): number {
  return (
    world.stock.find((entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === goodId)
      ?.quantity ?? 0
  );
}

const enableCheat = (commandId: number): Command => ({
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

describe('M6-03 快捷建造处理在途搬运（Issue #151）', () => {
  it('存在携带石料的在途搬运工时 1 tick 完工只扣一次成本且不把施工材料写入 inputStock', () => {
    let simulation = createRealSimulation({ mode: 'mission' });
    const initialStone = quantity(simulation.world, 'base:stone');
    const initialPlank = quantity(simulation.world, 'base:plank');
    simulation = simulation
      .submit(enableCheat(1))
      .submit({
        commandId: 2,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'PLACE_BUILDING',
        payload: { buildingId: 'base:sawmill', x: 3, y: 1 },
      })
      .step();
    const placed = simulation.world.domain!.buildings.find(
      (building) =>
        building.handId === LOCAL_PLAYER_HAND_ID && building.buildingId === 'base:sawmill',
    );
    expect(placed).toBeDefined();
    expect(placed?.status).not.toBe('complete');

    let foundInTransit = false;
    for (let tick = 0; tick < 80 && !foundInTransit; tick += 1) {
      simulation = simulation.step();
      const building = simulation.world.domain!.buildings.find((item) => item.id === placed!.id);
      if (building === undefined || building.status === 'complete') break;
      const inTransit = simulation.world.domain!.units.find(
        (unit) =>
          unit.handId === LOCAL_PLAYER_HAND_ID &&
          unit.task?.kind === 'haul' &&
          unit.task.targetId === building.id &&
          unit.task.phase === 'to_destination' &&
          unit.carriedGood !== null &&
          unit.carriedQuantity > 0,
      );
      if (inTransit === undefined) continue;
      foundInTransit = true;
      const activeBefore = simulation.world
        .domain!.reservations.filter(
          (reservation) =>
            reservation.target === `building:${building.id}` && reservation.status === 'reserved',
        )
        .map((reservation) => reservation.id);

      simulation = simulation.submit(completeTick(simulation.commandQueue.nextCommandId)).step();
      const built = simulation.world.domain!.buildings.find((item) => item.id === building.id);
      expect(built?.status).toBe('complete');
      expect(built?.delivered).toEqual([]);
      expect(built?.inputStock).toEqual([]);
      expect(built?.outputStock).toEqual([]);
      // 成本为木板 4 + 石料 3：从开局库存精确扣减一次，不重复扣取在途石料。
      expect(quantity(simulation.world, 'base:stone')).toBe(initialStone - 3);
      expect(quantity(simulation.world, 'base:plank')).toBe(initialPlank - 4);

      const afterCarrier = simulation.world.domain!.units.find((unit) => unit.id === inTransit.id);
      expect(afterCarrier?.carriedGood).not.toBe('base:stone');
      expect(afterCarrier?.carriedGood).not.toBe('base:plank');
      for (const reservationId of activeBefore) {
        const reservation = simulation.world.domain!.reservations.find(
          (item) => item.id === reservationId,
        );
        expect(reservation?.status).not.toBe('reserved');
      }
      expect(
        simulation.world.domain!.reservations.some(
          (reservation) =>
            reservation.target === `building:${building.id}` &&
            reservation.status === 'reserved' &&
            reservation.goodId !== 'base:wood',
        ),
      ).toBe(false);
      expect(
        simulation.world.domain!.units.some(
          (unit) =>
            unit.task?.kind === 'haul' &&
            unit.task.targetId === building.id &&
            (unit.carriedGood === 'base:stone' || unit.carriedGood === 'base:plank'),
        ),
      ).toBe(false);
      expect(checkReservationInvariants(simulation.world)).toEqual([]);
    }
    expect(foundInTransit).toBe(true);
    // 真实地图与内容包下入口/成本定义未被测试改动。
    expect(setup.map.mapId).toBe('versus-01');
  });

  it('refunding 状态的搬运工携带货物作为 excess 退回仓库，不因快捷建造丢失或重复抵扣', () => {
    let simulation = createRealSimulation({ mode: 'mission' });
    const initialStone = quantity(simulation.world, 'base:stone');
    simulation = simulation
      .submit(enableCheat(1))
      .submit({
        commandId: 2,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'PLACE_BUILDING',
        payload: { buildingId: 'base:sawmill', x: 3, y: 1 },
      })
      .step();
    const placed = simulation.world.domain!.buildings.find(
      (building) =>
        building.handId === LOCAL_PLAYER_HAND_ID && building.buildingId === 'base:sawmill',
    );
    expect(placed).toBeDefined();
    const buildingId = placed!.id;
    let carrierId: number | null = null;
    for (let tick = 0; tick < 80 && carrierId === null; tick += 1) {
      simulation = simulation.step();
      const building = simulation.world.domain!.buildings.find((item) => item.id === buildingId);
      if (building === undefined || building.status === 'complete') break;
      const carrier = simulation.world.domain!.units.find(
        (unit) =>
          unit.handId === LOCAL_PLAYER_HAND_ID &&
          unit.task?.kind === 'haul' &&
          unit.task.targetId === buildingId &&
          unit.carriedGood === 'base:stone' &&
          unit.carriedQuantity === 1,
      );
      if (carrier !== undefined) carrierId = carrier.id;
    }
    expect(carrierId).not.toBeNull();

    const world = simulation.world;
    const modifiedDomain = {
      ...world.domain!,
      units: world.domain!.units.map((unit) =>
        unit.id === carrierId
          ? {
              ...unit,
              path: [],
              pathIndex: 0,
              task:
                unit.task !== null && unit.task.kind === 'haul'
                  ? { ...unit.task, phase: 'refunding' as const }
                  : unit.task,
            }
          : unit,
      ),
    };
    let rebuilt = createSimulation({
      seed: world.seed,
      mapId: world.mapId,
      contentVersion: world.contentVersion,
      hands: world.hands,
      enabledSlots: world.enabledSlots,
      initialStock: world.stock,
      domain: modifiedDomain,
      nextEntityId: world.nextEntityId,
      slotRegistry: simulation.slotRegistry,
      ...(world.mode !== undefined ? { mode: world.mode } : {}),
    });
    const buildingBefore = rebuilt.world.domain!.buildings.find(
      (building) => building.id === buildingId,
    )!;
    const deliveredStone =
      buildingBefore.delivered.find((item) => item.goodId === 'base:stone')?.quantity ?? 0;
    const warehouseBefore = quantity(rebuilt.world, 'base:stone');
    expect(warehouseBefore + deliveredStone + 1).toBe(initialStone);

    rebuilt = rebuilt.submit(enableCheat(1)).submit(completeTick(2)).step();
    const built = rebuilt.world.domain!.buildings.find((building) => building.id === buildingId);
    expect(built?.status).toBe('complete');
    expect(built?.delivered).toEqual([]);
    expect(built?.inputStock).toEqual([]);
    // 仓库 + 已送达在途 = 初始库存；完工只消耗成本 3 石料，refunding 携带的 1 件原数退回不丢失。
    expect(quantity(rebuilt.world, 'base:stone')).toBe(initialStone - 3);
    const afterCarrier = rebuilt.world.domain!.units.find((unit) => unit.id === carrierId);
    expect(afterCarrier?.carriedGood).not.toBe('base:stone');
    expect(
      rebuilt.world.domain!.units.some(
        (unit) =>
          unit.task?.kind === 'haul' &&
          unit.task.targetId === buildingId &&
          (unit.carriedGood === 'base:stone' || unit.carriedGood === 'base:plank'),
      ),
    ).toBe(false);
    expect(checkReservationInvariants(rebuilt.world)).toEqual([]);
  });
});
