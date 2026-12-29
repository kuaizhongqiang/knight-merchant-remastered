/** 存档序列化、校验与重建（ADR-0004、ADR-0006、ADR-0008）。 */

import { isCheatCommandType, type Command } from '../contracts/commands.ts';
import type { DomainEvent } from '../contracts/events.ts';
import { isValidContentId } from '../contracts/ids.ts';
import {
  findHand,
  isHandId,
  LOCAL_PLAYER_HAND_ID,
  type Hand,
  type HandRole,
} from '../contracts/world.ts';
import type { CommandQueue } from './command-queue.ts';
import { assertNonNegativeInt } from './fixed.ts';
import type { PrngState } from './prng.ts';
import { createSimulation, SAVE_SCHEMA_VERSION, type Simulation } from './simulation.ts';
import {
  SYSTEM_SLOTS,
  type StockEntry,
  type SystemSlot,
  type WorldState,
} from './systems/slots.ts';
import { hashWorld } from './state-hash.ts';

export { SAVE_SCHEMA_VERSION };

export interface SaveSettings {
  readonly speed: 0 | 1 | 2 | 4;
}

export interface SaveGame {
  readonly schemaVersion: number;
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
    schemaVersion: world.schemaVersion,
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
    commandQueue: {
      pending: simulation.commandQueue.pending.map((command) => structuredClone(command)),
      nextCommandId: simulation.commandQueue.nextCommandId,
    },
    events: structuredClone([...simulation.events]),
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
    !isHandId(String(value.handId)) ||
    findHand(hands, value.handId as Hand['id']) === undefined
  ) {
    errors.push(`${path}.handId 未知或非法`);
  }
  if (!Number.isSafeInteger(value.commandId) || (value.commandId as number) < 0) {
    errors.push(`${path}.commandId 必须是非负安全整数`);
  }
  const type = String(value.type);
  if (type !== 'NOOP' && type !== 'SYSTEM_SET_CHEAT_MODE' && !isCheatCommandType(type)) {
    errors.push(`${path}.type 未知：${type}`);
    return;
  }
  if (!isObject(value.payload)) {
    errors.push(`${path}.payload 必须是对象`);
    return;
  }
  if (type === 'CHEAT_SET_STOCK' || type === 'CHEAT_LOCK_STOCK') {
    if (!isValidContentId(String(value.payload.goodId))) {
      errors.push(`${path}.payload.goodId 不是合法内容 ID`);
    }
    if (
      !isHandId(String(value.payload.targetHandId)) ||
      findHand(hands, value.payload.targetHandId as Hand['id']) === undefined
    ) {
      errors.push(`${path}.payload.targetHandId 未知或非法`);
    }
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
    !Number.isInteger(rng.value) ||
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
    value.stock.forEach((entry, index) => {
      if (!isObject(entry)) {
        errors.push(`stock[${index}] 必须是对象`);
        return;
      }
      if (!isValidContentId(String(entry.goodId))) {
        errors.push(`stock[${index}].goodId 不是合法内容 ID`);
      }
      if (
        !isHandId(String(entry.handId)) ||
        findHand(hands, entry.handId as Hand['id']) === undefined
      ) {
        errors.push(`stock[${index}].handId 未知或非法`);
      }
      if (!Number.isSafeInteger(entry.quantity) || (entry.quantity as number) < 0) {
        errors.push(`stock[${index}].quantity 必须是非负安全整数`);
      }
      if (typeof entry.locked !== 'boolean') {
        errors.push(`stock[${index}].locked 必须是布尔值`);
      }
    });
  }
  if (!Number.isSafeInteger(value.nextEntityId) || (value.nextEntityId as number) < 1) {
    errors.push('nextEntityId 必须是正整数');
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
  const result = validateSave(parsed);
  if (!result.ok) {
    throw new SaveValidationError(result.errors);
  }
  return result.save;
}

export function restoreSimulation(save: SaveGame): Simulation {
  const validated = validateSave(save);
  if (!validated.ok) {
    throw new SaveValidationError(validated.errors);
  }
  assertNonNegativeInt(validated.save.tick, 'tick');
  let simulation = createSimulation({
    seed: validated.save.seed,
    mapId: validated.save.mapId,
    contentVersion: validated.save.contentVersion,
    hands: validated.save.hands,
    enabledSlots: validated.save.enabledSlots,
  });
  const world: WorldState = {
    ...simulation.world,
    tick: validated.save.tick,
    rngState: { ...validated.save.rngState },
    cheatModeEnabled: validated.save.cheatModeEnabled,
    stock: validated.save.stock.map((entry) => ({ ...entry })),
    nextEntityId: validated.save.nextEntityId,
  };
  const queue: CommandQueue = {
    pending: validated.save.commandQueue.pending.map((command) => structuredClone(command)),
    nextCommandId: validated.save.commandQueue.nextCommandId,
  };
  simulation = {
    ...simulation,
    world,
    commandQueue: queue,
    events: structuredClone(validated.save.events),
    stateHash: hashWorld(world),
  };
  return simulation;
}
