import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { checkReservationInvariants } from '../../src/core/logistics/reservation.ts';
import { SYSTEM_SLOTS } from '../../src/core/systems/slots.ts';
import { createSimulation, hashWorld } from '../../src/core/index.ts';
import {
  createMilitaryEconomyRegistry,
  createMilitaryEconomySetup,
  SCENARIO_TICKS,
} from '../fixtures/maps/military-economy.ts';
import { TEST_GOODS } from '../helpers/game.ts';

/** 黄金场景：采集→金币链→建房→生产→招募→就餐/送粮→训练→交战全链路，全系统子集槽位。 */
describe('黄金场景：经济—人口—军事联动', () => {
  const scenario = () => {
    const setup = createMilitaryEconomySetup();
    let simulation = createSimulation({
      seed: 20261229,
      mapId: 'military-economy',
      contentVersion: 'base-0.1.0',
      knownGoods: TEST_GOODS,
      enabledSlots: [...SYSTEM_SLOTS],
      initialStock: setup.stock,
      domain: setup.domain,
      slotRegistry: createMilitaryEconomyRegistry(setup.data),
    });
    simulation = simulation.submit({
      commandId: simulation.commandQueue.nextCommandId,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'PLACE_BUILDING',
      payload: { buildingId: 'base:farm', x: setup.farmX, y: setup.farmY },
    });
    simulation = simulation.submit({
      commandId: simulation.commandQueue.nextCommandId,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'RECRUIT',
      payload: { schoolEntityId: setup.schoolId, unitId: 'base:recruit' },
    });
    return simulation;
  };

  it('固定命令序列下全链路闭环可复现且关键不变量成立', () => {
    let first = scenario();
    let second = scenario();
    for (let tick = 0; tick < SCENARIO_TICKS; tick += 1) {
      first = first.step();
      second = second.step();
      if (tick % 10 === 9) {
        for (const entry of first.world.stock) {
          expect(entry.quantity).toBeGreaterThanOrEqual(0);
        }
        expect(checkReservationInvariants(first.world)).toEqual([]);
      }
    }
    expect(hashWorld(first.world)).toBe(hashWorld(second.world));

    const domain = first.world.domain!;
    const farm = domain.buildings.find((b) => b.buildingId === 'base:farm');
    expect(farm?.status).toBe('complete');

    const playerSoldiers = domain.units.filter(
      (unit) => unit.handId === LOCAL_PLAYER_HAND_ID && unit.unitId === 'base:soldier',
    );
    expect(playerSoldiers.length).toBeGreaterThanOrEqual(2);
    expect(
      playerSoldiers.some((unit) => unit.id >= 300 && unit.equipmentId === 'base:weapon'),
    ).toBe(true);

    const aiAlive = domain.units.filter(
      (unit) => unit.handId === AI_HAND_ID && unit.status !== 'dead',
    );
    expect(aiAlive.length).toBeLessThan(2);

    const goldOreNode = domain.map.resourceNodes.find((node) => node.goodId === 'base:gold_ore');
    expect(goldOreNode!.remaining).toBeLessThan(20);
    expect(
      first.world.stock.find(
        (entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:gold',
      )?.quantity ?? 0,
    ).toBeGreaterThanOrEqual(5);

    const starved = first.audit.filter(
      (event) => event.type === 'world_notice' && event.code === 'unit_starved',
    );
    expect(starved).toEqual([]);
  });
});
