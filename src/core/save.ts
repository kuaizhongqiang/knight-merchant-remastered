/** 存档序列化、校验与重建（ADR-0004、ADR-0006、ADR-0008）。 */

import { isCheatCommandType, type Command } from '../contracts/commands.ts';
import type { DomainEvent } from '../contracts/events.ts';
import type { MissionDefinition } from '../contracts/mission.ts';
import { isValidContentId, type ContentId } from '../contracts/ids.ts';
import type { AiCommanderSavedState } from './ai/commander.ts';
import {
  createDefaultHands,
  findHand,
  isHandId,
  LOCAL_PLAYER_HAND_ID,
  type Hand,
  type HandRole,
} from '../contracts/world.ts';
import { MAX_STOCK_QUANTITY, type CommandQueue } from './command-queue.ts';
import { cloneDomainState, type DomainState } from './domain.ts';
import {
  cloneModeState,
  GAME_MODE_KINDS,
  VICTORY_OUTCOMES,
  type GameModeState,
  type GameModeKind,
  type VictoryOutcome,
} from './mode/game-mode.ts';
import { assertNonNegativeInt } from './fixed.ts';
import type { PrngState } from './prng.ts';
import {
  createSimulation,
  MAX_EVENTS,
  SAVE_SCHEMA_VERSION,
  WORLD_SCHEMA_VERSION,
  type Simulation,
} from './simulation.ts';
import {
  SYSTEM_SLOTS,
  type StockEntry,
  type SystemSlot,
  type WorldState,
} from './systems/slots.ts';
import type { SlotRegistry } from './systems/slots.ts';
import { hashWorld } from './state-hash.ts';

export { SAVE_SCHEMA_VERSION };

export interface SaveSettings {
  readonly speed: 0 | 1 | 2 | 4;
}

export interface SaveGame {
  readonly schemaVersion: number;
  /** 最近一次按权威状态全量计算的状态哈希（HASH_INTERVAL_TICKS 边界）。 */
  readonly stateHash: string;
  readonly contentVersion: string;
  readonly mapId: string;
  readonly seed: number;
  readonly tick: number;
  readonly rngState: PrngState;
  readonly hands: Hand[];
  readonly cheatModeEnabled: boolean;
  readonly enabledSlots: SystemSlot[];
  readonly stock: StockEntry[];
  readonly nextEntityId: number;
  readonly domain?: DomainState;
  readonly mode?: GameModeState;
  /** AI 指挥官反馈记忆（Issue #159）：阻塞选址/道路格与未结算的待验证下令。 */
  readonly ai?: AiCommanderSavedState;
  readonly commandQueue: { pending: Command[]; nextCommandId: number };
  readonly events: DomainEvent[];
  readonly settings: SaveSettings;
}

export type SaveValidationResult =
  | { readonly ok: true; readonly save: SaveGame }
  | { readonly ok: false; readonly errors: string[] };

export class SaveValidationError extends Error {
  readonly errors: readonly string[];

  constructor(errors: readonly string[]) {
    super(`存档校验失败：${errors.join('；')}`);
    this.name = 'SaveValidationError';
    this.errors = errors;
  }
}

export interface SaveSerializeOptions {
  /** AI 指挥官反馈记忆；仅运行中的 AI 指挥官存在时写入。 */
  readonly ai?: AiCommanderSavedState;
}

function cloneAiSavedState(ai: AiCommanderSavedState): AiCommanderSavedState {
  return {
    handId: ai.handId,
    blockedSites: [...ai.blockedSites],
    blockedRoadTiles: [...ai.blockedRoadTiles],
    pendingPlacement: ai.pendingPlacement !== null ? { ...ai.pendingPlacement } : null,
    pendingRoad: ai.pendingRoad !== null ? { ...ai.pendingRoad } : null,
  };
}

export function serialize(
  simulation: Simulation,
  settings: SaveSettings = { speed: 1 },
  options: SaveSerializeOptions = {},
): SaveGame {
  const { world } = simulation;
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    stateHash: simulation.stateHash,
    contentVersion: world.contentVersion,
    mapId: world.mapId,
    seed: world.seed,
    tick: world.tick,
    rngState: { ...world.rngState },
    hands: world.hands.map((hand) => ({ ...hand })),
    cheatModeEnabled: world.cheatModeEnabled,
    enabledSlots: [...world.enabledSlots],
    stock: world.stock.map((entry) => ({ ...entry })),
    nextEntityId: world.nextEntityId,
    ...(world.domain !== undefined ? { domain: cloneDomainState(world.domain) } : {}),
    ...(world.mode !== undefined ? { mode: cloneModeState(world.mode) } : {}),
    ...(options.ai !== undefined ? { ai: cloneAiSavedState(options.ai) } : {}),
    commandQueue: {
      pending: simulation.commandQueue.pending.map((command) => structuredClone(command)),
      nextCommandId: simulation.commandQueue.nextCommandId,
    },
    events: structuredClone([...simulation.audit]),
    settings: { ...settings },
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateCommand(
  value: unknown,
  hands: readonly Hand[],
  errors: string[],
  path: string,
): void {
  if (!isObject(value)) {
    errors.push(`${path} 必须是对象`);
    return;
  }
  if (
    typeof value.handId !== 'string' ||
    !isHandId(value.handId) ||
    findHand(hands, value.handId as Hand['id']) === undefined
  ) {
    errors.push(`${path}.handId 未知或非法`);
  }
  if (!Number.isSafeInteger(value.commandId) || (value.commandId as number) < 0) {
    errors.push(`${path}.commandId 必须是非负安全整数`);
  }
  const type = value.type;
  if (
    typeof type !== 'string' ||
    (type !== 'NOOP' &&
      type !== 'SYSTEM_SET_CHEAT_MODE' &&
      type !== 'PLACE_ROAD' &&
      type !== 'REMOVE_ROAD' &&
      type !== 'PLACE_BUILDING' &&
      type !== 'CANCEL_CONSTRUCTION' &&
      type !== 'DISPATCH_HAUL' &&
      type !== 'RECRUIT' &&
      type !== 'CANCEL_RECRUIT' &&
      type !== 'SET_BARRACKS_UNIT' &&
      type !== 'FORM_SQUAD' &&
      type !== 'ORDER_ATTACK' &&
      type !== 'RESIGN' &&
      !isCheatCommandType(type))
  ) {
    errors.push(`${path}.type 未知：${String(type)}`);
    return;
  }
  // NOOP/RESIGN 命令不带 payload；其余命令必须带完整且类型正确的 payload。
  if (type === 'NOOP' || type === 'RESIGN') return;
  if (!isObject(value.payload)) {
    errors.push(`${path}.payload 必须是对象`);
    return;
  }
  const payload = value.payload;
  if (type === 'PLACE_ROAD' || type === 'REMOVE_ROAD') {
    if (!Number.isSafeInteger(payload.x) || !Number.isSafeInteger(payload.y)) {
      errors.push(`${path}.payload 坐标必须是安全整数`);
    }
    return;
  }
  if (type === 'PLACE_BUILDING') {
    if (!isValidContentId(String(payload.buildingId))) {
      errors.push(`${path}.payload.buildingId 不是合法内容 ID`);
    }
    if (!Number.isSafeInteger(payload.x) || !Number.isSafeInteger(payload.y)) {
      errors.push(`${path}.payload 坐标必须是安全整数`);
    }
    return;
  }
  if (type === 'CANCEL_CONSTRUCTION') {
    if (
      !Number.isSafeInteger(payload.buildingEntityId) ||
      (payload.buildingEntityId as number) < 1
    ) {
      errors.push(`${path}.payload.buildingEntityId 必须是正整数`);
    }
    return;
  }
  if (type === 'DISPATCH_HAUL') {
    if (!isValidContentId(String(payload.goodId))) {
      errors.push(`${path}.payload.goodId 不是合法内容 ID`);
    }
    for (const field of ['fromX', 'fromY', 'toX', 'toY'] as const) {
      if (!Number.isSafeInteger(payload[field]) || (payload[field] as number) < 0) {
        errors.push(`${path}.payload.${field} 必须是非负安全整数`);
      }
    }
    return;
  }
  if (type === 'RECRUIT') {
    if (!isValidContentId(String(payload.unitId))) {
      errors.push(`${path}.payload.unitId 不是合法内容 ID`);
    }
    if (!Number.isSafeInteger(payload.schoolEntityId) || (payload.schoolEntityId as number) < 1) {
      errors.push(`${path}.payload.schoolEntityId 必须是正整数`);
    }
    return;
  }
  if (type === 'CANCEL_RECRUIT') {
    if (!Number.isSafeInteger(payload.entryId) || (payload.entryId as number) < 1) {
      errors.push(`${path}.payload.entryId 必须是正整数`);
    }
    return;
  }
  if (type === 'SET_BARRACKS_UNIT') {
    if (!isValidContentId(String(payload.unitId))) {
      errors.push(`${path}.payload.unitId 不是合法内容 ID`);
    }
    if (
      !Number.isSafeInteger(payload.barracksEntityId) ||
      (payload.barracksEntityId as number) < 1
    ) {
      errors.push(`${path}.payload.barracksEntityId 必须是正整数`);
    }
    return;
  }
  if (type === 'FORM_SQUAD') {
    if (
      !Array.isArray(payload.unitIds) ||
      payload.unitIds.length === 0 ||
      payload.unitIds.some((id) => !Number.isSafeInteger(id) || (id as number) < 1)
    ) {
      errors.push(`${path}.payload.unitIds 必须是正整数数组`);
    }
    if (payload.formation !== 'line' && payload.formation !== 'wedge') {
      errors.push(`${path}.payload.formation 必须是 line 或 wedge`);
    }
    return;
  }
  if (type === 'ORDER_ATTACK') {
    if (
      !Number.isSafeInteger(payload.squadId) ||
      (payload.squadId as number) < 1 ||
      !Number.isSafeInteger(payload.targetSquadId) ||
      (payload.targetSquadId as number) < 1
    ) {
      errors.push(`${path}.payload squadId/targetSquadId 必须是正整数`);
    }
    return;
  }
  if (type === 'SYSTEM_SET_CHEAT_MODE') {
    if (typeof payload.enabled !== 'boolean') errors.push(`${path}.payload.enabled 必须是布尔值`);
  } else if (type === 'CHEAT_SET_STOCK' || type === 'CHEAT_LOCK_STOCK') {
    if (!isValidContentId(String(payload.goodId))) {
      errors.push(`${path}.payload.goodId 不是合法内容 ID`);
    }
    if (
      typeof payload.targetHandId !== 'string' ||
      !isHandId(payload.targetHandId) ||
      findHand(hands, payload.targetHandId as Hand['id']) === undefined
    ) {
      errors.push(`${path}.payload.targetHandId 未知或非法`);
    }
    if (type === 'CHEAT_SET_STOCK') {
      if (
        !Number.isSafeInteger(payload.quantity) ||
        (payload.quantity as number) < 0 ||
        (payload.quantity as number) > MAX_STOCK_QUANTITY
      ) {
        errors.push(`${path}.payload.quantity 超出合法库存范围`);
      }
    } else if (typeof payload.locked !== 'boolean') {
      errors.push(`${path}.payload.locked 必须是布尔值`);
    }
  } else if (type === 'CHEAT_COMPLETE_TICK') {
    if (
      typeof payload.targetHandId !== 'string' ||
      !isHandId(payload.targetHandId) ||
      findHand(hands, payload.targetHandId as Hand['id']) === undefined
    ) {
      errors.push(`${path}.payload.targetHandId 未知或非法`);
    }
  }
}

function validateEvent(value: unknown, errors: string[], path: string): void {
  if (!isObject(value) || !Number.isSafeInteger(value.tick) || (value.tick as number) < 0) {
    errors.push(`${path} 结构或 tick 非法`);
    return;
  }
  const type = value.type;
  if (type === 'command_rejected') {
    const rejection = value.rejection;
    if (
      !isObject(rejection) ||
      !Number.isSafeInteger(rejection.commandId) ||
      !Number.isSafeInteger(rejection.tick) ||
      typeof rejection.handId !== 'string' ||
      typeof rejection.type !== 'string' ||
      typeof rejection.reason !== 'string'
    ) {
      errors.push(`${path}.rejection 非法`);
    }
  } else if (type === 'cheat_mode_changed') {
    if (typeof value.handId !== 'string' || typeof value.enabled !== 'boolean') {
      errors.push(`${path} 字段非法`);
    }
  } else if (type === 'cheat_command_executed' || type === 'cheat_command_rejected') {
    if (
      typeof value.handId !== 'string' ||
      typeof value.commandType !== 'string' ||
      !Number.isSafeInteger(value.commandId) ||
      (type === 'cheat_command_rejected' && typeof value.reason !== 'string')
    ) {
      errors.push(`${path} 字段非法`);
    }
  } else if (type === 'tick_completed') {
    if (typeof value.stateHash !== 'string' || !/^[0-9a-f]{16}$/.test(value.stateHash)) {
      errors.push(`${path}.stateHash 非法`);
    }
  } else if (type === 'world_notice') {
    if (
      typeof value.code !== 'string' ||
      typeof value.messageKey !== 'string' ||
      !isHandId(String(value.handId))
    ) {
      errors.push(`${path} 字段非法`);
    }
  } else {
    errors.push(`${path}.type 未知：${String(type)}`);
  }
}

function isNonNegativeSafeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isPositiveSafeInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1;
}

function isKnownHandId(value: unknown, handIds: ReadonlySet<string>): value is string {
  return typeof value === 'string' && handIds.has(value);
}

function isGridPointValue(value: unknown): value is { x: number; y: number } {
  return isObject(value) && isNonNegativeSafeInt(value.x) && isNonNegativeSafeInt(value.y);
}

function validateStockItems(value: unknown, errors: string[], path: string): void {
  if (!Array.isArray(value)) {
    errors.push(`${path} 必须是数组`);
    return;
  }
  value.forEach((item, index) => {
    const itemPath = `${path}[${index}]`;
    if (!isObject(item)) {
      errors.push(`${itemPath} 必须是对象`);
      return;
    }
    if (typeof item.goodId !== 'string' || !isValidContentId(item.goodId)) {
      errors.push(`${itemPath}.goodId 不是合法内容 ID`);
    }
    if (!isPositiveSafeInt(item.quantity)) {
      errors.push(`${itemPath}.quantity 必须是正整数`);
    }
  });
}

const ROAD_STATUSES = ['planned', 'under_construction', 'complete'] as const;
const BUILDING_STATUSES = [
  'foundation',
  'waiting_materials',
  'constructing',
  'complete',
  'stalled',
] as const;
const STALL_REASONS = [
  'no_materials',
  'no_road',
  'no_worker',
  'warehouse_full',
  'no_input',
  'no_food',
  'workers_eating',
  'no_equipment',
  'no_recruit',
] as const;
const UNIT_STATUSES = [
  'idle',
  'moving',
  'hauling',
  'building',
  'gathering',
  'eating',
  'dead',
] as const;
const UNIT_TASK_KINDS = ['haul', 'build', 'road', 'gather', 'eat', 'squad'] as const;
const RESERVATION_STATUSES = ['pending', 'reserved', 'fulfilled', 'cancelled', 'consumed'] as const;

function validateDomain(
  domain: Record<string, unknown>,
  hands: readonly Hand[],
  errors: string[],
): number {
  const handIds = new Set(hands.map((hand) => hand.id as string));
  let maxEntityId = 0;
  const seenEntityIds = new Set<number>();
  const trackEntityId = (value: unknown, path: string): number | null => {
    if (!isPositiveSafeInt(value)) {
      errors.push(`${path} 必须是正整数`);
      return null;
    }
    if (seenEntityIds.has(value)) {
      errors.push(`${path} 重复实体 id：${value}`);
    } else {
      seenEntityIds.add(value);
      maxEntityId = Math.max(maxEntityId, value);
    }
    return value;
  };

  let mapWidth: number | undefined;
  let mapHeight: number | undefined;
  const map = domain.map;
  if (!isObject(map)) {
    errors.push('domain.map 必须是对象');
  } else {
    mapWidth = isNonNegativeSafeInt(map.width) ? map.width : undefined;
    mapHeight = isNonNegativeSafeInt(map.height) ? map.height : undefined;
    if (mapWidth === undefined) errors.push('domain.map.width 必须是非负安全整数');
    if (mapHeight === undefined) errors.push('domain.map.height 必须是非负安全整数');
    const cellCount =
      mapWidth !== undefined && mapHeight !== undefined ? mapWidth * mapHeight : undefined;
    if (!Array.isArray(map.tiles)) {
      errors.push('domain.map.tiles 必须是数组');
    } else {
      if (cellCount !== undefined && map.tiles.length !== cellCount) {
        errors.push('domain.map.tiles 长度必须等于 width*height');
      }
      map.tiles.forEach((tile, index) => {
        if (typeof tile !== 'string' || !isValidContentId(tile)) {
          errors.push(`domain.map.tiles[${index}] 不是合法内容 ID`);
        }
      });
    }
    if (!Array.isArray(map.visibility)) {
      errors.push('domain.map.visibility 必须是数组');
    } else {
      const seenVisibility = new Set<string>();
      map.visibility.forEach((entry, index) => {
        const entryPath = `domain.map.visibility[${index}]`;
        if (!isObject(entry)) {
          errors.push(`${entryPath} 必须是对象`);
          return;
        }
        if (!isKnownHandId(entry.handId, handIds)) {
          errors.push(`${entryPath}.handId 未知或非法`);
        } else if (seenVisibility.has(entry.handId)) {
          errors.push(`${entryPath}.handId 重复`);
        } else {
          seenVisibility.add(entry.handId);
        }
        if (!Array.isArray(entry.cells)) {
          errors.push(`${entryPath}.cells 必须是数组`);
          return;
        }
        if (cellCount !== undefined && entry.cells.length !== cellCount) {
          errors.push(`${entryPath}.cells 长度必须等于 width*height`);
        }
        entry.cells.forEach((cell, cellIndex) => {
          if (cell !== 0 && cell !== 1 && cell !== 2) {
            errors.push(`${entryPath}.cells[${cellIndex}] 必须是 0、1 或 2`);
          }
        });
      });
    }
    if (!Array.isArray(map.resourceNodes)) {
      errors.push('domain.map.resourceNodes 必须是数组');
    } else {
      const seenNodeIds = new Set<string>();
      map.resourceNodes.forEach((node, index) => {
        const nodePath = `domain.map.resourceNodes[${index}]`;
        if (!isObject(node)) {
          errors.push(`${nodePath} 必须是对象`);
          return;
        }
        if (typeof node.id !== 'string' || node.id.length === 0) {
          errors.push(`${nodePath}.id 必须是非空字符串`);
        } else if (seenNodeIds.has(node.id)) {
          errors.push(`${nodePath}.id 重复`);
        } else {
          seenNodeIds.add(node.id);
        }
        if (!isNonNegativeSafeInt(node.x)) errors.push(`${nodePath}.x 必须是非负安全整数`);
        if (!isNonNegativeSafeInt(node.y)) errors.push(`${nodePath}.y 必须是非负安全整数`);
        if (
          mapWidth !== undefined &&
          mapHeight !== undefined &&
          isNonNegativeSafeInt(node.x) &&
          isNonNegativeSafeInt(node.y) &&
          (node.x >= mapWidth || node.y >= mapHeight)
        ) {
          errors.push(`${nodePath} 坐标越界`);
        }
        if (typeof node.resourceId !== 'string' || !isValidContentId(node.resourceId)) {
          errors.push(`${nodePath}.resourceId 不是合法内容 ID`);
        }
        if (typeof node.goodId !== 'string' || !isValidContentId(node.goodId)) {
          errors.push(`${nodePath}.goodId 不是合法内容 ID`);
        }
        for (const field of ['remaining', 'max', 'regrowPerTick'] as const) {
          if (!isNonNegativeSafeInt(node[field])) {
            errors.push(`${nodePath}.${field} 必须是非负安全整数`);
          }
        }
        if (
          isNonNegativeSafeInt(node.remaining) &&
          isNonNegativeSafeInt(node.max) &&
          node.remaining > node.max
        ) {
          errors.push(`${nodePath}.remaining 不得大于 max`);
        }
      });
    }
  }

  const roads = domain.roads;
  if (!isObject(roads)) {
    errors.push('domain.roads 必须是对象');
  } else {
    const componentCount = isNonNegativeSafeInt(roads.componentCount)
      ? roads.componentCount
      : undefined;
    if (componentCount === undefined) {
      errors.push('domain.roads.componentCount 必须是非负安全整数');
    }
    if (!isNonNegativeSafeInt(roads.version)) {
      errors.push('domain.roads.version 必须是非负安全整数');
    }
    if (!Array.isArray(roads.cells)) {
      errors.push('domain.roads.cells 必须是数组');
    } else {
      const seenCells = new Set<string>();
      roads.cells.forEach((cell, index) => {
        const cellPath = `domain.roads.cells[${index}]`;
        if (!isObject(cell)) {
          errors.push(`${cellPath} 必须是对象`);
          return;
        }
        if (!isNonNegativeSafeInt(cell.x)) errors.push(`${cellPath}.x 必须是非负安全整数`);
        if (!isNonNegativeSafeInt(cell.y)) errors.push(`${cellPath}.y 必须是非负安全整数`);
        if (
          mapWidth !== undefined &&
          mapHeight !== undefined &&
          isNonNegativeSafeInt(cell.x) &&
          isNonNegativeSafeInt(cell.y) &&
          (cell.x >= mapWidth || cell.y >= mapHeight)
        ) {
          errors.push(`${cellPath} 坐标越界`);
        }
        if (isNonNegativeSafeInt(cell.x) && isNonNegativeSafeInt(cell.y)) {
          const key = `${cell.x}:${cell.y}`;
          if (seenCells.has(key)) errors.push(`${cellPath} 坐标重复：${key}`);
          seenCells.add(key);
        }
        if (!isKnownHandId(cell.handId, handIds)) {
          errors.push(`${cellPath}.handId 未知或非法`);
        }
        if (!ROAD_STATUSES.includes(cell.status as (typeof ROAD_STATUSES)[number])) {
          errors.push(`${cellPath}.status 非法`);
        }
        if (!isNonNegativeSafeInt(cell.progress)) {
          errors.push(`${cellPath}.progress 必须是非负安全整数`);
        }
        if (!isPositiveSafeInt(cell.requiredTicks)) {
          errors.push(`${cellPath}.requiredTicks 必须是正整数`);
        }
        if (
          isNonNegativeSafeInt(cell.progress) &&
          isPositiveSafeInt(cell.requiredTicks) &&
          cell.progress > cell.requiredTicks
        ) {
          errors.push(`${cellPath}.progress 不得大于 requiredTicks`);
        }
        validateStockItems(cell.materials, errors, `${cellPath}.materials`);
      });
    }
    if (!Array.isArray(roads.components)) {
      errors.push('domain.roads.components 必须是数组');
    } else {
      if (
        mapWidth !== undefined &&
        mapHeight !== undefined &&
        roads.components.length !== mapWidth * mapHeight
      ) {
        errors.push('domain.roads.components 长度必须等于地图格数');
      }
      roads.components.forEach((component, index) => {
        if (typeof component !== 'number' || !Number.isSafeInteger(component) || component < -1) {
          errors.push(`domain.roads.components[${index}] 必须是 -1 或非负安全整数`);
        } else if (componentCount !== undefined && component >= componentCount) {
          errors.push(`domain.roads.components[${index}] 超出 componentCount`);
        }
      });
    }
  }

  const buildingIds = new Set<number>();
  if (!Array.isArray(domain.buildings)) {
    errors.push('domain.buildings 必须是数组');
  } else {
    domain.buildings.forEach((building, index) => {
      const buildingPath = `domain.buildings[${index}]`;
      if (!isObject(building)) {
        errors.push(`${buildingPath} 必须是对象`);
        return;
      }
      const id = trackEntityId(building.id, `${buildingPath}.id`);
      if (id !== null) buildingIds.add(id);
      if (typeof building.buildingId !== 'string' || !isValidContentId(building.buildingId)) {
        errors.push(`${buildingPath}.buildingId 不是合法内容 ID`);
      }
      if (!isKnownHandId(building.handId, handIds)) {
        errors.push(`${buildingPath}.handId 未知或非法`);
      }
      if (!isNonNegativeSafeInt(building.x)) errors.push(`${buildingPath}.x 必须是非负安全整数`);
      if (!isNonNegativeSafeInt(building.y)) errors.push(`${buildingPath}.y 必须是非负安全整数`);
      if (
        mapWidth !== undefined &&
        mapHeight !== undefined &&
        isNonNegativeSafeInt(building.x) &&
        isNonNegativeSafeInt(building.y) &&
        (building.x >= mapWidth || building.y >= mapHeight)
      ) {
        errors.push(`${buildingPath} 坐标越界`);
      }
      for (const field of ['width', 'height'] as const) {
        if (!isPositiveSafeInt(building[field])) {
          errors.push(`${buildingPath}.${field} 必须是正整数`);
        }
      }
      if (!isGridPointValue(building.entrance)) {
        errors.push(`${buildingPath}.entrance 必须是合法坐标`);
      }
      if (!BUILDING_STATUSES.includes(building.status as (typeof BUILDING_STATUSES)[number])) {
        errors.push(`${buildingPath}.status 非法`);
      }
      if (!isNonNegativeSafeInt(building.requiredTicks)) {
        errors.push(`${buildingPath}.requiredTicks 必须是非负安全整数`);
      }
      if (!isNonNegativeSafeInt(building.progress)) {
        errors.push(`${buildingPath}.progress 必须是非负安全整数`);
      }
      if (
        isNonNegativeSafeInt(building.requiredTicks) &&
        isNonNegativeSafeInt(building.progress) &&
        building.progress > building.requiredTicks
      ) {
        errors.push(`${buildingPath}.progress 不得大于 requiredTicks`);
      }
      validateStockItems(building.delivered, errors, `${buildingPath}.delivered`);
      validateStockItems(building.inputStock, errors, `${buildingPath}.inputStock`);
      validateStockItems(building.outputStock, errors, `${buildingPath}.outputStock`);
      if (
        building.stallReason !== null &&
        !STALL_REASONS.includes(building.stallReason as (typeof STALL_REASONS)[number])
      ) {
        errors.push(`${buildingPath}.stallReason 非法`);
      }
      if (!isNonNegativeSafeInt(building.productionProgress)) {
        errors.push(`${buildingPath}.productionProgress 必须是非负安全整数`);
      }
      if (!isNonNegativeSafeInt(building.foodStock)) {
        errors.push(`${buildingPath}.foodStock 必须是非负安全整数`);
      }
      if (!isNonNegativeSafeInt(building.foodCapacity)) {
        errors.push(`${buildingPath}.foodCapacity 必须是非负安全整数`);
      }
      if (
        isNonNegativeSafeInt(building.foodStock) &&
        isNonNegativeSafeInt(building.foodCapacity) &&
        building.foodStock > building.foodCapacity
      ) {
        errors.push(`${buildingPath}.foodStock 不得大于 foodCapacity`);
      }
      if (
        building.trainingUnitId !== undefined &&
        (typeof building.trainingUnitId !== 'string' || !isValidContentId(building.trainingUnitId))
      ) {
        errors.push(`${buildingPath}.trainingUnitId 必须是合法内容 ID`);
      }
    });
  }

  const reservationIds = new Set<string>();
  if (!Array.isArray(domain.reservations)) {
    errors.push('domain.reservations 必须是数组');
  } else {
    domain.reservations.forEach((reservation, index) => {
      const reservationPath = `domain.reservations[${index}]`;
      if (!isObject(reservation)) {
        errors.push(`${reservationPath} 必须是对象`);
        return;
      }
      if (typeof reservation.id !== 'string' || reservation.id.length === 0) {
        errors.push(`${reservationPath}.id 必须是非空字符串`);
      } else if (reservationIds.has(reservation.id)) {
        errors.push(`${reservationPath}.id 重复`);
      } else {
        reservationIds.add(reservation.id);
      }
      if (typeof reservation.goodId !== 'string' || !isValidContentId(reservation.goodId)) {
        errors.push(`${reservationPath}.goodId 不是合法内容 ID`);
      }
      if (!isPositiveSafeInt(reservation.quantity)) {
        errors.push(`${reservationPath}.quantity 必须是正整数`);
      }
      if (!isKnownHandId(reservation.handId, handIds)) {
        errors.push(`${reservationPath}.handId 未知或非法`);
      }
      if (typeof reservation.source !== 'string' || reservation.source.length === 0) {
        errors.push(`${reservationPath}.source 必须是非空字符串`);
      }
      if (typeof reservation.target !== 'string' || reservation.target.length === 0) {
        errors.push(`${reservationPath}.target 必须是非空字符串`);
      } else if (reservation.target.startsWith('building:')) {
        const targetId = Number(reservation.target.slice('building:'.length));
        if (!isPositiveSafeInt(targetId) || !buildingIds.has(targetId)) {
          errors.push(`${reservationPath}.target 引用的建筑不存在`);
        }
      }
      if (
        !RESERVATION_STATUSES.includes(reservation.status as (typeof RESERVATION_STATUSES)[number])
      ) {
        errors.push(`${reservationPath}.status 非法`);
      }
      if (!isNonNegativeSafeInt(reservation.createdTick)) {
        errors.push(`${reservationPath}.createdTick 必须是非负安全整数`);
      }
    });
  }

  const unitIds = new Set<number>();
  const pendingReservationRefs: { readonly path: string; readonly id: string }[] = [];
  if (!Array.isArray(domain.units)) {
    errors.push('domain.units 必须是数组');
  } else {
    domain.units.forEach((unit, index) => {
      const unitPath = `domain.units[${index}]`;
      if (!isObject(unit)) {
        errors.push(`${unitPath} 必须是对象`);
        return;
      }
      const id = trackEntityId(unit.id, `${unitPath}.id`);
      if (id !== null) unitIds.add(id);
      if (typeof unit.unitId !== 'string' || !isValidContentId(unit.unitId)) {
        errors.push(`${unitPath}.unitId 不是合法内容 ID`);
      }
      if (!isKnownHandId(unit.handId, handIds)) {
        errors.push(`${unitPath}.handId 未知或非法`);
      }
      if (!isNonNegativeSafeInt(unit.x)) errors.push(`${unitPath}.x 必须是非负安全整数`);
      if (!isNonNegativeSafeInt(unit.y)) errors.push(`${unitPath}.y 必须是非负安全整数`);
      if (
        mapWidth !== undefined &&
        mapHeight !== undefined &&
        isNonNegativeSafeInt(unit.x) &&
        isNonNegativeSafeInt(unit.y) &&
        (unit.x >= mapWidth || unit.y >= mapHeight)
      ) {
        errors.push(`${unitPath} 坐标越界`);
      }
      if (!isNonNegativeSafeInt(unit.satiety)) {
        errors.push(`${unitPath}.satiety 必须是非负安全整数`);
      }
      if (!UNIT_STATUSES.includes(unit.status as (typeof UNIT_STATUSES)[number])) {
        errors.push(`${unitPath}.status 非法`);
      }
      if (unit.task !== null) {
        if (!isObject(unit.task)) {
          errors.push(`${unitPath}.task 必须是对象或 null`);
        } else {
          const task = unit.task;
          const taskPath = `${unitPath}.task`;
          if (!UNIT_TASK_KINDS.includes(task.kind as (typeof UNIT_TASK_KINDS)[number])) {
            errors.push(`${taskPath}.kind 非法`);
          }
          if (!isNonNegativeSafeInt(task.targetId)) {
            errors.push(`${taskPath}.targetId 必须是非负安全整数`);
          }
          if (typeof task.phase !== 'string' || task.phase.length === 0) {
            errors.push(`${taskPath}.phase 必须是非空字符串`);
          }
          if (
            task.goodId !== null &&
            (typeof task.goodId !== 'string' || !isValidContentId(task.goodId))
          ) {
            errors.push(`${taskPath}.goodId 必须是合法内容 ID 或 null`);
          }
          if (!isNonNegativeSafeInt(task.quantity)) {
            errors.push(`${taskPath}.quantity 必须是非负安全整数`);
          }
          if (task.origin !== null && !isGridPointValue(task.origin)) {
            errors.push(`${taskPath}.origin 必须是合法坐标或 null`);
          }
          if (task.destination !== null && !isGridPointValue(task.destination)) {
            errors.push(`${taskPath}.destination 必须是合法坐标或 null`);
          }
          if (task.reservationId !== null) {
            if (typeof task.reservationId !== 'string' || task.reservationId.length === 0) {
              errors.push(`${taskPath}.reservationId 必须是非空字符串或 null`);
            } else {
              pendingReservationRefs.push({
                path: `${taskPath}.reservationId`,
                id: task.reservationId,
              });
            }
          }
        }
      }
      if (
        unit.carriedGood !== null &&
        (typeof unit.carriedGood !== 'string' || !isValidContentId(unit.carriedGood))
      ) {
        errors.push(`${unitPath}.carriedGood 必须是合法内容 ID 或 null`);
      }
      if (!isNonNegativeSafeInt(unit.carriedQuantity)) {
        errors.push(`${unitPath}.carriedQuantity 必须是非负安全整数`);
      }
      if (
        unit.carriedGood === null &&
        isNonNegativeSafeInt(unit.carriedQuantity) &&
        unit.carriedQuantity > 0
      ) {
        errors.push(`${unitPath}.carriedQuantity 在无携带货物时必须为 0`);
      }
      if (!Array.isArray(unit.path)) {
        errors.push(`${unitPath}.path 必须是数组`);
      } else {
        unit.path.forEach((point, pointIndex) => {
          if (!isGridPointValue(point)) {
            errors.push(`${unitPath}.path[${pointIndex}] 必须是合法坐标`);
          }
        });
        if (
          !isNonNegativeSafeInt(unit.pathIndex) ||
          (isNonNegativeSafeInt(unit.pathIndex) && unit.pathIndex > unit.path.length)
        ) {
          errors.push(`${unitPath}.pathIndex 必须在 0..path.length 范围内`);
        }
      }
      if (typeof unit.waitTicks !== 'number' || !Number.isSafeInteger(unit.waitTicks)) {
        errors.push(`${unitPath}.waitTicks 必须是安全整数`);
      }
      if (
        unit.equipmentId !== null &&
        (typeof unit.equipmentId !== 'string' || !isValidContentId(unit.equipmentId))
      ) {
        errors.push(`${unitPath}.equipmentId 必须是合法内容 ID 或 null`);
      }
      if (
        unit.health !== undefined &&
        (typeof unit.health !== 'number' || !Number.isFinite(unit.health) || unit.health < 0)
      ) {
        errors.push(`${unitPath}.health 必须是非负有限数`);
      }
      if (unit.eatCooldown !== undefined && !isNonNegativeSafeInt(unit.eatCooldown)) {
        errors.push(`${unitPath}.eatCooldown 必须是非负安全整数`);
      }
      if (unit.sidestepPending !== undefined && typeof unit.sidestepPending !== 'boolean') {
        errors.push(`${unitPath}.sidestepPending 必须是布尔值`);
      }
      if (
        unit.lastNoticeCode !== undefined &&
        unit.lastNoticeCode !== null &&
        typeof unit.lastNoticeCode !== 'string'
      ) {
        errors.push(`${unitPath}.lastNoticeCode 必须是字符串或 null`);
      }
      if (unit.lastHitTick !== undefined && !isNonNegativeSafeInt(unit.lastHitTick)) {
        errors.push(`${unitPath}.lastHitTick 必须是非负安全整数`);
      }
    });
  }
  for (const ref of pendingReservationRefs) {
    if (!reservationIds.has(ref.id)) {
      errors.push(`${ref.path} 引用的预留不存在`);
    }
  }

  if (!Array.isArray(domain.recruitQueue)) {
    errors.push('domain.recruitQueue 必须是数组');
  } else {
    domain.recruitQueue.forEach((entry, index) => {
      const entryPath = `domain.recruitQueue[${index}]`;
      if (!isObject(entry)) {
        errors.push(`${entryPath} 必须是对象`);
        return;
      }
      trackEntityId(entry.id, `${entryPath}.id`);
      if (!isKnownHandId(entry.handId, handIds)) {
        errors.push(`${entryPath}.handId 未知或非法`);
      }
      if (typeof entry.unitId !== 'string' || !isValidContentId(entry.unitId)) {
        errors.push(`${entryPath}.unitId 不是合法内容 ID`);
      }
      if (!isPositiveSafeInt(entry.schoolId) || !buildingIds.has(entry.schoolId)) {
        errors.push(`${entryPath}.schoolId 引用的建筑不存在`);
      } else if (isPositiveSafeInt(entry.schoolId)) {
        // 引用存在即可；学堂职业由命令校验负责。
      }
      if (!isNonNegativeSafeInt(entry.remainingTicks)) {
        errors.push(`${entryPath}.remainingTicks 必须是非负安全整数`);
      }
    });
  }

  if (!Array.isArray(domain.trainingQueue)) {
    errors.push('domain.trainingQueue 必须是数组');
  } else {
    domain.trainingQueue.forEach((entry, index) => {
      const entryPath = `domain.trainingQueue[${index}]`;
      if (!isObject(entry)) {
        errors.push(`${entryPath} 必须是对象`);
        return;
      }
      trackEntityId(entry.id, `${entryPath}.id`);
      if (!isKnownHandId(entry.handId, handIds)) {
        errors.push(`${entryPath}.handId 未知或非法`);
      }
      if (!isPositiveSafeInt(entry.buildingId) || !buildingIds.has(entry.buildingId)) {
        errors.push(`${entryPath}.buildingId 引用的建筑不存在`);
      }
      if (typeof entry.unitId !== 'string' || !isValidContentId(entry.unitId)) {
        errors.push(`${entryPath}.unitId 不是合法内容 ID`);
      }
      if (!Array.isArray(entry.equipmentIds)) {
        errors.push(`${entryPath}.equipmentIds 必须是数组`);
      } else {
        entry.equipmentIds.forEach((equipmentId, equipmentIndex) => {
          if (typeof equipmentId !== 'string' || !isValidContentId(equipmentId)) {
            errors.push(`${entryPath}.equipmentIds[${equipmentIndex}] 不是合法内容 ID`);
          }
        });
      }
      if (!isNonNegativeSafeInt(entry.remainingTicks)) {
        errors.push(`${entryPath}.remainingTicks 必须是非负安全整数`);
      }
    });
  }

  const squadIds = new Set<number>();
  if (Array.isArray(domain.squads)) {
    for (const candidate of domain.squads) {
      if (isObject(candidate) && isPositiveSafeInt(candidate.id)) {
        squadIds.add(candidate.id);
      }
    }
  }
  if (!Array.isArray(domain.squads)) {
    errors.push('domain.squads 必须是数组');
  } else {
    domain.squads.forEach((squad, index) => {
      const squadPath = `domain.squads[${index}]`;
      if (!isObject(squad)) {
        errors.push(`${squadPath} 必须是对象`);
        return;
      }
      trackEntityId(squad.id, `${squadPath}.id`);
      if (!isKnownHandId(squad.handId, handIds)) {
        errors.push(`${squadPath}.handId 未知或非法`);
      }
      if (!Array.isArray(squad.unitIds) || squad.unitIds.length === 0) {
        errors.push(`${squadPath}.unitIds 必须是非空数组`);
      } else {
        const seenMembers = new Set<number>();
        squad.unitIds.forEach((unitId, memberIndex) => {
          if (!isPositiveSafeInt(unitId) || !unitIds.has(unitId)) {
            errors.push(`${squadPath}.unitIds[${memberIndex}] 引用的单位不存在`);
            return;
          }
          if (seenMembers.has(unitId)) {
            errors.push(`${squadPath}.unitIds[${memberIndex}] 重复成员`);
          }
          seenMembers.add(unitId);
        });
      }
      if (!isNonNegativeSafeInt(squad.x)) errors.push(`${squadPath}.x 必须是非负安全整数`);
      if (!isNonNegativeSafeInt(squad.y)) errors.push(`${squadPath}.y 必须是非负安全整数`);
      if (squad.formation !== 'line' && squad.formation !== 'wedge') {
        errors.push(`${squadPath}.formation 非法`);
      }
      if (
        typeof squad.morale !== 'number' ||
        !Number.isSafeInteger(squad.morale) ||
        squad.morale < 0 ||
        squad.morale > 100
      ) {
        errors.push(`${squadPath}.morale 必须是 0..100 的整数`);
      }
      if (squad.targetSquadId !== null) {
        if (!isPositiveSafeInt(squad.targetSquadId)) {
          errors.push(`${squadPath}.targetSquadId 必须是正整数或 null`);
        } else if (!squadIds.has(squad.targetSquadId)) {
          errors.push(`${squadPath}.targetSquadId 引用的小队不存在`);
        }
      }
      if (
        squad.combatStatus !== undefined &&
        squad.combatStatus !== 'idle' &&
        squad.combatStatus !== 'engaged' &&
        squad.combatStatus !== 'routed'
      ) {
        errors.push(`${squadPath}.combatStatus 必须是 idle/engaged/routed`);
      }
    });
  }

  // 预留目标引用小队需在 squads 校验后复核。
  if (Array.isArray(domain.reservations)) {
    domain.reservations.forEach((reservation, index) => {
      if (!isObject(reservation) || typeof reservation.target !== 'string') return;
      if (!reservation.target.startsWith('army_food:')) return;
      const squadId = Number(reservation.target.slice('army_food:'.length));
      if (!isPositiveSafeInt(squadId) || !squadIds.has(squadId)) {
        errors.push(`domain.reservations[${index}].target 引用的小队不存在`);
      }
    });
  }

  return maxEntityId;
}

function validateVictory(
  victory: unknown,
  hands: readonly Hand[],
  saveTick: unknown,
  errors: string[],
): void {
  if (!isObject(victory)) {
    errors.push('mode.victory 必须是对象');
    return;
  }
  if (typeof victory.finished !== 'boolean') {
    errors.push('mode.victory.finished 必须是布尔值');
  }
  if (!VICTORY_OUTCOMES.includes(victory.outcome as VictoryOutcome)) {
    errors.push('mode.victory.outcome 非法');
  }
  if (victory.finished === true && victory.outcome === 'playing') {
    errors.push('mode.victory 已结束时 outcome 不得为 playing');
  }
  if (victory.finished === false && victory.outcome !== 'playing') {
    errors.push('mode.victory 未结束时 outcome 必须为 playing');
  }
  if (
    victory.winnerHandId !== null &&
    (typeof victory.winnerHandId !== 'string' ||
      !isHandId(victory.winnerHandId) ||
      findHand(hands, victory.winnerHandId as Hand['id']) === undefined)
  ) {
    errors.push('mode.victory.winnerHandId 未知或非法');
  }
  if (victory.reason !== null && typeof victory.reason !== 'string') {
    errors.push('mode.victory.reason 必须是字符串或 null');
  }
  if (victory.tick !== null && !isNonNegativeSafeInt(victory.tick)) {
    errors.push('mode.victory.tick 必须是非负安全整数或 null');
  }
  if (victory.finished === false) {
    if (victory.winnerHandId !== null) {
      errors.push('mode.victory 未结束时 winnerHandId 必须为 null');
    }
    if (victory.reason !== null) {
      errors.push('mode.victory 未结束时 reason 必须为 null');
    }
    if (victory.tick !== null) {
      errors.push('mode.victory 未结束时 tick 必须为 null');
    }
    return;
  }
  if (victory.finished !== true) return;
  if (victory.outcome === 'playing') return;
  if (victory.tick === null) {
    errors.push('mode.victory 已结束时必须记录 tick');
  } else if (isNonNegativeSafeInt(saveTick) && (victory.tick as number) > saveTick) {
    errors.push('mode.victory.tick 不得晚于存档 tick');
  }
  if (typeof victory.reason !== 'string' || victory.reason.length === 0) {
    errors.push('mode.victory 已结束时 reason 必须是非空字符串');
  }
  if (victory.outcome === 'victory') {
    if (victory.winnerHandId === null) {
      errors.push('mode.victory 胜利结局必须记录 winnerHandId');
    }
  } else if (victory.outcome === 'draw' || victory.outcome === 'defeat') {
    if (victory.winnerHandId !== null) {
      errors.push('mode.victory 平局或失败结局 winnerHandId 必须为 null');
    }
  }
}

function validateMissionRuntime(
  mission: unknown,
  mode: Record<string, unknown>,
  missions: readonly MissionDefinition[] | undefined,
  errors: string[],
): void {
  if (!isObject(mission)) {
    errors.push('mode.mission 必须是对象');
    return;
  }
  if (typeof mission.missionId !== 'string' || mission.missionId.length === 0) {
    errors.push('mode.mission.missionId 必须是非空字符串');
  }
  if (
    mode.kind === 'mission' &&
    typeof mission.missionId === 'string' &&
    mission.missionId !== mode.modeId
  ) {
    errors.push('mode.mission.missionId 必须与 mode.modeId 一致');
  }
  if (!isNonNegativeSafeInt(mission.currentStepIndex)) {
    errors.push('mode.mission.currentStepIndex 必须是非负安全整数');
  }
  if (!Array.isArray(mission.objectives)) {
    errors.push('mode.mission.objectives 必须是数组');
    return;
  }
  const seen = new Set<string>();
  let objectivesValid = true;
  mission.objectives.forEach((objective, index) => {
    if (!isObject(objective)) {
      errors.push(`mode.mission.objectives[${index}] 必须是对象`);
      objectivesValid = false;
      return;
    }
    if (typeof objective.id !== 'string' || objective.id.length === 0) {
      errors.push(`mode.mission.objectives[${index}].id 必须是非空字符串`);
      objectivesValid = false;
    } else if (seen.has(objective.id)) {
      errors.push(`mode.mission.objectives[${index}].id 重复`);
      objectivesValid = false;
    } else {
      seen.add(objective.id);
    }
    if (!isNonNegativeSafeInt(objective.progress)) {
      errors.push(`mode.mission.objectives[${index}].progress 必须是非负安全整数`);
      objectivesValid = false;
    }
    if (typeof objective.completed !== 'boolean') {
      errors.push(`mode.mission.objectives[${index}].completed 必须是布尔值`);
      objectivesValid = false;
    }
  });
  if (mission.objectives.length === 0) {
    errors.push('mode.mission.objectives 不得为空');
  }
  if (
    isNonNegativeSafeInt(mission.currentStepIndex) &&
    mission.objectives.length > 0 &&
    mission.currentStepIndex >= mission.objectives.length
  ) {
    errors.push('mode.mission.currentStepIndex 超出目标范围');
  }
  if (!objectivesValid) return;
  const definition =
    typeof mission.missionId === 'string'
      ? missions?.find((item) => item.missionId === mission.missionId)
      : undefined;
  if (missions !== undefined) {
    if (definition === undefined) {
      errors.push(`mode.mission.missionId 未知任务：${String(mission.missionId)}`);
      return;
    }
    if (definition.mapId !== mode.mapId) {
      errors.push('mode.mission.missionId 对应任务与存档地图不匹配');
    }
    const expectedIds = definition.objectives.map((item) => item.id);
    const actualIds = mission.objectives.map((item) => (item as { id: string }).id);
    if (
      expectedIds.length !== actualIds.length ||
      expectedIds.some((id, index) => id !== actualIds[index])
    ) {
      errors.push('mode.mission.objectives 与任务定义的目标集合或顺序不一致');
      return;
    }
    mission.objectives.forEach((objective, index) => {
      const item = objective as { progress: number; completed: boolean };
      const required = definition.objectives[index]!.requiredCount;
      if (item.progress > required) {
        errors.push(`mode.mission.objectives[${index}].progress 超过目标上限`);
      }
      if (item.completed !== item.progress >= required) {
        errors.push(`mode.mission.objectives[${index}].completed 与进度不一致`);
      }
    });
  }
}

function validateMode(
  value: unknown,
  hands: readonly Hand[],
  mapId: unknown,
  saveTick: unknown,
  errors: string[],
  missions?: readonly MissionDefinition[],
): void {
  if (!isObject(value)) {
    errors.push('mode 必须是对象');
    return;
  }
  if (!GAME_MODE_KINDS.includes(value.kind as GameModeKind)) {
    errors.push('mode.kind 非法');
  }
  if (typeof value.modeId !== 'string' || value.modeId.length === 0) {
    errors.push('mode.modeId 必须是非空字符串');
  }
  if (typeof value.mapId !== 'string' || value.mapId.length === 0) {
    errors.push('mode.mapId 必须是非空字符串');
  } else if (typeof mapId === 'string' && value.mapId !== mapId) {
    errors.push('mode.mapId 必须与存档 mapId 一致');
  }
  validateVictory(value.victory, hands, saveTick, errors);
  if (value.mission !== undefined) {
    if (value.kind !== 'mission') {
      errors.push('仅任务模式可包含 mode.mission');
      return;
    }
    validateMissionRuntime(value.mission, value, missions, errors);
  } else if (value.kind === 'mission') {
    errors.push('mode.kind 为 mission 时必须包含 mission 进度');
  }
}

export interface SaveValidationOptions {
  /** 当前内容包的任务定义；提供时校验任务 ID、目标集合与进度上限。 */
  readonly missions?: readonly MissionDefinition[];
}

const COORDINATE_KEY_PATTERN = /^(?:0|[1-9]\d*):(?:0|[1-9]\d*)$/;

function validateCoordinateKeys(value: unknown, errors: string[], path: string): void {
  if (!Array.isArray(value)) {
    errors.push(`${path} 必须是数组`);
    return;
  }
  const seen = new Set<string>();
  value.forEach((item, index) => {
    if (typeof item !== 'string' || !COORDINATE_KEY_PATTERN.test(item)) {
      errors.push(`${path}[${index}] 必须是 x:y 坐标键`);
      return;
    }
    if (seen.has(item)) errors.push(`${path}[${index}] 重复坐标键 ${item}`);
    seen.add(item);
  });
}

function validatePendingTick(
  value: unknown,
  saveTick: unknown,
  path: string,
  errors: string[],
): void {
  if (!isNonNegativeSafeInt(value)) {
    errors.push(`${path} 必须是非负安全整数`);
    return;
  }
  if (isNonNegativeSafeInt(saveTick) && value > saveTick) {
    errors.push(`${path} 不得晚于存档 tick`);
  }
}

function validateAiState(
  value: unknown,
  hands: readonly Hand[],
  saveTick: unknown,
  errors: string[],
): void {
  if (!isObject(value)) {
    errors.push('ai 必须是对象');
    return;
  }
  if (
    typeof value.handId !== 'string' ||
    !isHandId(value.handId) ||
    findHand(hands, value.handId as Hand['id']) === undefined
  ) {
    errors.push('ai.handId 未知或非法');
  }
  validateCoordinateKeys(value.blockedSites, errors, 'ai.blockedSites');
  validateCoordinateKeys(value.blockedRoadTiles, errors, 'ai.blockedRoadTiles');
  const placement = value.pendingPlacement;
  if (placement !== null) {
    if (!isObject(placement)) {
      errors.push('ai.pendingPlacement 必须是对象或 null');
    } else {
      if (typeof placement.buildingId !== 'string' || !isValidContentId(placement.buildingId)) {
        errors.push('ai.pendingPlacement.buildingId 不是合法内容 ID');
      }
      if (!isNonNegativeSafeInt(placement.x) || !isNonNegativeSafeInt(placement.y)) {
        errors.push('ai.pendingPlacement.x/y 必须是非负安全整数');
      }
      validatePendingTick(placement.tick, saveTick, 'ai.pendingPlacement.tick', errors);
    }
  }
  const road = value.pendingRoad;
  if (road !== null) {
    if (!isObject(road)) {
      errors.push('ai.pendingRoad 必须是对象或 null');
    } else {
      if (!isNonNegativeSafeInt(road.x) || !isNonNegativeSafeInt(road.y)) {
        errors.push('ai.pendingRoad.x/y 必须是非负安全整数');
      }
      validatePendingTick(road.tick, saveTick, 'ai.pendingRoad.tick', errors);
    }
  }
}

export function validateSave(
  value: unknown,
  options: SaveValidationOptions = {},
): SaveValidationResult {
  const errors: string[] = [];
  if (!isObject(value)) {
    return { ok: false, errors: ['存档根必须是对象'] };
  }
  if (value.schemaVersion !== SAVE_SCHEMA_VERSION) {
    errors.push(
      `存档 schema 版本不匹配：期望 ${SAVE_SCHEMA_VERSION}，实际 ${String(value.schemaVersion)}`,
    );
  }
  if (typeof value.stateHash !== 'string' || !/^[0-9a-f]{16}$/.test(value.stateHash)) {
    errors.push('stateHash 非法');
  }
  if (typeof value.contentVersion !== 'string' || value.contentVersion.length === 0) {
    errors.push('contentVersion 必须是非空字符串');
  }
  if (typeof value.mapId !== 'string' || value.mapId.length === 0) {
    errors.push('mapId 必须是非空字符串');
  }
  if (
    !Number.isInteger(value.seed) ||
    (value.seed as number) < 0 ||
    (value.seed as number) > 0xffffffff
  ) {
    errors.push('seed 必须是 uint32 整数');
  }
  if (!Number.isSafeInteger(value.tick) || (value.tick as number) < 0) {
    errors.push('tick 必须是非负安全整数');
  }
  const rng = value.rngState;
  if (
    !isObject(rng) ||
    !Number.isInteger(rng.seed) ||
    (rng.seed as number) < 0 ||
    (rng.seed as number) > 0xffffffff ||
    !Number.isInteger(rng.value) ||
    (rng.value as number) < 0 ||
    (rng.value as number) > 0xffffffff ||
    !Number.isSafeInteger(rng.draws) ||
    (rng.draws as number) < 0
  ) {
    errors.push('rngState 非法');
  }
  if (typeof value.cheatModeEnabled !== 'boolean') {
    errors.push('cheatModeEnabled 必须是布尔值');
  }
  if (!Array.isArray(value.hands) || value.hands.length === 0) {
    errors.push('hands 必须是非空阵营表');
  } else {
    const seen = new Set<string>();
    value.hands.forEach((hand, index) => {
      if (!isObject(hand)) {
        errors.push(`hands[${index}] 必须是对象`);
        return;
      }
      if (!isHandId(String(hand.id)) || seen.has(String(hand.id))) {
        errors.push(`hands[${index}].id 非法或重复`);
      }
      seen.add(String(hand.id));
      if (hand.role !== 'player' && hand.role !== 'ai') {
        errors.push(`hands[${index}].role 非法`);
      }
      if (typeof hand.isLocalPlayer !== 'boolean' || typeof hand.label !== 'string') {
        errors.push(`hands[${index}] 缺少 isLocalPlayer 或 label`);
      }
    });
    if (!seen.has(LOCAL_PLAYER_HAND_ID)) {
      errors.push('hands 缺少本地玩家阵营');
    }
  }
  const hands: Hand[] = Array.isArray(value.hands)
    ? value.hands.filter(isObject).map((hand) => ({
        id: hand.id as Hand['id'],
        role: hand.role as HandRole,
        isLocalPlayer: hand.isLocalPlayer as boolean,
        label: hand.label as string,
      }))
    : [];

  if (
    !Array.isArray(value.enabledSlots) ||
    value.enabledSlots.some((slot) => !SYSTEM_SLOTS.includes(slot as SystemSlot))
  ) {
    errors.push('enabledSlots 包含未知槽位');
  }
  if (!Array.isArray(value.stock)) {
    errors.push('stock 必须是数组');
  } else {
    const seenStock = new Set<string>();
    value.stock.forEach((entry, index) => {
      if (!isObject(entry)) {
        errors.push(`stock[${index}] 必须是对象`);
        return;
      }
      if (typeof entry.goodId !== 'string' || !isValidContentId(entry.goodId)) {
        errors.push(`stock[${index}].goodId 不是合法内容 ID`);
      }
      if (
        typeof entry.handId !== 'string' ||
        !isHandId(entry.handId) ||
        findHand(hands, entry.handId as Hand['id']) === undefined
      ) {
        errors.push(`stock[${index}].handId 未知或非法`);
      }
      if (typeof entry.handId === 'string' && typeof entry.goodId === 'string') {
        const key = `${entry.handId}|${entry.goodId}`;
        if (seenStock.has(key)) errors.push(`stock[${index}] 重复库存条目 ${key}`);
        seenStock.add(key);
      }
      const quantityValid =
        Number.isSafeInteger(entry.quantity) &&
        (entry.quantity as number) >= 0 &&
        (entry.quantity as number) <= MAX_STOCK_QUANTITY;
      if (!quantityValid) {
        errors.push(`stock[${index}].quantity 超出合法库存范围`);
      }
      if (typeof entry.locked !== 'boolean') {
        errors.push(`stock[${index}].locked 必须是布尔值`);
      } else if (entry.locked === true) {
        if (entry.lockedQuantity === undefined) {
          errors.push(`stock[${index}].lockedQuantity 锁定时必须存在`);
        } else if (
          !Number.isSafeInteger(entry.lockedQuantity) ||
          (entry.lockedQuantity as number) < 0 ||
          (quantityValid && (entry.lockedQuantity as number) > (entry.quantity as number))
        ) {
          errors.push(`stock[${index}].lockedQuantity 必须是不超过 quantity 的非负安全整数`);
        }
      } else if (entry.lockedQuantity !== undefined) {
        errors.push(`stock[${index}].lockedQuantity 未锁定时不得携带`);
      }
    });
  }
  if (!Number.isSafeInteger(value.nextEntityId) || (value.nextEntityId as number) < 1) {
    errors.push('nextEntityId 必须是正整数');
  }
  if (value.mode !== undefined) {
    validateMode(value.mode, hands, value.mapId, value.tick, errors, options.missions);
  }
  if (value.ai !== undefined) {
    validateAiState(value.ai, hands, value.tick, errors);
  }
  if (value.domain !== undefined) {
    const maxDomainId = isObject(value.domain) ? validateDomain(value.domain, hands, errors) : 0;
    if (
      Number.isSafeInteger(value.nextEntityId) &&
      (value.nextEntityId as number) >= 1 &&
      maxDomainId > 0 &&
      (value.nextEntityId as number) < maxDomainId + 1
    ) {
      errors.push(`nextEntityId 必须大于 domain 最大实体 id ${maxDomainId}`);
    }
  }
  const queue = value.commandQueue;
  if (
    !isObject(queue) ||
    !Array.isArray(queue.pending) ||
    !Number.isSafeInteger(queue.nextCommandId) ||
    (queue.nextCommandId as number) < 1
  ) {
    errors.push('commandQueue 结构非法');
  } else {
    queue.pending.forEach((command, index) => {
      validateCommand(command, hands, errors, `commandQueue.pending[${index}]`);
      if (
        isObject(value.mode) &&
        value.mode.kind === 'mission' &&
        isObject(command) &&
        command.type === 'RESIGN'
      ) {
        errors.push(`commandQueue.pending[${index}]：任务模式不允许 RESIGN 命令`);
      }
    });
  }
  if (!Array.isArray(value.events)) {
    errors.push('events 必须是数组');
  } else {
    value.events.forEach((event, index) => validateEvent(event, errors, `events[${index}]`));
  }
  const settings = value.settings;
  if (
    !isObject(settings) ||
    (settings.speed !== 0 && settings.speed !== 1 && settings.speed !== 2 && settings.speed !== 4)
  ) {
    errors.push('settings.speed 非法');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }
  const save = structuredClone(value) as unknown as SaveGame;
  return { ok: true, save };
}

export function deserialize(input: string | unknown): SaveGame {
  let parsed: unknown = input;
  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input);
    } catch (error) {
      throw new SaveValidationError([
        `JSON 解析失败：${error instanceof Error ? error.message : String(error)}`,
      ]);
    }
  }
  const result = migrateSave(parsed);
  if (!result.ok) {
    throw new SaveValidationError(result.errors);
  }
  return result.save;
}

export interface RestoreOptions {
  readonly slotRegistry?: SlotRegistry;
  /** 由内容注册表注入的已登记货物集合，保证读档后命令校验与不中断运行一致。 */
  readonly knownGoods?: readonly ContentId[];
  /** 当前运行地图与内容版本；与存档不符时拒绝读档，防止跨内容分叉。 */
  readonly mapId?: string;
  readonly contentVersion?: string;
  /** 当前内容包任务定义；提供时拒绝未知任务 ID 与不一致的任务进度。 */
  readonly missions?: readonly MissionDefinition[];
}

export function restoreSimulation(save: SaveGame, options: RestoreOptions = {}): Simulation {
  const validated = validateSave(save, {
    ...(options.missions !== undefined ? { missions: options.missions } : {}),
  });
  if (!validated.ok) {
    throw new SaveValidationError(validated.errors);
  }
  const errors: string[] = [];
  if (options.mapId !== undefined && validated.save.mapId !== options.mapId) {
    errors.push(`存档 mapId 不匹配：期望 ${options.mapId}，实际 ${validated.save.mapId}`);
  }
  if (
    options.contentVersion !== undefined &&
    validated.save.contentVersion !== options.contentVersion
  ) {
    errors.push(
      `存档 contentVersion 不匹配：期望 ${options.contentVersion}，实际 ${validated.save.contentVersion}`,
    );
  }
  if (errors.length > 0) {
    throw new SaveValidationError(errors);
  }
  assertNonNegativeInt(validated.save.tick, 'tick');
  let simulation = createSimulation({
    seed: validated.save.seed,
    mapId: validated.save.mapId,
    contentVersion: validated.save.contentVersion,
    hands: validated.save.hands,
    enabledSlots: validated.save.enabledSlots,
    ...(options.slotRegistry !== undefined ? { slotRegistry: options.slotRegistry } : {}),
    ...(options.knownGoods !== undefined ? { knownGoods: options.knownGoods } : {}),
  });
  const world: WorldState = {
    ...simulation.world,
    schemaVersion: WORLD_SCHEMA_VERSION,
    tick: validated.save.tick,
    rngState: { ...validated.save.rngState },
    cheatModeEnabled: validated.save.cheatModeEnabled,
    stock: validated.save.stock.map((entry) => ({ ...entry })),
    nextEntityId: validated.save.nextEntityId,
    ...(validated.save.domain !== undefined
      ? { domain: cloneDomainState(validated.save.domain) }
      : {}),
    ...(validated.save.mode !== undefined ? { mode: cloneModeState(validated.save.mode) } : {}),
  };
  const queue: CommandQueue = {
    pending: validated.save.commandQueue.pending.map((command) => structuredClone(command)),
    nextCommandId: validated.save.commandQueue.nextCommandId,
  };
  const audit = structuredClone(validated.save.events);
  simulation = {
    ...simulation,
    world,
    commandQueue: queue,
    events: audit.filter((event) => event.type !== 'tick_completed').slice(-MAX_EVENTS),
    audit,
    stateHash: validated.save.stateHash,
  };
  return simulation;
}

export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

function migrateV0ToV1(raw: Record<string, unknown>): Record<string, unknown> {
  return {
    ...raw,
    schemaVersion: 1,
    hands: Array.isArray(raw.hands) && raw.hands.length > 0 ? raw.hands : createDefaultHands(),
    cheatModeEnabled: raw.cheatModeEnabled === true,
    enabledSlots: Array.isArray(raw.enabledSlots) ? raw.enabledSlots : [...SYSTEM_SLOTS],
    commandQueue: raw.commandQueue ?? { pending: [], nextCommandId: 1 },
    events: raw.events ?? [],
    settings: raw.settings ?? { speed: 1 },
  };
}

/** v1 存档逐 tick 计算哈希且未保存 stateHash；迁移到 v2 时按权威字段补算一次。 */
function migrateV1ToV2(raw: Record<string, unknown>): Record<string, unknown> {
  const world = {
    schemaVersion: WORLD_SCHEMA_VERSION,
    contentVersion: raw.contentVersion,
    mapId: raw.mapId,
    seed: raw.seed,
    tick: raw.tick,
    hands: raw.hands,
    cheatModeEnabled: raw.cheatModeEnabled,
    rngState: raw.rngState,
    enabledSlots: raw.enabledSlots,
    stock: raw.stock,
    nextEntityId: raw.nextEntityId,
  };
  return { ...raw, schemaVersion: 2, stateHash: hashWorld(world) };
}

/** v2 存档无领域状态；M3 起 domain 为可选字段，迁移只升版本号，不改写既有权威哈希。 */
function migrateV2ToV3(raw: Record<string, unknown>): Record<string, unknown> {
  return { ...raw, schemaVersion: 3 };
}

/** v3 无模式/胜负状态；M7 起 mode 为可选字段，旧存档迁移后按无模式对局继续。 */
function migrateV3ToV4(raw: Record<string, unknown>): Record<string, unknown> {
  return { ...raw, schemaVersion: 4 };
}

/** v4 无 AI 指挥官反馈记忆；Issue #159 起 ai 为可选字段，旧存档迁移后由空记忆重新开始。 */
function migrateV4ToV5(raw: Record<string, unknown>): Record<string, unknown> {
  return { ...raw, schemaVersion: 5 };
}

export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  0: migrateV0ToV1,
  1: migrateV1ToV2,
  2: migrateV2ToV3,
  3: migrateV3ToV4,
  4: migrateV4ToV5,
};

/** 读档统一走版本迁移链，再执行当前版本严格校验。 */
export function migrateSave(raw: unknown): SaveValidationResult {
  if (!isObject(raw)) {
    return { ok: false, errors: ['存档根必须是对象'] };
  }
  let current: Record<string, unknown> = { ...raw };
  let version = current.schemaVersion;
  while (typeof version === 'number' && version < SAVE_SCHEMA_VERSION) {
    const migration = MIGRATIONS[version];
    if (migration === undefined) {
      return { ok: false, errors: [`缺少 schema 版本 ${version} → ${version + 1} 的迁移函数`] };
    }
    current = migration(current);
    version = current.schemaVersion;
  }
  if (version !== SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      errors: [`存档 schema 版本过高或非法：${String(version)}，当前支持 ${SAVE_SCHEMA_VERSION}`],
    };
  }
  return validateSave(current);
}
