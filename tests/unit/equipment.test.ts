import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  bindEquipment,
  consumeEquipment,
  equipmentAvailable,
  requiredEquipment,
} from '../../src/core/military/equipment.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { createTestGameData, createTestSimulation, quantityOfWorld } from '../helpers/game.ts';

const data = createTestGameData();

describe('M5-03 装备消耗与归属', () => {
  it('兵种装备需求、消耗与训练完成绑定', () => {
    const world = createTestSimulation().world;
    expect(requiredEquipment('base:soldier', data)).toEqual(['base:weapon']);
    expect(equipmentAvailable(world, LOCAL_PLAYER_HAND_ID, ['base:weapon'])).toBe(false);
    const withWeapon = {
      ...world,
      stock: [
        ...world.stock,
        {
          handId: LOCAL_PLAYER_HAND_ID,
          goodId: 'base:weapon' as const,
          quantity: 1,
          locked: false,
        },
      ],
    };
    expect(equipmentAvailable(withWeapon, LOCAL_PLAYER_HAND_ID, ['base:weapon'])).toBe(true);
    const before = quantityOfWorld(withWeapon, 'base:weapon');
    const consumed = consumeEquipment(withWeapon, LOCAL_PLAYER_HAND_ID, ['base:weapon']);
    expect(consumed.reason).toBeNull();
    expect(quantityOfWorld(consumed.world, 'base:weapon')).toBe(before - 1);
    expect(consumeEquipment(consumed.world, LOCAL_PLAYER_HAND_ID, ['base:weapon']).reason).toBe(
      'no_equipment',
    );

    const unit = bindEquipment(
      createUnit(1, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4),
      ['base:weapon'],
      data,
    );
    expect(unit.equipmentId).toBe('base:weapon');
    expect(unit.health).toBe(20);
  });
});
