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

/** 权威可见性在快照中的表现口径（Q-06=B，Issue #162）。 */
export type SnapshotVisibility = 'visible' | 'explored' | 'unexplored';

/** 建筑 6 个首版基础贴图态（Issue #164/#162）；damaged/haFire 不在首版。 */
export type SnapshotBuildingVisualState =
  | 'foundation'
  | 'waiting_materials'
  | 'constructing_wood'
  | 'constructing_stone'
  | 'complete'
  | 'stalled';

export type SnapshotRoadStatus = 'planned' | 'under_construction' | 'complete';
export type SnapshotResourceStage = 'full' | 'growing' | 'depleted';
export type UnitDirection = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

/** 单位可观察动作（表现层再按职业动作集映射到资产计划动作键）。 */
export type SnapshotUnitAction =
  'idle' | 'walk' | 'haul' | 'build' | 'gather' | 'sow' | 'eat' | 'attack' | 'hit' | 'rout' | 'die';

export interface SnapshotRoad {
  readonly x: number;
  readonly y: number;
  readonly handId: HandId;
  readonly status: SnapshotRoadStatus;
  /** 4 向自动拼接掩码：N=1/E=2/S=4/W=8（0..15）。 */
  readonly mask: number;
  readonly progress: number;
  readonly requiredTicks: number;
}

export interface SnapshotBuilding {
  readonly id: number;
  readonly buildingId: ContentId;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly entrance: { readonly x: number; readonly y: number };
  readonly status: 'foundation' | 'waiting_materials' | 'constructing' | 'complete' | 'stalled';
  readonly visualState: SnapshotBuildingVisualState;
  readonly stallReason: string | null;
  readonly progress: number;
  readonly requiredTicks: number;
}

export interface SnapshotUnit {
  readonly id: number;
  readonly unitId: ContentId;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
  readonly status: string;
  readonly action: SnapshotUnitAction;
  readonly direction: UnitDirection;
  readonly carriedGood: ContentId | null;
  readonly carriedQuantity: number;
  readonly equipmentId: ContentId | null;
  readonly taskKind: string | null;
  readonly taskPhase: string | null;
  readonly taskGoodId: ContentId | null;
  readonly squadId: number | null;
}

export interface SnapshotResourceNode {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly goodId: ContentId;
  readonly remaining: number;
  readonly max: number;
  readonly stage: SnapshotResourceStage;
}

export interface SnapshotSquad {
  readonly id: number;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
  readonly formation: 'line' | 'wedge';
  readonly morale: number;
  readonly targetSquadId: number | null;
  readonly combatStatus: 'idle' | 'engaged' | 'routed';
  readonly unitCount: number;
}

/** 本地玩家可见的只读世界视图（Issue #162）：渲染层只消费此视图与 fog，不接触可变权威状态。 */
export interface SnapshotWorld {
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly ContentId[];
  readonly visibility: readonly SnapshotVisibility[];
  readonly roads: readonly SnapshotRoad[];
  readonly buildings: readonly SnapshotBuilding[];
  readonly units: readonly SnapshotUnit[];
  readonly resourceNodes: readonly SnapshotResourceNode[];
  readonly squads: readonly SnapshotSquad[];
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
  /** 权威世界只读视图；无 domain 的最小模拟为 null（Issue #162）。 */
  readonly world: SnapshotWorld | null;
}
