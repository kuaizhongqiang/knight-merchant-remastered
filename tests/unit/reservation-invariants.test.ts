import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  availableStock,
  checkReservationInvariants,
  createReservation,
  reservedQuantity,
} from '../../src/core/logistics/reservation.ts';
import { totalStock } from '../../src/core/inventory/inventory.ts';
import { createSettlementWithUnits } from '../helpers/game.ts';

describe('M4-03 预留守恒不变量', () => {
  it('多次预留/取消循环后无泄漏、无死锁，预留 + 可用 = 库存', () => {
    let world = createSettlementWithUnits();
    const initial = totalStock(world, LOCAL_PLAYER_HAND_ID);
    for (let round = 0; round < 20; round += 1) {
      const created = createReservation(world, {
        handId: LOCAL_PLAYER_HAND_ID,
        goodId: 'base:wood',
        quantity: 1,
        source: 'road:1:4',
        target: `road:${round % 5}:4`,
      });
      if (created.reason === null && created.reservation !== null) {
        world = created.world;
        expect(checkReservationInvariants(world)).toEqual([]);
        const reserved = reservedQuantity(world, LOCAL_PLAYER_HAND_ID, 'base:wood');
        const available = availableStock(world, LOCAL_PLAYER_HAND_ID, 'base:wood');
        expect(reserved + available).toBe(
          world.stock.find(
            (entry) => entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood',
          )?.quantity ?? 0,
        );
        world = {
          ...world,
          domain: {
            ...world.domain!,
            reservations: world.domain!.reservations.map((reservation) =>
              reservation.id === created.reservation!.id
                ? { ...reservation, status: 'cancelled' as const }
                : reservation,
            ),
          },
        };
      }
    }
    expect(reservedQuantity(world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(0);
    expect(availableStock(world, LOCAL_PLAYER_HAND_ID, 'base:wood')).toBe(100);
    expect(totalStock(world, LOCAL_PLAYER_HAND_ID)).toBe(initial);
    expect(checkReservationInvariants(world)).toEqual([]);
  });
});
