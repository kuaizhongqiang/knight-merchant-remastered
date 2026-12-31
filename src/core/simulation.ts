/** 权威模拟编排：固定槽位顺序、命令队列校验、确定性 PRNG 与只读输出。 */

import type { Command } from '../contracts/commands.ts';
import type { ContentId } from '../contracts/ids.ts';
import type { DomainEvent } from '../contracts/events.ts';
import { createDefaultHands, sortedHands, type Hand } from '../contracts/world.ts';
import {
  createCommandQueue,
  enqueue,
  validateAndDrain,
  type CommandQueue,
} from './command-queue.ts';
import { cloneDomainState, type DomainState } from './domain.ts';
import { createPrng, nextUint32, type PrngState } from './prng.ts';
import { hashWorld } from './state-hash.ts';
import {
  createSlotRegistry,
  registerSystem,
  runSystemSlots,
  SYSTEM_SLOTS,
  type SlotRegistry,
  type StockEntry,
  type SystemSlot,
  type WorldState,
} from './systems/slots.ts';

/** 权威世界状态自身版本（写入 WorldState.schemaVersion 并参与哈希）。 */
export const WORLD_SCHEMA_VERSION = 1;
/** 存档格式版本（与 WorldState 解耦，便于独立迁移）。 */
export const SAVE_SCHEMA_VERSION = 2;
export const DEFAULT_CONTENT_VERSION = 'base-0.1.0';
export const MAX_EVENTS = 256;
export const MAX_AUDIT_EVENTS = 1024;
/** 全量状态哈希重算间隔（tick）：20 Hz 下约每 1.6 秒一次，存档保存最近一次哈希以保持存读档一致。 */
export const HASH_INTERVAL_TICKS = 32;

export interface SimulationConfig {
  readonly seed?: number;
  readonly mapId?: string;
  readonly contentVersion?: string;
  readonly hands?: readonly Hand[];
  readonly enabledSlots?: readonly SystemSlot[];
  readonly initialStock?: readonly StockEntry[];
  readonly slotRegistry?: SlotRegistry;
  readonly knownGoods?: readonly ContentId[];
  readonly domain?: DomainState;
  readonly nextEntityId?: number;
}

export interface Simulation {
  readonly world: WorldState;
  readonly commandQueue: CommandQueue;
  /** 面向 HUD 的领域事件（不含逐 tick 完成事件），避免高频事件挤掉告警与审计。 */
  readonly events: readonly DomainEvent[];
  /** 完整审计事件流（不含逐 tick 完成事件），与 HUD 事件缓冲分离。 */
  readonly audit: readonly DomainEvent[];
  readonly slotRegistry: SlotRegistry;
  readonly stateHash: string;
  submit(command: Command): Simulation;
  step(): Simulation;
}

function applyAcceptedCommands(
  world: WorldState,
  context: {
    readonly acceptedCommands: readonly Command[];
  },
): void {
  for (const command of context.acceptedCommands) {
    switch (command.type) {
      case 'CHEAT_SET_STOCK': {
        const index = world.stock.findIndex(
          (entry) =>
            entry.handId === command.payload.targetHandId &&
            entry.goodId === command.payload.goodId,
        );
        if (index >= 0) {
          const previous = world.stock[index]!;
          world.stock[index] = {
            ...previous,
            quantity: command.payload.quantity,
            ...(previous.locked ? { lockedQuantity: command.payload.quantity } : {}),
          };
        } else {
          world.stock.push({
            handId: command.payload.targetHandId,
            goodId: command.payload.goodId,
            quantity: command.payload.quantity,
            locked: false,
          });
        }
        world.stock.sort(compareStock);
        break;
      }
      case 'CHEAT_LOCK_STOCK': {
        const index = world.stock.findIndex(
          (entry) =>
            entry.handId === command.payload.targetHandId &&
            entry.goodId === command.payload.goodId,
        );
        if (index >= 0) {
          const previous = world.stock[index]!;
          const updated = { ...previous, locked: command.payload.locked };
          if (command.payload.locked) {
            updated.lockedQuantity = previous.quantity;
          } else {
            delete updated.lockedQuantity;
          }
          world.stock[index] = updated;
        } else {
          world.stock.push({
            handId: command.payload.targetHandId,
            goodId: command.payload.goodId,
            quantity: 0,
            locked: command.payload.locked,
            ...(command.payload.locked ? { lockedQuantity: 0 } : {}),
          });
        }
        world.stock.sort(compareStock);
        break;
      }
      default:
        break;
    }
  }
}

function deriveNextEntityId(domain: DomainState | undefined): number {
  if (domain === undefined) return 1;
  let max = 0;
  for (const building of domain.buildings) max = Math.max(max, building.id);
  for (const unit of domain.units) max = Math.max(max, unit.id);
  for (const entry of domain.recruitQueue) max = Math.max(max, entry.id);
  for (const entry of domain.trainingQueue) max = Math.max(max, entry.id);
  for (const squad of domain.squads) max = Math.max(max, squad.id);
  return max + 1;
}

export function compareStock(left: StockEntry, right: StockEntry): number {
  if (left.handId !== right.handId) return left.handId < right.handId ? -1 : 1;
  if (left.goodId !== right.goodId) return left.goodId < right.goodId ? -1 : 1;
  return 0;
}

function defaultRegistry(): SlotRegistry {
  return registerSystem(createSlotRegistry(), 'command_validation', applyAcceptedCommands);
}

/** 默认命令应用器始终保留，自定义系统只在其上追加（P1-1）。 */
function mergeRegistry(custom?: SlotRegistry): SlotRegistry {
  let registry = defaultRegistry();
  if (custom !== undefined) {
    for (const slot of SYSTEM_SLOTS) {
      for (const handler of custom.handlers[slot]) {
        // 传入已包含默认应用器的注册表（如 simulation.slotRegistry）时不重复注册。
        if (registry.handlers[slot].includes(handler)) continue;
        registry = registerSystem(registry, slot, handler);
      }
    }
  }
  return registry;
}

export function createSimulation(config: SimulationConfig = {}): Simulation {
  const seed = config.seed ?? 1;
  const prng = createPrng(seed);
  const enabledSlots = config.enabledSlots ? [...config.enabledSlots] : [...SYSTEM_SLOTS];
  const knownGoods = config.knownGoods === undefined ? undefined : new Set(config.knownGoods);
  const world: WorldState = {
    schemaVersion: WORLD_SCHEMA_VERSION,
    contentVersion: config.contentVersion ?? DEFAULT_CONTENT_VERSION,
    mapId: config.mapId ?? 'versus-01',
    seed,
    tick: 0,
    hands: sortedHands(config.hands ?? createDefaultHands()).map((hand) => ({ ...hand })),
    cheatModeEnabled: false,
    rngState: prng.getState(),
    enabledSlots,
    stock: (config.initialStock ?? []).map((entry) => ({ ...entry })).sort(compareStock),
    nextEntityId: config.nextEntityId ?? deriveNextEntityId(config.domain),
    ...(config.domain !== undefined ? { domain: cloneDomainState(config.domain) } : {}),
  };
  return {
    world,
    commandQueue: createCommandQueue(),
    events: [],
    audit: [],
    slotRegistry: mergeRegistry(config.slotRegistry),
    stateHash: hashWorld(world),
    submit(command) {
      return { ...this, commandQueue: enqueue(this.commandQueue, command) };
    },
    step() {
      const current = this.world;
      const draft: WorldState = {
        ...current,
        tick: current.tick + 1,
        hands: current.hands.map((hand) => ({ ...hand })),
        enabledSlots: [...current.enabledSlots],
        stock: current.stock.map((entry) => ({ ...entry })),
        rngState: { ...current.rngState },
        ...(current.domain !== undefined ? { domain: cloneDomainState(current.domain) } : {}),
      };
      const drain = validateAndDrain(this.commandQueue, {
        tick: draft.tick,
        hands: draft.hands,
        cheatModeEnabled: draft.cheatModeEnabled,
        ...(knownGoods !== undefined ? { knownGoods } : {}),
      });
      draft.cheatModeEnabled = drain.cheatModeEnabled;

      let rngState: PrngState = { ...draft.rngState };
      const context = {
        tick: draft.tick,
        events: [...drain.events],
        acceptedCommands: drain.accepted,
        rejections: drain.rejections,
        drawRandom(): number {
          const result = nextUint32(rngState);
          rngState = result.state;
          return result.value;
        },
      };
      runSystemSlots(this.slotRegistry, draft.enabledSlots, draft, context);
      draft.rngState = rngState;
      const stateHash = draft.tick % HASH_INTERVAL_TICKS === 0 ? hashWorld(draft) : this.stateHash;
      const events = [...this.events, ...context.events].slice(-MAX_EVENTS);
      const audit = [...this.audit, ...context.events].slice(-MAX_AUDIT_EVENTS);
      return {
        ...this,
        world: draft,
        commandQueue: drain.queue,
        events,
        audit,
        stateHash,
      };
    },
  };
}
