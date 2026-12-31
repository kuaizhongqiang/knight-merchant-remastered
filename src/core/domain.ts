/** 权威领域状态（地图、道路、建筑、单位、预留、队列、小队）；全部为纯数据，纳入状态哈希与存档。 */

import type { ContentId } from '../contracts/ids.ts';
import type { Reservation } from '../contracts/reservations.ts';
import type { HandId } from '../contracts/world.ts';

/** 0=未探索，1=已探索，2=当前可见（Q-06=B）。 */
export type VisibilityLevel = 0 | 1 | 2;

export interface HandVisibility {
  readonly handId: HandId;
  readonly cells: readonly VisibilityLevel[];
}

export interface ResourceNodeState {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly resourceId: ContentId;
  readonly goodId: ContentId;
  readonly remaining: number;
  readonly max: number;
  readonly regrowPerTick: number;
}

export interface MapState {
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly ContentId[];
  readonly resourceNodes: readonly ResourceNodeState[];
  readonly visibility: readonly HandVisibility[];
}

export type RoadStatus = 'planned' | 'under_construction' | 'complete';

export interface RoadCell {
  readonly x: number;
  readonly y: number;
  readonly handId: HandId;
  readonly status: RoadStatus;
  /** 建筑工已推进的 tick 数，完工后等于 requiredTicks。 */
  readonly progress: number;
  readonly requiredTicks: number;
  /** 规划时已从仓库扣减、尚未消耗的施工材料；取消时原样返还。 */
  readonly materials: readonly StockItem[];
}

export interface RoadState {
  readonly cells: readonly RoadCell[];
  /** 每格所属连通分量 ID（-1 表示非完工道路）；由 connectivity.ts 唯一权威维护。 */
  readonly components: readonly number[];
  readonly componentCount: number;
  /** 通行结构变更代数，供寻路缓存失效判定。 */
  readonly version: number;
}

/** 可读停工原因；S3 不启用食物相关原因，M5-02 扩展。 */
export type StallReason =
  | 'no_materials'
  | 'no_road'
  | 'no_worker'
  | 'warehouse_full'
  | 'no_input'
  | 'no_food'
  | 'workers_eating'
  | 'no_equipment'
  | 'no_recruit';

export interface StockItem {
  readonly goodId: ContentId;
  readonly quantity: number;
}

export interface GridPoint {
  readonly x: number;
  readonly y: number;
}

export type BuildingStatus =
  'foundation' | 'waiting_materials' | 'constructing' | 'complete' | 'stalled';

export interface BuildingState {
  readonly id: number;
  readonly buildingId: ContentId;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly entrance: GridPoint;
  readonly status: BuildingStatus;
  readonly requiredTicks: number;
  readonly progress: number;
  readonly delivered: readonly StockItem[];
  readonly stallReason: StallReason | null;
  readonly productionProgress: number;
  readonly inputStock: readonly StockItem[];
  readonly outputStock: readonly StockItem[];
  readonly foodStock: number;
  readonly foodCapacity: number;
  /** 兵营当前训练的军事兵种（Issue #163）；缺省为基础兵 base:soldier。 */
  readonly trainingUnitId?: ContentId;
}

export type UnitStatus =
  'idle' | 'moving' | 'hauling' | 'building' | 'gathering' | 'eating' | 'dead';

export type UnitTaskKind = 'haul' | 'build' | 'road' | 'gather' | 'eat' | 'squad';

export interface UnitTask {
  readonly kind: UnitTaskKind;
  readonly targetId: number;
  readonly phase: string;
  readonly goodId: ContentId | null;
  readonly quantity: number;
  readonly origin: GridPoint | null;
  readonly destination: GridPoint | null;
  readonly reservationId: string | null;
}

export interface UnitState {
  readonly id: number;
  readonly unitId: ContentId;
  readonly handId: HandId;
  readonly x: number;
  readonly y: number;
  /** 剩余饱食 tick；20 分钟 × 20 Hz = 24000 tick（Q-24=A）。 */
  readonly satiety: number;
  readonly status: UnitStatus;
  readonly task: UnitTask | null;
  readonly carriedGood: ContentId | null;
  readonly carriedQuantity: number;
  readonly path: readonly GridPoint[];
  readonly pathIndex: number;
  readonly waitTicks: number;
  readonly equipmentId: ContentId | null;
  /** 可选战斗生命值；缺省由兵种内容决定。 */
  readonly health?: number;
  /** 进食失败后的冷却 tick，避免无食物时无限占位（Q-25=A）。 */
  readonly eatCooldown?: number;
  /** 迎面侧身延迟未结束前不再叠加惩罚，直到单位实际移动或路径结束。 */
  readonly sidestepPending?: boolean;
  /** 最近一次已提示的阻塞原因；同一原因持续期间不重复推送 world_notice，恢复后清除。 */
  readonly lastNoticeCode?: string | null;
  /** 最近一次受击的 tick（Issue #163，供渲染层展示 hit 动作/受击状态）。 */
  readonly lastHitTick?: number;
}

/** 小队战斗可观察状态（Issue #163）：待命、交战中、溃退。 */
export type SquadCombatStatus = 'idle' | 'engaged' | 'routed';

export interface TrainingQueueEntry {
  readonly id: number;
  readonly handId: HandId;
  readonly buildingId: number;
  readonly unitId: ContentId;
  readonly equipmentIds: readonly ContentId[];
  readonly remainingTicks: number;
}

export interface RecruitQueueEntry {
  readonly id: number;
  readonly handId: HandId;
  readonly unitId: ContentId;
  readonly schoolId: number;
  readonly remainingTicks: number;
}

export interface SquadState {
  readonly id: number;
  readonly handId: HandId;
  readonly unitIds: readonly number[];
  readonly x: number;
  readonly y: number;
  readonly formation: 'line' | 'wedge';
  readonly morale: number;
  readonly targetSquadId: number | null;
  /** 交战状态：idle 待命 / engaged 已下达攻击目标 / routed 士气崩溃溃退。 */
  readonly combatStatus?: SquadCombatStatus;
}

export interface DomainState {
  readonly map: MapState;
  readonly roads: RoadState;
  readonly buildings: readonly BuildingState[];
  readonly units: readonly UnitState[];
  readonly reservations: readonly Reservation[];
  readonly recruitQueue: readonly RecruitQueueEntry[];
  readonly trainingQueue: readonly TrainingQueueEntry[];
  readonly squads: readonly SquadState[];
}

export function createEmptyMapState(width = 0, height = 0): MapState {
  return {
    width,
    height,
    tiles: [],
    resourceNodes: [],
    visibility: [],
  };
}

export function createEmptyDomainState(): DomainState {
  return {
    map: createEmptyMapState(),
    roads: { cells: [], components: [], componentCount: 0, version: 0 },
    buildings: [],
    units: [],
    reservations: [],
    recruitQueue: [],
    trainingQueue: [],
    squads: [],
  };
}

export function cloneDomainState(domain: DomainState): DomainState {
  return {
    map: {
      ...domain.map,
      tiles: [...domain.map.tiles],
      resourceNodes: domain.map.resourceNodes.map((node) => ({ ...node })),
      visibility: domain.map.visibility.map((entry) => ({
        handId: entry.handId,
        cells: [...entry.cells],
      })),
    },
    roads: {
      cells: domain.roads.cells.map((cell) => ({
        ...cell,
        materials: cell.materials.map((item) => ({ ...item })),
      })),
      components: [...domain.roads.components],
      componentCount: domain.roads.componentCount,
      version: domain.roads.version,
    },
    buildings: domain.buildings.map((building) => ({
      ...building,
      entrance: { ...building.entrance },
      delivered: building.delivered.map((item) => ({ ...item })),
      inputStock: building.inputStock.map((item) => ({ ...item })),
      outputStock: building.outputStock.map((item) => ({ ...item })),
    })),
    units: domain.units.map((unit) => ({
      ...unit,
      task: unit.task === null ? null : { ...unit.task },
      path: unit.path.map((point) => ({ ...point })),
    })),
    reservations: domain.reservations.map((reservation) => ({ ...reservation })),
    recruitQueue: domain.recruitQueue.map((entry) => ({ ...entry })),
    trainingQueue: domain.trainingQueue.map((entry) => ({
      ...entry,
      equipmentIds: [...entry.equipmentIds],
    })),
    squads: domain.squads.map((squad) => ({ ...squad, unitIds: [...squad.unitIds] })),
  };
}
