/** 只读快照构建：按稳定 ID 排序并冻结，外部不得修改权威状态。 */

import type { CommandRejectedEvent, WorldNoticeEvent } from '../contracts/events.ts';
import type {
  AlertSeverity,
  HudAlert,
  SnapshotBuilding,
  SnapshotBuildingVisualState,
  SnapshotMode,
  SnapshotRoad,
  SnapshotSquad,
  SnapshotUnit,
  SnapshotUnitAction,
  SnapshotVisibility,
  SnapshotWorld,
  UnitDirection,
  WorldSnapshot,
} from '../contracts/snapshot.ts';
import { LOCAL_PLAYER_HAND_ID, sortedHands } from '../contracts/world.ts';
import type { BuildingState, DomainState, ResourceNodeState, UnitState } from './domain.ts';
import { getVisibility } from './map/visibility.ts';
import { computeRoadMask } from './roads/autotile.ts';
import { resourceNodeStage } from './map/resource-node.ts';
import { compareStock, type Simulation } from './simulation.ts';

/** 受击动作保持的 tick 窗口（与渲染层共享的可观察状态）。 */
export const HIT_ACTION_TICKS = 10;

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

function visibilityWord(level: number): SnapshotVisibility {
  if (level >= 2) return 'visible';
  if (level === 1) return 'explored';
  return 'unexplored';
}

function directionFromDelta(dx: number, dy: number): UnitDirection {
  if (dx === 0 && dy === 0) return 'S';
  if (dx > 0 && dy > 0) return 'SE';
  if (dx > 0 && dy < 0) return 'NE';
  if (dx < 0 && dy > 0) return 'SW';
  if (dx < 0 && dy < 0) return 'NW';
  if (dx > 0) return 'E';
  if (dx < 0) return 'W';
  return dy > 0 ? 'S' : 'N';
}

function unitDirection(unit: UnitState): UnitDirection {
  let index = unit.pathIndex;
  while (
    index < unit.path.length &&
    unit.path[index]!.x === unit.x &&
    unit.path[index]!.y === unit.y
  ) {
    index += 1;
  }
  const next = unit.path[index];
  if (next !== undefined) {
    return directionFromDelta(next.x - unit.x, next.y - unit.y);
  }
  const previous = unit.pathIndex > 0 ? unit.path[unit.pathIndex - 1] : undefined;
  if (previous !== undefined && (previous.x !== unit.x || previous.y !== unit.y)) {
    return directionFromDelta(unit.x - previous.x, unit.y - previous.y);
  }
  const destination = unit.task?.destination;
  if (destination !== undefined && destination !== null) {
    return directionFromDelta(destination.x - unit.x, destination.y - unit.y);
  }
  return 'S';
}

function unitAction(
  unit: UnitState,
  squad: SnapshotSquad | undefined,
  tick: number,
): SnapshotUnitAction {
  if (unit.status === 'dead') return 'die';
  if (squad?.combatStatus === 'routed') return 'rout';
  if (
    unit.lastHitTick !== undefined &&
    tick - unit.lastHitTick >= 0 &&
    tick - unit.lastHitTick <= HIT_ACTION_TICKS
  ) {
    return 'hit';
  }
  if (squad?.combatStatus === 'engaged') return 'attack';
  if (unit.status === 'eating') return 'eat';
  if (unit.task?.kind === 'eat') return unit.task.phase === 'eating' ? 'eat' : 'walk';
  const moving = unit.path.length > unit.pathIndex;
  if (unit.task?.kind === 'build' || unit.task?.kind === 'road') {
    return unit.task.phase === 'constructing' ? 'build' : 'walk';
  }
  if (unit.task?.kind === 'gather') {
    if (unit.task.phase === 'sowing') return 'sow';
    if (unit.task.phase === 'harvesting') return 'gather';
    if (unit.carriedQuantity > 0) return 'haul';
    return 'walk';
  }
  if (unit.task?.kind === 'haul') return unit.carriedQuantity > 0 ? 'haul' : 'walk';
  if (unit.status === 'building') return 'build';
  if (unit.status === 'gathering') return unit.carriedQuantity > 0 ? 'haul' : 'gather';
  if (unit.status === 'hauling') return 'haul';
  if (unit.status === 'moving' || moving) return 'walk';
  return 'idle';
}

function visualStateOf(building: BuildingState): SnapshotBuildingVisualState {
  switch (building.status) {
    case 'foundation':
      return 'foundation';
    case 'waiting_materials':
      return 'waiting_materials';
    case 'constructing':
      return building.requiredTicks > 0 && building.progress * 2 < building.requiredTicks
        ? 'constructing_wood'
        : 'constructing_stone';
    case 'stalled':
      return 'stalled';
    case 'complete':
      return building.stallReason !== null ? 'stalled' : 'complete';
  }
}

function buildWorldView(domain: DomainState, tick: number): SnapshotWorld {
  const { map } = domain;
  const visibility = Array.from({ length: map.width * map.height }, (_, index) =>
    visibilityWord(
      getVisibility(map, LOCAL_PLAYER_HAND_ID, index % map.width, Math.floor(index / map.width)),
    ),
  );
  const visibilityAt = (x: number, y: number): SnapshotVisibility => {
    if (x < 0 || y < 0 || x >= map.width || y >= map.height) return 'unexplored';
    return visibility[y * map.width + x] ?? 'unexplored';
  };

  const visibleEnemyUnitIds = new Set(
    domain.units
      .filter(
        (unit) =>
          unit.handId !== LOCAL_PLAYER_HAND_ID &&
          unit.status !== 'dead' &&
          visibilityAt(unit.x, unit.y) === 'visible',
      )
      .map((unit) => unit.id),
  );
  const sortedSquads = [...domain.squads]
    .filter(
      (squad) =>
        squad.handId === LOCAL_PLAYER_HAND_ID ||
        squad.unitIds.some((unitId) => visibleEnemyUnitIds.has(unitId)),
    )
    .sort((left, right) => left.id - right.id);
  const includedSquadIds = new Set(sortedSquads.map((squad) => squad.id));
  const squads: SnapshotSquad[] = sortedSquads.map((squad) => {
    const isLocal = squad.handId === LOCAL_PLAYER_HAND_ID;
    // 敌方小队按可见成员收敛重心与人数，不泄露未可见成员的位置/数量（Issue #162 审计）。
    const memberIds = isLocal
      ? squad.unitIds
      : squad.unitIds.filter((unitId) => visibleEnemyUnitIds.has(unitId));
    const aliveMembers = domain.units.filter(
      (unit) => memberIds.includes(unit.id) && unit.status !== 'dead',
    );
    const anchorX = isLocal
      ? squad.x
      : aliveMembers.length > 0
        ? Math.floor(aliveMembers.reduce((sum, unit) => sum + unit.x, 0) / aliveMembers.length)
        : squad.x;
    const anchorY = isLocal
      ? squad.y
      : aliveMembers.length > 0
        ? Math.floor(aliveMembers.reduce((sum, unit) => sum + unit.y, 0) / aliveMembers.length)
        : squad.y;
    return {
      id: squad.id,
      handId: squad.handId,
      x: anchorX,
      y: anchorY,
      formation: squad.formation,
      morale: squad.morale,
      targetSquadId:
        squad.targetSquadId !== null && includedSquadIds.has(squad.targetSquadId)
          ? squad.targetSquadId
          : null,
      combatStatus: squad.combatStatus ?? 'idle',
      unitCount: aliveMembers.length,
    };
  });
  const squadByUnit = new Map<number, SnapshotSquad>();
  for (const squad of squads) {
    const source = sortedSquads.find((candidate) => candidate.id === squad.id);
    const visibleMembers =
      squad.handId === LOCAL_PLAYER_HAND_ID
        ? (source?.unitIds ?? [])
        : (source?.unitIds ?? []).filter((unitId) => visibleEnemyUnitIds.has(unitId));
    for (const unitId of visibleMembers) {
      if (!squadByUnit.has(unitId)) squadByUnit.set(unitId, squad);
    }
  }

  const roads: SnapshotRoad[] = [...domain.roads.cells]
    .filter(
      (cell) =>
        cell.handId === LOCAL_PLAYER_HAND_ID || visibilityAt(cell.x, cell.y) !== 'unexplored',
    )
    .sort((left, right) => (left.y !== right.y ? left.y - right.y : left.x - right.x))
    .map((cell) => ({
      x: cell.x,
      y: cell.y,
      handId: cell.handId,
      status: cell.status,
      mask: computeRoadMask(cell.x, cell.y, domain.roads.cells),
      progress: cell.progress,
      requiredTicks: cell.requiredTicks,
    }));

  const buildings: SnapshotBuilding[] = [...domain.buildings]
    .filter(
      (building) =>
        building.handId === LOCAL_PLAYER_HAND_ID ||
        visibilityAt(building.entrance.x, building.entrance.y) !== 'unexplored' ||
        visibilityAt(building.x, building.y) !== 'unexplored',
    )
    .sort((left, right) => left.id - right.id)
    .map((building) => ({
      id: building.id,
      buildingId: building.buildingId,
      handId: building.handId,
      x: building.x,
      y: building.y,
      width: building.width,
      height: building.height,
      entrance: { x: building.entrance.x, y: building.entrance.y },
      status: building.status,
      visualState: visualStateOf(building),
      stallReason: building.stallReason,
      progress: building.progress,
      requiredTicks: building.requiredTicks,
    }));

  const units: SnapshotUnit[] = [...domain.units]
    .filter(
      (unit) =>
        unit.handId === LOCAL_PLAYER_HAND_ID ||
        (unit.status !== 'dead' && visibilityAt(unit.x, unit.y) === 'visible'),
    )
    .sort((left, right) => left.id - right.id)
    .map((unit) => {
      const squad = squadByUnit.get(unit.id);
      return {
        id: unit.id,
        unitId: unit.unitId,
        handId: unit.handId,
        x: unit.x,
        y: unit.y,
        status: unit.status,
        action: unitAction(unit, squad, tick),
        direction: unitDirection(unit),
        carriedGood: unit.carriedGood,
        carriedQuantity: unit.carriedQuantity,
        equipmentId: unit.equipmentId,
        taskKind: unit.task?.kind ?? null,
        taskPhase: unit.task?.phase ?? null,
        taskGoodId: unit.task?.goodId ?? null,
        squadId: squad?.id ?? null,
      };
    });

  const resourceNodes = [...map.resourceNodes]
    .filter((node) => visibilityAt(node.x, node.y) !== 'unexplored')
    .sort((left, right) => (left.y !== right.y ? left.y - right.y : left.x - right.x))
    .map((node: ResourceNodeState) => ({
      id: node.id,
      x: node.x,
      y: node.y,
      goodId: node.goodId,
      remaining: node.remaining,
      max: node.max,
      stage: resourceNodeStage(node),
    }));

  return {
    width: map.width,
    height: map.height,
    tiles: [...map.tiles],
    visibility,
    roads,
    buildings,
    units,
    resourceNodes,
    squads,
  };
}

export function buildSnapshot(simulation: Simulation): WorldSnapshot {
  const { world } = simulation;
  const alerts: HudAlert[] = simulation.events
    .filter((event): event is CommandRejectedEvent => event.type === 'command_rejected')
    .map((event) => ({
      id: `reject:${event.rejection.commandId}:${event.rejection.tick}`,
      severity: 'error' as AlertSeverity,
      messageKey: 'alert.command_rejected',
      handId: event.rejection.handId,
      tick: event.rejection.tick,
    }));
  const noticeOccurrences = new Map<string, number>();
  const notices: HudAlert[] = simulation.events
    .filter((event): event is WorldNoticeEvent => event.type === 'world_notice')
    .map((event) => {
      const key = `${event.code}:${event.tick}:${event.handId}:${event.messageKey}`;
      const occurrence = noticeOccurrences.get(key) ?? 0;
      noticeOccurrences.set(key, occurrence + 1);
      return {
        id: `notice:${key}:${occurrence}`,
        severity: (event.code.startsWith('no_') || event.code === 'warehouse_full'
          ? 'warning'
          : 'info') as AlertSeverity,
        messageKey: event.messageKey,
        handId: event.handId,
        tick: event.tick,
      };
    });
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
    world: world.domain === undefined ? null : buildWorldView(world.domain, world.tick),
  });
}
