/** 外部只读快照契约：表现层只消费此视图，不接触可变权威状态。 */

import type { DomainEvent } from './events.ts';
import type { ContentId } from './ids.ts';
import type { Hand, HandId } from './world.ts';

export type AlertSeverity = 'info' | 'warning' | 'error';

export interface HudAlert {
  readonly id: string;
  readonly severity: AlertSeverity;
  readonly messageKey: string;
  readonly handId: HandId;
  readonly tick: number;
}

export interface StockView {
  readonly handId: HandId;
  readonly goodId: ContentId;
  readonly quantity: number;
  /** 锁定状态（Q-17b=A）：仅在已锁定时暴露，减少未锁定条目的载荷变化。 */
  readonly locked?: boolean;
  readonly lockedQuantity?: number;
}

export interface SnapshotObjectiveProgress {
  readonly id: string;
  readonly progress: number;
  readonly completed: boolean;
}

export interface SnapshotVictory {
  readonly finished: boolean;
  readonly outcome: 'playing' | 'victory' | 'defeat' | 'draw';
  readonly winnerHandId: HandId | null;
  readonly reason: string | null;
  readonly tick: number | null;
}

export interface SnapshotMode {
  readonly kind: 'versus' | 'mission';
  readonly modeId: string;
  readonly victory: SnapshotVictory;
  readonly mission: {
    readonly missionId: string;
    readonly currentStepIndex: number;
    readonly objectives: readonly SnapshotObjectiveProgress[];
  } | null;
}

export interface WorldSnapshot {
  readonly tick: number;
  readonly seed: number;
  readonly mapId: string;
  readonly contentVersion: string;
  readonly hands: readonly Hand[];
  readonly cheatModeEnabled: boolean;
  readonly stateHash: string;
  readonly enabledSlots: readonly string[];
  /** 已入队但尚未在 tick 边界执行的命令数（暂停时给出反馈）。 */
  readonly pendingCommands: number;
  readonly stock: readonly StockView[];
  readonly alerts: readonly HudAlert[];
  readonly events: readonly DomainEvent[];
  readonly mode: SnapshotMode | null;
}
