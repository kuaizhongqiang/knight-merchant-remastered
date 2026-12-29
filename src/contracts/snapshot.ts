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
  readonly stock: readonly StockView[];
  readonly alerts: readonly HudAlert[];
  readonly events: readonly DomainEvent[];
}
