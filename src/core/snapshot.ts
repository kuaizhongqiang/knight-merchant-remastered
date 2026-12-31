/** 只读快照构建：按稳定 ID 排序并冻结，外部不得修改权威状态。 */

import type { CommandRejectedEvent, WorldNoticeEvent } from '../contracts/events.ts';
import type {
  AlertSeverity,
  HudAlert,
  SnapshotMode,
  WorldSnapshot,
} from '../contracts/snapshot.ts';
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
    .map((event, index) => ({ event, index }))
    .filter(
      (entry): entry is { event: CommandRejectedEvent; index: number } =>
        entry.event.type === 'command_rejected',
    )
    .slice(-ALERT_MAX_COUNT)
    .map(({ event, index }) => ({
      id: `reject:${event.rejection.commandId}:${event.rejection.tick}:${index}`,
      severity: 'error' as AlertSeverity,
      messageKey: 'alert.command_rejected',
      handId: event.rejection.handId,
      tick: event.rejection.tick,
    }));
  const notices: HudAlert[] = simulation.events
    .map((event, index) => ({ event, index }))
    .filter(
      (entry): entry is { event: WorldNoticeEvent; index: number } =>
        entry.event.type === 'world_notice',
    )
    .slice(-ALERT_MAX_COUNT)
    .map(({ event, index }) => ({
      id: `notice:${event.code}:${event.tick}:${event.handId}:${index}`,
      severity: (event.code.startsWith('no_') || event.code === 'warehouse_full'
        ? 'warning'
        : 'info') as AlertSeverity,
      messageKey: event.messageKey,
      handId: event.handId,
      tick: event.tick,
    }));
  // 错误类拒绝事件优先保留，避免被高频普通提示挤出告警区。
  const keptAlerts = alerts.slice(-ALERT_MAX_COUNT);
  const remaining = ALERT_MAX_COUNT - keptAlerts.length;
  const keptNotices = remaining > 0 ? notices.slice(-remaining) : [];
  const combined = [...keptAlerts, ...keptNotices];
  const mode: SnapshotMode | null =
    world.mode === undefined
      ? null
      : {
          kind: world.mode.kind,
          modeId: world.mode.modeId,
          victory: { ...world.mode.victory },
          mission:
            world.mode.mission === undefined
              ? null
              : {
                  missionId: world.mode.mission.missionId,
                  currentStepIndex: world.mode.mission.currentStepIndex,
                  objectives: world.mode.mission.objectives.map((objective) => ({
                    ...objective,
                  })),
                },
        };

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
      ...(entry.locked
        ? {
            locked: true,
            ...(entry.lockedQuantity !== undefined ? { lockedQuantity: entry.lockedQuantity } : {}),
          }
        : {}),
    })),
    alerts: combined,
    events: [...simulation.events],
    mode,
  });
}
