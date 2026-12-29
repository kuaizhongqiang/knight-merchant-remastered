/** Application composition root: simulation, snapshot, input, storage, audio and throttle. */
import type { Command } from '../contracts/commands.ts';
import type { ContentId } from '../contracts/ids.ts';
import type { WorldSnapshot } from '../contracts/snapshot.ts';
import { LOCAL_PLAYER_HAND_ID } from '../contracts/world.ts';
import {
  advanceTicks,
  buildSnapshot,
  createClock,
  createSimulation,
  restoreSimulation,
  setClockSpeed,
  type Simulation,
  type SimulationSpeed,
} from '../core/index.ts';
import { createSnapshotThrottle } from '../ui/index.ts';
import type { AudioAdapter } from './audio.ts';
import { createSilentAudioAdapter } from './audio.ts';
import { createLocalStorageAdapter, saveSimulation, type StorageAdapter } from './storage.ts';

export interface BootstrapOptions {
  readonly seed?: number;
  readonly mapId?: string;
  readonly storage?: StorageAdapter | null;
  readonly audio?: AudioAdapter;
  readonly throttleMs?: number;
}

export interface AppController {
  readonly snapshot: () => WorldSnapshot;
  readonly speed: () => SimulationSpeed;
  readonly cheatPanelOpen: () => boolean;
  readonly saveStatus: () => string;
  readonly submit: (command: Command) => void;
  readonly setSpeed: (speed: SimulationSpeed) => void;
  readonly toggleCheatPanel: () => void;
  readonly toggleCheatMode: (enabled: boolean) => void;
  readonly applyCheatStock: (goodId: string, quantity: number) => void;
  readonly save: () => void;
  readonly load: () => void;
  readonly advance: (elapsedMs: number) => boolean;
  readonly subscribe: (listener: () => void) => () => void;
  readonly dispose: () => void;
}

export function createBootstrap(options: BootstrapOptions = {}): AppController {
  let simulation: Simulation = createSimulation({
    seed: options.seed ?? 20261229,
    mapId: options.mapId ?? 'versus-01',
    enabledSlots: ['command_validation'],
    initialStock: [
      { handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 20, locked: false },
    ],
  });
  let clock = createClock(1);
  let currentSnapshot = buildSnapshot(simulation);
  let cheatPanelOpen = false;
  let saveStatus = '';
  const storage: StorageAdapter | null =
    options.storage === undefined ? createLocalStorageAdapter() : options.storage;
  const audio = options.audio ?? createSilentAudioAdapter();
  const throttle = createSnapshotThrottle<WorldSnapshot>(options.throttleMs ?? 100);
  const listeners = new Set<() => void>();

  function notify(): void {
    for (const listener of listeners) listener();
  }

  function publish(forceDirty = false): boolean {
    const changed = throttle.submit(currentSnapshot, performance.now(), forceDirty);
    if (changed) notify();
    return changed;
  }

  function submit(command: Command): void {
    simulation = simulation.submit(command).step();
    currentSnapshot = buildSnapshot(simulation);
    publish(true);
  }

  return {
    snapshot: () => currentSnapshot,
    speed: () => clock.speed,
    cheatPanelOpen: () => cheatPanelOpen,
    saveStatus: () => saveStatus,
    submit,
    setSpeed(speed) {
      clock = setClockSpeed(clock, speed);
      audio.play('ui.speed');
      notify();
    },
    toggleCheatPanel() {
      cheatPanelOpen = !cheatPanelOpen;
      notify();
    },
    toggleCheatMode(enabled) {
      submit({
        commandId: simulation.commandQueue.nextCommandId,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'SYSTEM_SET_CHEAT_MODE',
        payload: { enabled },
      });
    },
    applyCheatStock(goodId, quantity) {
      submit({
        commandId: simulation.commandQueue.nextCommandId,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'CHEAT_SET_STOCK',
        payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: goodId as ContentId, quantity },
      });
    },
    save() {
      if (storage === null) {
        saveStatus = 'ui.hud.save_status_missing';
        notify();
        return;
      }
      saveSimulation(simulation, storage, { speed: clock.speed });
      saveStatus = 'ui.hud.save_status_saved';
      notify();
    },
    load() {
      const save = storage?.load() ?? null;
      if (save === null) {
        saveStatus = 'ui.hud.save_status_missing';
        notify();
        return;
      }
      simulation = restoreSimulation(save);
      clock = setClockSpeed(clock, save.settings.speed);
      currentSnapshot = buildSnapshot(simulation);
      throttle.reset();
      saveStatus = 'ui.hud.save_status_loaded';
      publish(true);
    },
    advance(elapsedMs) {
      const result = advanceTicks(clock, elapsedMs);
      clock = result.clock;
      if (result.ticks <= 0) return false;
      for (let index = 0; index < result.ticks; index += 1) {
        simulation = simulation.step();
      }
      const previous = currentSnapshot;
      currentSnapshot = buildSnapshot(simulation);
      const forceDirty = currentSnapshot.alerts.length !== previous.alerts.length;
      return publish(forceDirty);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose() {
      listeners.clear();
    },
  };
}
