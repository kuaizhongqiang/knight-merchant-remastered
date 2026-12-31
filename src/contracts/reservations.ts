/** 施工与物流共用的货物/材料预留共享类型（ADR-0008）。 */

import type { ContentId } from './ids.ts';
import type { HandId } from './world.ts';

export type ReservationId = `res:${number}`;
export type ReservationStatus = 'pending' | 'reserved' | 'fulfilled' | 'cancelled' | 'consumed';

export interface Reservation {
  readonly id: ReservationId;
  readonly goodId: ContentId;
  readonly quantity: number;
  readonly handId: HandId;
  readonly source: string;
  readonly target: string;
  readonly status: ReservationStatus;
  readonly createdTick: number;
}
