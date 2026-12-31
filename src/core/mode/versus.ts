/** 对战模式初始化（M7-04）：挂载模式状态并按稳定 HandId 保留双方开局归属。 */

import type { Hand } from '../../contracts/world.ts';
import { createDefaultHands } from '../../contracts/world.ts';
import type { DomainState } from '../domain.ts';
import type { StockEntry, WorldState } from '../systems/slots.ts';
import { createModeState, type GameModeState } from './game-mode.ts';

export const VERSUS_MODE_ID = 'versus-01';

export interface VersusInitialInput {
  readonly mapId: string;
  readonly hands?: readonly Hand[];
  readonly stock?: readonly StockEntry[];
  readonly domain?: DomainState;
}

export function createVersusModeState(mapId: string = VERSUS_MODE_ID): GameModeState {
  return createModeState('versus', VERSUS_MODE_ID, mapId);
}

export function versusHands(): readonly Hand[] {
  return createDefaultHands();
}

/** 为既有世界状态补齐对战模式；不会覆盖已存在的模式状态（读档/重开确定性）。 */
export function withVersusMode(world: WorldState, mapId: string = world.mapId): WorldState {
  if (world.mode !== undefined) return world;
  return { ...world, mode: createVersusModeState(mapId) };
}
