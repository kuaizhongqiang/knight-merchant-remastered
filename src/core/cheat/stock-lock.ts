/** 库存锁定语义（Q-17b=A）：锁定=下限；正常消耗不得低于锁定值，入仓可增加，仅修改器命令可直接改。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { WorldState } from '../systems/slots.ts';

export interface StockLockResult {
  readonly world: WorldState;
  readonly changed: boolean;
}

export function lockedFloor(world: WorldState, handId: HandId, goodId: ContentId): number {
  const entry = world.stock.find((item) => item.handId === handId && item.goodId === goodId);
  if (entry === undefined || !entry.locked) return 0;
  return Math.max(0, entry.lockedQuantity ?? 0);
}

/** 锁定会把当前数量设为下限；解锁清除下限。 */
export function setStockLocked(
  world: WorldState,
  handId: HandId,
  goodId: ContentId,
  locked: boolean,
): StockLockResult {
  const index = world.stock.findIndex((item) => item.handId === handId && item.goodId === goodId);
  const stock = world.stock.map((entry) => ({ ...entry }));
  if (index < 0) {
    if (!locked) return { world, changed: false };
    stock.push({ handId, goodId, quantity: 0, locked: true, lockedQuantity: 0 });
  } else {
    const previous = stock[index]!;
    const wasLocked = previous.locked;
    if (locked) {
      stock[index] = {
        ...previous,
        locked: true,
        lockedQuantity: previous.lockedQuantity ?? previous.quantity,
      };
    } else {
      const unlocked: Record<string, unknown> = { ...previous };
      delete unlocked.lockedQuantity;
      stock[index] = { ...(unlocked as typeof previous), locked: false };
    }
    if (wasLocked === locked) {
      // 解锁仍可能清掉陈旧下限；未变化时保持原对象避免哈希抖动。
      if (locked) return { world, changed: false };
    }
  }
  stock.sort((left, right) => {
    if (left.handId !== right.handId) return left.handId < right.handId ? -1 : 1;
    if (left.goodId !== right.goodId) return left.goodId < right.goodId ? -1 : 1;
    return 0;
  });
  return { world: { ...world, stock }, changed: true };
}
