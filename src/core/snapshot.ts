/** 只读快照构建：按稳定 ID 排序并冻结，外部不得修改权威状态。 */

import type { HudAlert, WorldSnapshot } from '../contracts/snapshot.ts';
import { sortedHands } from '../contracts/world.ts';
import { compareStock, type Simulation } from './simulation.ts';

function freezeDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    for (const item of value) freezeDeep(item);
  } else if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value as Record<string, unknown>)) freezeDeep(item);
  }
  return Object.freeze(value);
}

export function buildSnapshot(simulation: Simulation): WorldSnapshot {
  const { world } = simulation;
  const alerts: HudAlert[] = simulation.events
    .filter((event) => event.type === 'command_rejected')
    .map((event) => ({
      id: `reject:${event.rejection.commandId}:${event.rejection.tick}`,
      severity: 'error',
      messageKey: 'alert.command_rejected',
      handId: event.rejection.handId,
      tick: event.rejection.tick,
    }));

  return freezeDeep<WorldSnapshot>({
    tick: world.tick,
    seed: world.seed,
    mapId: world.mapId,
    contentVersion: world.contentVersion,
    hands: sortedHands(world.hands).map((hand) => ({ ...hand })),
    cheatModeEnabled: world.cheatModeEnabled,
    stateHash: simulation.stateHash,
    enabledSlots: [...world.enabledSlots],
    stock: [...world.stock].sort(compareStock).map((entry) => ({
      handId: entry.handId,
      goodId: entry.goodId,
      quantity: entry.quantity,
    })),
    alerts,
    events: [...simulation.events],
  });
}
