/** Application composition root: simulation, snapshot, input, storage, audio and throttle. */
import type { Command } from '../contracts/commands.ts';
import type { ContentId } from '../contracts/ids.ts';
import type { MissionDefinition } from '../contracts/mission.ts';
import type { WorldSnapshot } from '../contracts/snapshot.ts';
import { AI_HAND_ID, createDefaultHands, LOCAL_PLAYER_HAND_ID } from '../contracts/world.ts';
import {
  createRegistryFromEntries,
  findMap,
  getContentPack,
  listByFamily,
  validateContentPack,
  type ContentPack,
  type MapDef,
  type MissionDef,
} from '../content/index.ts';
import {
  advanceTicks,
  buildSnapshot,
  createAiCommander,
  createClock,
  createMissionModeState,
  createModeState,
  createSimulation,
  isMilitaryRole,
  isVisibleTo,
  MAX_STOCK_QUANTITY,
  restartSimulation,
  restoreSimulation,
  setClockSpeed,
  SYSTEM_SLOTS,
  type AiCommander,
  type AiCommanderSavedState,
  type GameModeKind,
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
export const DEFAULT_SEED = 20261229;
export const DEFAULT_MISSION_ID = 'tutorial-01';

export interface BootstrapOptions {
  readonly seed?: number;
  readonly mapId?: string;
  readonly contentPack?: ContentPack;
  readonly slotRegistry?: SlotRegistry;
  readonly storage?: StorageAdapter | null;
  readonly audio?: AudioAdapter;
  readonly throttleMs?: number;
  readonly mode?: GameModeKind;
  readonly missionId?: string;
  readonly aiEnabled?: boolean;
}

export interface AppController {
  readonly snapshot: () => WorldSnapshot;
  readonly speed: () => SimulationSpeed;
  readonly cheatPanelOpen: () => boolean;
  readonly saveStatus: () => string;
  readonly map: () => MapDef;
  readonly contentPack: () => ContentPack;
  readonly mode: () => GameModeKind;
  readonly mission: () => MissionDefinition | null;
  readonly submit: (command: Command) => void;
  readonly cancelSelection: () => void;
  readonly setSpeed: (speed: SimulationSpeed) => void;
  readonly toggleCheatPanel: () => void;
  readonly toggleCheatMode: (enabled: boolean) => void;
  readonly applyCheatStock: (goodId: string, quantity: number) => void;
  readonly adjustCheatStock: (goodId: string, delta: number) => void;
  readonly lockCheatStock: (goodId: string, locked: boolean) => void;
  readonly toggleCheatStockLock: (goodId: string) => void;
  readonly completeCheatTick: () => void;
  readonly placeRoad: (x: number, y: number) => void;
  readonly placeBuilding: (buildingId: string, x: number, y: number) => void;
  readonly recruitUnit: (unitId: string) => void;
  readonly formSquad: () => void;
  readonly orderAttack: () => void;
  readonly resign: () => void;
  readonly restart: () => void;
  readonly setMode: (mode: GameModeKind) => void;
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
  const foundMap = findMap(contentPack, mapId);
  if (foundMap === undefined) {
    throw new Error(`Content pack is missing map: ${mapId}`);
  }
  const map: MapDef = foundMap;
  const registry = createRegistryFromEntries(contentPack.entries);
  const knownGoods = listByFamily(registry, 'goods').map((good) => good.id);
  const knownGoodsSet = new Set(knownGoods);
  const missionEntries = listByFamily<MissionDef>(registry, 'missions');
  const defaultMission: MissionDefinition | undefined =
    missionEntries.find(
      (mission) => mission.missionId === (options.missionId ?? DEFAULT_MISSION_ID),
    ) ?? missionEntries.find((mission) => mission.mapId === mapId);
  let currentMode: GameModeKind = options.mode ?? 'versus';
  if (currentMode === 'mission' && defaultMission === undefined) {
    throw new Error(`Content pack is missing mission: ${options.missionId ?? DEFAULT_MISSION_ID}`);
  }
  let currentMission: MissionDefinition | null =
    currentMode === 'mission' ? (defaultMission ?? null) : null;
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
  const seed = options.seed ?? DEFAULT_SEED;

  function createInitial(mode: GameModeKind, mission: MissionDefinition | null): Simulation {
    const modeState =
      mode === 'mission' && mission !== null
        ? createMissionModeState(mission, map.mapId)
        : createModeState('versus', 'versus-01', map.mapId);
    return createSimulation({
      seed,
      mapId: map.mapId,
      contentVersion: contentPack.contentVersion,
      hands,
      enabledSlots: [...SYSTEM_SLOTS],
      initialStock,
      knownGoods,
      domain: initialDomain,
      nextEntityId: initialNextEntityId(initialDomain),
      slotRegistry,
      mode: modeState,
    });
  }

  function createCommander(
    mode: GameModeKind,
    savedAi: AiCommanderSavedState | null = null,
  ): AiCommander | null {
    if (mode !== 'versus' || options.aiEnabled === false) return null;
    return createAiCommander(AI_HAND_ID, gameData, savedAi);
  }

  let simulation: Simulation = createInitial(currentMode, currentMission);
  let aiCommander: AiCommander | null = createCommander(currentMode);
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

  function nextCommandId(): number {
    return simulation.commandQueue.nextCommandId;
  }

  function runAi(): void {
    if (aiCommander === null) return;
    if (simulation.world.mode?.victory.finished === true) return;
    const commands = aiCommander.decide(simulation.world, nextCommandId());
    for (const command of commands) {
      simulation = simulation.submit(command);
    }
  }

  /** Local authoritative stock plus queued cheat commands, used as the base for relative edits. */
  function projectedCheatStock(goodId: string): { quantity: number; locked: boolean } {
    const entry = simulation.world.stock.find(
      (item) => item.handId === LOCAL_PLAYER_HAND_ID && item.goodId === goodId,
    );
    let quantity = entry?.quantity ?? 0;
    let locked = entry?.locked ?? false;
    for (const command of simulation.commandQueue.pending) {
      if (command.handId !== LOCAL_PLAYER_HAND_ID) continue;
      if (
        command.type === 'CHEAT_SET_STOCK' &&
        command.payload.targetHandId === LOCAL_PLAYER_HAND_ID &&
        command.payload.goodId === goodId
      ) {
        quantity = command.payload.quantity;
      } else if (
        command.type === 'CHEAT_LOCK_STOCK' &&
        command.payload.targetHandId === LOCAL_PLAYER_HAND_ID &&
        command.payload.goodId === goodId
      ) {
        locked = command.payload.locked;
      }
    }
    return { quantity, locked };
  }

  function resetToInitial(): void {
    simulation = restartSimulation(() => createInitial(currentMode, currentMission));
    aiCommander = createCommander(currentMode);
    clock = createClock(1);
    currentSnapshot = buildSnapshot(simulation);
    saveStatus = '';
    throttle.reset();
    publish(true);
  }

  return {
    snapshot: () => currentSnapshot,
    speed: () => clock.speed,
    cheatPanelOpen: () => cheatPanelOpen,
    saveStatus: () => saveStatus,
    map: () => map,
    contentPack: () => contentPack,
    mode: () => currentMode,
    mission: () => currentMission,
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
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'SYSTEM_SET_CHEAT_MODE',
        payload: { enabled },
      });
    },
    applyCheatStock(goodId, quantity) {
      submit({
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'CHEAT_SET_STOCK',
        payload: { targetHandId: LOCAL_PLAYER_HAND_ID, goodId: goodId as ContentId, quantity },
      });
    },
    adjustCheatStock(goodId, delta) {
      if (!Number.isSafeInteger(delta)) return;
      const current = projectedCheatStock(goodId).quantity;
      const next = Math.max(0, Math.min(MAX_STOCK_QUANTITY, current + delta));
      submit({
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'CHEAT_SET_STOCK',
        payload: {
          targetHandId: LOCAL_PLAYER_HAND_ID,
          goodId: goodId as ContentId,
          quantity: next,
        },
      });
    },
    lockCheatStock(goodId, locked) {
      submit({
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'CHEAT_LOCK_STOCK',
        payload: {
          targetHandId: LOCAL_PLAYER_HAND_ID,
          goodId: goodId as ContentId,
          locked,
        },
      });
    },
    toggleCheatStockLock(goodId) {
      const locked = !projectedCheatStock(goodId).locked;
      submit({
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'CHEAT_LOCK_STOCK',
        payload: {
          targetHandId: LOCAL_PLAYER_HAND_ID,
          goodId: goodId as ContentId,
          locked,
        },
      });
    },
    completeCheatTick() {
      submit({
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'CHEAT_COMPLETE_TICK',
        payload: { targetHandId: LOCAL_PLAYER_HAND_ID },
      });
    },
    placeRoad(x, y) {
      submit({
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'PLACE_ROAD',
        payload: { x, y },
      });
    },
    placeBuilding(buildingId, x, y) {
      submit({
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'PLACE_BUILDING',
        payload: { buildingId: buildingId as ContentId, x, y },
      });
    },
    recruitUnit(unitId) {
      const role = gameData.units.get(unitId as ContentId)?.role;
      if (isMilitaryRole(role)) {
        // Military units use barracks training (#163): select the barracks target unit.
        const barracks = (simulation.world.domain?.buildings ?? [])
          .filter(
            (building) =>
              building.handId === LOCAL_PLAYER_HAND_ID &&
              building.status === 'complete' &&
              gameData.buildings.get(building.buildingId)?.role === 'barracks',
          )
          .sort((left, right) => left.id - right.id)[0];
        if (barracks === undefined) return;
        submit({
          commandId: nextCommandId(),
          handId: LOCAL_PLAYER_HAND_ID,
          type: 'SET_BARRACKS_UNIT',
          payload: { barracksEntityId: barracks.id, unitId: unitId as ContentId },
        });
        return;
      }
      const school = (simulation.world.domain?.buildings ?? [])
        .filter(
          (building) =>
            building.handId === LOCAL_PLAYER_HAND_ID &&
            building.status === 'complete' &&
            gameData.buildings.get(building.buildingId)?.role === 'school',
        )
        .sort((left, right) => left.id - right.id)[0];
      if (school === undefined) return;
      submit({
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'RECRUIT',
        payload: { schoolEntityId: school.id, unitId: unitId as ContentId },
      });
    },
    formSquad() {
      const domain = simulation.world.domain;
      if (domain === undefined) return;
      const inSquad = new Set(domain.squads.flatMap((squad) => squad.unitIds));
      const unitIds = domain.units
        .filter((unit) => {
          if (
            unit.handId !== LOCAL_PLAYER_HAND_ID ||
            unit.status === 'dead' ||
            inSquad.has(unit.id)
          )
            return false;
          const role = gameData.units.get(unit.unitId)?.role;
          return isMilitaryRole(role);
        })
        .map((unit) => unit.id)
        .sort((left, right) => left - right);
      if (unitIds.length === 0) return;
      submit({
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'FORM_SQUAD',
        payload: { unitIds, formation: 'wedge' },
      });
    },
    orderAttack() {
      const domain = simulation.world.domain;
      if (domain === undefined) return;
      const ownSquad = domain.squads
        .filter(
          (squad) =>
            squad.handId === LOCAL_PLAYER_HAND_ID &&
            squad.targetSquadId === null &&
            squad.unitIds.some((unitId) => {
              const unit = domain.units.find((item) => item.id === unitId);
              return unit !== undefined && unit.status !== 'dead';
            }),
        )
        .sort((left, right) => left.id - right.id)[0];
      if (ownSquad === undefined) return;
      const target = domain.squads
        .filter(
          (squad) =>
            squad.handId !== LOCAL_PLAYER_HAND_ID &&
            isVisibleTo(domain.map, LOCAL_PLAYER_HAND_ID, squad.x, squad.y) &&
            squad.unitIds.some((unitId) => {
              const unit = domain.units.find((item) => item.id === unitId);
              return unit !== undefined && unit.status !== 'dead';
            }),
        )
        .sort((left, right) => left.id - right.id)[0];
      if (target === undefined) return;
      submit({
        commandId: nextCommandId(),
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'ORDER_ATTACK',
        payload: { squadId: ownSquad.id, targetSquadId: target.id },
      });
    },
    resign() {
      submit({ commandId: nextCommandId(), handId: LOCAL_PLAYER_HAND_ID, type: 'RESIGN' });
    },
    restart() {
      resetToInitial();
    },
    setMode(mode) {
      if (mode === 'mission' && defaultMission === undefined) return;
      currentMode = mode;
      currentMission = mode === 'mission' ? (defaultMission ?? null) : null;
      resetToInitial();
    },
    save() {
      if (storage === null) {
        saveStatus = 'ui.hud.save_status_missing';
        notify();
        return;
      }
      const aiMemory = aiCommander === null ? null : aiCommander.snapshotMemory();
      saveSimulation(simulation, storage, { speed: clock.speed }, aiMemory);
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
          missions: missionEntries,
        });
        const nextSnapshot = buildSnapshot(restored);
        simulation = restored;
        const savedMode = restored.world.mode?.kind;
        if (savedMode !== undefined) {
          currentMode = savedMode;
          currentMission =
            savedMode === 'mission'
              ? (missionEntries.find(
                  (mission) => mission.missionId === restored.world.mode?.modeId,
                ) ??
                defaultMission ??
                null)
              : null;
          aiCommander = createCommander(currentMode, result.save.ai ?? null);
        } else {
          aiCommander = createCommander(currentMode);
        }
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
      if (simulation.world.mode?.victory.finished === true) {
        // Frozen after match end: accumulate only rejection feedback, never advance ticks.
        simulation = simulation.step();
        const previous = currentSnapshot;
        currentSnapshot = buildSnapshot(simulation);
        const forceDirty = currentSnapshot.alerts.length !== previous.alerts.length;
        return publish(forceDirty);
      }
      for (let index = 0; index < ticks; index += 1) {
        simulation = simulation.step();
        if (simulation.world.mode?.victory.finished === true) break;
        runAi();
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
