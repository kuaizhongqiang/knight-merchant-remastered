/** Keyboard/mouse mapping from UX_CONTROLS section 6 (Q-09=A, rebindable). */
import type { Command } from '../contracts/commands.ts';
import type { HandId } from '../contracts/world.ts';

export type InputAction =
  | 'pan_up'
  | 'pan_down'
  | 'pan_left'
  | 'pan_right'
  | 'reset_zoom'
  | 'select'
  | 'cancel'
  | 'pause'
  | 'speed_1'
  | 'speed_2'
  | 'speed_4'
  | 'toggle_cheat_panel';

export interface KeyBindings {
  readonly pan_up: readonly string[];
  readonly pan_down: readonly string[];
  readonly pan_left: readonly string[];
  readonly pan_right: readonly string[];
  readonly reset_zoom: readonly string[];
  readonly cancel: readonly string[];
  readonly pause: readonly string[];
  readonly speed_1: readonly string[];
  readonly speed_2: readonly string[];
  readonly speed_4: readonly string[];
  readonly toggle_cheat_panel: readonly string[];
}

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  pan_up: ['ArrowUp', 'KeyW'],
  pan_down: ['ArrowDown', 'KeyS'],
  pan_left: ['ArrowLeft', 'KeyA'],
  pan_right: ['ArrowRight', 'KeyD'],
  reset_zoom: ['Home'],
  cancel: ['Escape'],
  pause: ['Space'],
  speed_1: ['Digit1'],
  speed_2: ['Digit2'],
  speed_4: ['Digit3'],
  toggle_cheat_panel: ['F10'],
};

export const ZOOM_MIN = 0.75;
export const ZOOM_MAX = 2;
export const ZOOM_DEFAULT = 1;

export function createKeyActionMap(
  bindings: KeyBindings = DEFAULT_KEY_BINDINGS,
): ReadonlyMap<string, InputAction> {
  const map = new Map<string, InputAction>();
  for (const action of Object.keys(bindings) as (keyof KeyBindings)[]) {
    for (const code of bindings[action]) {
      map.set(code, action);
    }
  }
  return map;
}

export function resolveKeyAction(
  code: string,
  bindings: KeyBindings = DEFAULT_KEY_BINDINGS,
): InputAction | null {
  return createKeyActionMap(bindings).get(code) ?? null;
}

export function resolveMouseAction(button: number): InputAction | null {
  if (button === 0) return 'select';
  if (button === 2) return 'cancel';
  return null;
}

/** Only cancel maps to an authoritative command (NOOP); pause/speed/panel are presentation actions. */
export function mapActionToCommand(
  action: InputAction,
  handId: HandId,
  commandId: number,
): Command | null {
  if (action !== 'cancel') return null;
  return { commandId, handId, type: 'NOOP' };
}
