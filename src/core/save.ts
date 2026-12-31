/** 存档序列化、校验与重建（ADR-0004、ADR-0006、ADR-0008）。 */

import { isCheatCommandType, type Command } from '../contracts/commands.ts';
import type { DomainEvent } from '../contracts/events.ts';
import { isValidContentId, type ContentId } from '../contracts/ids.ts';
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

export function serialize(simulation: Simulation, settings: SaveSettings = { speed: 1 }): SaveGame {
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
      type !== 'FORM_SQUAD' &&
      type !== 'ORDER_ATTACK' &&
      !isCheatCommandType(type))
  ) {
    errors.push(`${path}.type 未知：${String(type)}`);
    return;
  }
  // NOOP 命令不带 payload；其余命令必须带完整且类型正确的 payload。
  if (type === 'NOOP') return;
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

export function validateSave(value: unknown): SaveValidationResult {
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
      if (
        !Number.isSafeInteger(entry.quantity) ||
        (entry.quantity as number) < 0 ||
        (entry.quantity as number) > MAX_STOCK_QUANTITY
      ) {
        errors.push(`stock[${index}].quantity 超出合法库存范围`);
      }
      if (typeof entry.locked !== 'boolean') {
        errors.push(`stock[${index}].locked 必须是布尔值`);
      }
    });
  }
  if (!Number.isSafeInteger(value.nextEntityId) || (value.nextEntityId as number) < 1) {
    errors.push('nextEntityId 必须是正整数');
  }
  if (value.domain !== undefined && !isObject(value.domain)) {
    errors.push('domain 必须是对象');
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
}

export function restoreSimulation(save: SaveGame, options: RestoreOptions = {}): Simulation {
  const validated = validateSave(save);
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

export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  0: migrateV0ToV1,
  1: migrateV1ToV2,
  2: migrateV2ToV3,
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
