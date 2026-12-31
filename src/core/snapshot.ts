/** 只读快照构建：按稳定 ID 排序并冻结，外部不得修改权威状态。 */

import type { CommandRejectedEvent, WorldNoticeEvent } from '../contracts/events.ts';
import type { AlertSeverity, HudAlert, WorldSnapshot } from '../contracts/snapshot.ts';
import { sortedHands } from '../contracts/world.ts';
import { compareStock, type Simulation } from './simulation.ts';

/** 告警按自身条数上限保留，寿命与倍速和暂停无关。 */
export const ALERT_MAX_COUNT = 8;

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
    .filter((event): event is CommandRejectedEvent => event.type === 'command_rejected')
    .slice(-ALERT_MAX_COUNT)
    .map((event) => ({
      id: `reject:${event.rejection.commandId}:${event.rejection.tick}`,
      severity: 'error' as AlertSeverity,
      messageKey: 'alert.command_rejected',
      handId: event.rejection.handId,
      tick: event.rejection.tick,
    }));
  const notices: HudAlert[] = simulation.events
    .filter((event): event is WorldNoticeEvent => event.type === 'world_notice')
    .slice(-ALERT_MAX_COUNT)
    .map((event) => ({
      id: `notice:${event.code}:${event.tick}:${event.handId}`,
      severity: (event.code.startsWith('no_') || event.code === 'warehouse_full'
        ? 'warning'
        : 'info') as AlertSeverity,
      messageKey: event.messageKey,
      handId: event.handId,
      tick: event.tick,
    }));
  const combined = [...alerts, ...notices].slice(-ALERT_MAX_COUNT);

  return freezeDeep<WorldSnapshot>({
    tick: world.tick,
    seed: world.seed,
    mapId: world.mapId,
    contentVersion: world.contentVersion,
    hands: sortedHands(world.hands).map((hand) => ({ ...hand })),
    cheatModeEnabled: world.cheatModeEnabled,
    stateHash: simulation.stateHash,
    enabledSlots: [...world.enabledSlots],
    pendingCommands: simulation.commandQueue.pending.length,
    stock: [...world.stock].sort(compareStock).map((entry) => ({
      handId: entry.handId,
      goodId: entry.goodId,
      quantity: entry.quantity,
    })),
    alerts: combined,
    events: [...simulation.events],
  });
}
