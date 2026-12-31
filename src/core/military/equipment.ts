/** 装备消耗与归属（Q-21=A）：训练开始时从仓库消耗装备，训练完成时绑定到具体单位。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { UnitState } from '../domain.ts';
import { removeGoods } from '../inventory/inventory.ts';
import { availableStock } from '../logistics/reservation.ts';
import type { WorldState } from '../systems/slots.ts';

export function requiredEquipment(unitId: ContentId, data: GameData): readonly ContentId[] {
  return data.units.get(unitId)?.equipment ?? [];
}

export function equipmentAvailable(
  world: WorldState,
  handId: HandId,
  equipmentIds: readonly ContentId[],
): boolean {
  const needed = new Map<ContentId, number>();
  for (const equipmentId of equipmentIds) {
    needed.set(equipmentId, (needed.get(equipmentId) ?? 0) + 1);
  }
  return [...needed.entries()].every(
    ([goodId, quantity]) => availableStock(world, handId, goodId) >= quantity,
  );
}

export function consumeEquipment(
  world: WorldState,
  handId: HandId,
  equipmentIds: readonly ContentId[],
): { readonly world: WorldState; readonly reason: string | null } {
  let next = world;
  for (const equipmentId of equipmentIds) {
    if (availableStock(next, handId, equipmentId) < 1) {
      return { world, reason: 'no_equipment' };
    }
    const removed = removeGoods(next, handId, equipmentId, 1);
    if (removed.reason !== null) return { world, reason: 'no_equipment' };
    next = removed.world;
  }
  return { world: next, reason: null };
}

/** 训练完成时绑定装备到具体单位，并写入兵种生命值。 */
export function bindEquipment(
  unit: UnitState,
  equipmentIds: readonly ContentId[],
  data: GameData,
): UnitState {
  const primary = equipmentIds[0] ?? null;
  const health = data.units.get(unit.unitId)?.health;
  return {
    ...unit,
    equipmentId: primary,
    ...(health !== undefined ? { health } : {}),
  };
}
