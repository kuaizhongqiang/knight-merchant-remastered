import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { placeBuilding } from '../../src/core/buildings/building-system.ts';
import {
  availableStock,
  createReservation,
  fulfillReservation,
  releaseReservation,
  releaseReservationsForTarget,
  reservedQuantity,
} from '../../src/core/logistics/reservation.ts';
import { distributePendingDemands } from '../../src/core/logistics/distribution.ts';
import { createSettlementWithUnits, createTestGameData } from '../helpers/game.ts';

const data = createTestGameData();

describe('M4-03 货物预留与运输分配', () => {
  it('同一货物不可重复预留，取消与送达释放占用', () => {
    const world = createSettlementWithUnits();
    const first = createReservation(world, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:gold',
      quantity: 5,
      source: 'road:1:4',
      target: 'road:5:4',
    });
    expect(first.reason).toBeNull();
    expect(reservedQuantity(first.world, LOCAL_PLAYER_HAND_ID, 'base:gold')).toBe(5);
    expect(availableStock(first.world, LOCAL_PLAYER_HAND_ID, 'base:gold')).toBe(15);

    const duplicate = createReservation(first.world, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:gold',
      quantity: 1,
      source: 'road:1:4',
      target: 'road:5:4',
    });
    expect(duplicate.reason).toBe('already_reserved');

    const tooMany = createReservation(first.world, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:gold',
      quantity: 16,
      source: 'road:1:4',
      target: 'road:2:4',
    });
    expect(tooMany.reason).toBe('no_stock');

    const cancelled = releaseReservation(first.world, first.reservation!.id);
    expect(reservedQuantity(cancelled, LOCAL_PLAYER_HAND_ID, 'base:gold')).toBe(0);
    expect(availableStock(cancelled, LOCAL_PLAYER_HAND_ID, 'base:gold')).toBe(20);

    const second = createReservation(cancelled, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:gold',
      quantity: 2,
      source: 'road:1:4',
      target: 'road:2:4',
    });
    const fulfilled = fulfillReservation(second.world, second.reservation!.id);
    expect(reservedQuantity(fulfilled, LOCAL_PLAYER_HAND_ID, 'base:gold')).toBe(0);
  });

  it('断路取消释放预留，按优先级为工地分配运输', () => {
    let world = createSettlementWithUnits();
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    const distributed = distributePendingDemands(world, data);
    expect(distributed.dispatched).toBeGreaterThan(0);
    world = distributed.world;
    const reserved = world.domain!.reservations.filter((r) => r.status === 'reserved');
    expect(reserved.length).toBe(1);
    const target = reserved[0]!.target;
    const released = releaseReservationsForTarget(world, target);
    expect(reservedQuantity(released, LOCAL_PLAYER_HAND_ID, reserved[0]!.goodId)).toBe(0);
  });
});
