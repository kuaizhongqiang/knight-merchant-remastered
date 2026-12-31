/** Application composition root: simulation, snapshot, input, storage, audio and throttle. */
import type { Command } from '../contracts/commands.ts';
import type { ContentId } from '../contracts/ids.ts';
import type { WorldSnapshot } from '../contracts/snapshot.ts';
import { createDefaultHands, LOCAL_PLAYER_HAND_ID } from '../contracts/world.ts';
import {
  createRegistryFromEntries,
  findMap,
  getContentPack,
  listByFamily,
  validateContentPack,
  type ContentPack,
  type MapDef,
} from '../content/index.ts';
import {
  advanceTicks,
  buildSnapshot,
  createClock,
  createSimulation,
  restoreSimulation,
  setClockSpeed,
  SYSTEM_SLOTS,
  type Simulation,
  type SimulationSpeed,
  type SlotRegistry,
  type StockEntry,
} from '../core/index.ts';
import { createSnapshotThrottle } from '../ui/index.ts';
import type { AudioAdapter } from './audio.ts';
import { createSilentAudioAdapter } from './audio.ts';
import {
  createGameData,
  createGameSlotRegistry,
  createInitialDomain,
  initialNextEntityId,
} from './game.ts';
import { createLocalStorageAdapter, saveSimulation, type StorageAdapter } from './storage.ts';

/** Max catch-up ticks per frame: drop backlog after background-tab resume (P1-8). */
export const MAX_CATCH_UP_TICKS = 20;

export interface BootstrapOptions {
  readonly seed?: number;
  readonly mapId?: string;
  readonly contentPack?: ContentPack;
  readonly slotRegistry?: SlotRegistry;
  readonly storage?: StorageAdapter | null;
  readonly audio?: AudioAdapter;
  readonly throttleMs?: number;
}

export interface AppController {
  readonly snapshot: () => WorldSnapshot;
  readonly speed: () => SimulationSpeed;
  readonly cheatPanelOpen: () => boolean;
  readonly saveStatus: () => string;
  readonly map: () => MapDef;
  readonly contentPack: () => ContentPack;
  readonly submit: (command: Command) => void;
  readonly cancelSelection: () => void;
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
  const contentPack = options.contentPack ?? getContentPack();
  const packErrors = validateContentPack(contentPack);
  if (packErrors.length > 0) {
    throw new Error(`Content pack validation failed: ${packErrors.join('; ')}`);
  }
  const mapId = options.mapId ?? 'versus-01';
  const map = findMap(contentPack, mapId);
  if (map === undefined) {
    throw new Error(`Content pack is missing map: ${mapId}`);
  }
  const registry = createRegistryFromEntries(contentPack.entries);
  const knownGoods = listByFamily(registry, 'goods').map((good) => good.id);
  const knownGoodsSet = new Set(knownGoods);
  const initialStock: StockEntry[] = map.startingStock
    .filter((entry) => knownGoodsSet.has(entry.goodId))
    .map((entry) => ({
      handId: entry.handId,
      goodId: entry.goodId,
      quantity: entry.quantity,
      locked: false,
    }));
  const hands = createDefaultHands();
  const gameData = createGameData(contentPack);
  const initialDomain = createInitialDomain(
    map,
    gameData,
    hands.map((hand) => hand.id),
  );
  const slotRegistry = options.slotRegistry ?? createGameSlotRegistry(gameData);

  let simulation: Simulation = createSimulation({
    seed: options.seed ?? 20261229,
    mapId: map.mapId,
    contentVersion: contentPack.contentVersion,
    hands,
    enabledSlots: [...SYSTEM_SLOTS],
    initialStock,
    knownGoods,
    domain: initialDomain,
    nextEntityId: initialNextEntityId(initialDomain),
    slotRegistry,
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

  /** Enqueue only; validation and execution happen on the clock-driven tick boundary (ADR-0004 #2). */
  function submit(command: Command): void {
    simulation = simulation.submit(command);
    currentSnapshot = buildSnapshot(simulation);
    publish(true);
  }

  return {
    snapshot: () => currentSnapshot,
    speed: () => clock.speed,
    cheatPanelOpen: () => cheatPanelOpen,
    saveStatus: () => saveStatus,
    map: () => map,
    contentPack: () => contentPack,
    submit,
    cancelSelection() {
      // Selection is presentation-only (N5); cancel never writes NOOP into the authoritative queue.
    },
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
      const result = storage?.read() ?? { status: 'missing' as const };
      if (result.status === 'missing') {
        saveStatus = 'ui.hud.save_status_missing';
        notify();
        return;
      }
      if (result.status === 'invalid') {
        saveStatus = 'ui.hud.save_status_invalid';
        notify();
        return;
      }
      try {
        // Build the next snapshot before replacing the active simulation so corrupt saves never break the loop.
        const restored = restoreSimulation(result.save, {
          ...(slotRegistry !== undefined ? { slotRegistry } : {}),
          knownGoods,
          mapId: map.mapId,
          contentVersion: contentPack.contentVersion,
        });
        const nextSnapshot = buildSnapshot(restored);
        simulation = restored;
        clock = setClockSpeed(clock, result.save.settings.speed);
        currentSnapshot = nextSnapshot;
        throttle.reset();
        saveStatus = 'ui.hud.save_status_loaded';
        publish(true);
      } catch {
        saveStatus = 'ui.hud.save_status_invalid';
        notify();
      }
    },
    advance(elapsedMs) {
      const result = advanceTicks(clock, elapsedMs);
      const capped = result.ticks > MAX_CATCH_UP_TICKS;
      clock = capped ? { speed: result.clock.speed, accumulatorMs: 0 } : result.clock;
      const ticks = capped ? MAX_CATCH_UP_TICKS : result.ticks;
      if (ticks <= 0) return false;
      for (let index = 0; index < ticks; index += 1) {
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
