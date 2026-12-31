/** 固定顺序系统槽位注册表（SIM-D1）：后续系统只注册槽位，不改写顺序常量。 */

import type { Command, CommandRejection } from '../../contracts/commands.ts';
import type { DomainEvent } from '../../contracts/events.ts';
import type { ContentId } from '../../contracts/ids.ts';
import type { Hand, HandId } from '../../contracts/world.ts';
import type { DomainState } from '../domain.ts';
import type { GameModeState } from '../mode/game-mode.ts';
import type { PrngState } from '../prng.ts';

export const SYSTEM_SLOTS = [
  'command_validation',
  'roads_construction',
  'production',
  'logistics',
  'movement',
  'combat',
  'victory',
] as const;

export type SystemSlot = (typeof SYSTEM_SLOTS)[number];

export interface StockEntry {
  handId: HandId;
  goodId: ContentId;
  quantity: number;
  locked: boolean;
  /** 锁定下限（Q-17b=A）：正常消耗不得低于此值；仅修改器命令可直接改。 */
  lockedQuantity?: number;
}

export interface WorldState {
  schemaVersion: number;
  contentVersion: string;
  mapId: string;
  seed: number;
  tick: number;
  hands: Hand[];
  cheatModeEnabled: boolean;
  rngState: PrngState;
  enabledSlots: SystemSlot[];
  stock: StockEntry[];
  nextEntityId: number;
  /** 由 M3 起初始化的领域状态；M1/M2 空地图场景保持 undefined 以维持既有黄金哈希。 */
  domain?: DomainState;
  /** M7 模式与胜负状态；未启用模式的对局保持 undefined 以维持既有黄金哈希。 */
  mode?: GameModeState;
}

export interface SystemContext {
  readonly tick: number;
  readonly events: DomainEvent[];
  readonly acceptedCommands: readonly Command[];
  readonly rejections: readonly CommandRejection[];
  readonly drawRandom: () => number;
}

export type SystemHandler = (world: WorldState, context: SystemContext) => void;

export interface SlotRegistry {
  readonly handlers: { readonly [slot in SystemSlot]: readonly SystemHandler[] };
}

export function createSlotRegistry(): SlotRegistry {
  return {
    handlers: {
      command_validation: [],
      roads_construction: [],
      production: [],
      logistics: [],
      movement: [],
      combat: [],
      victory: [],
    },
  };
}

export function registerSystem(
  registry: SlotRegistry,
  slot: SystemSlot,
  handler: SystemHandler,
): SlotRegistry {
  return {
    handlers: {
      ...registry.handlers,
      [slot]: [...registry.handlers[slot], handler],
    },
  };
}

export function runSystemSlots(
  registry: SlotRegistry,
  enabledSlots: readonly SystemSlot[],
  world: WorldState,
  context: SystemContext,
): void {
  for (const slot of SYSTEM_SLOTS) {
    if (!enabledSlots.includes(slot)) continue;
    for (const handler of registry.handlers[slot]) {
      handler(world, context);
    }
  }
}
