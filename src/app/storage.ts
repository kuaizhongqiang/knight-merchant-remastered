/** Save adapter: only core public entry for serialization; invalid saves never break the session. */
import {
  deserialize,
  serialize,
  type SaveGame,
  type SaveSettings,
  type Simulation,
} from '../core/index.ts';

export const DEFAULT_SAVE_KEY = 'kmr.save.v1';

export interface StorageAdapter {
  load(): SaveGame | null;
  save(save: SaveGame): void;
  clear(): void;
}

export function createStorageAdapter(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>,
  key: string = DEFAULT_SAVE_KEY,
): StorageAdapter {
  return {
    load() {
      const raw = storage.getItem(key);
      if (raw === null) return null;
      try {
        return deserialize(raw);
      } catch {
        return null;
      }
    },
    save(save) {
      storage.setItem(key, JSON.stringify(save));
    },
    clear() {
      storage.removeItem(key);
    },
  };
}

export function createLocalStorageAdapter(key: string = DEFAULT_SAVE_KEY): StorageAdapter | null {
  try {
    if (typeof globalThis.localStorage === 'undefined') return null;
    return createStorageAdapter(globalThis.localStorage, key);
  } catch {
    return null;
  }
}

export function createMemoryStorageAdapter(key: string = DEFAULT_SAVE_KEY): StorageAdapter {
  const map = new Map<string, string>();
  return createStorageAdapter(
    {
      getItem: (name) => map.get(name) ?? null,
      setItem: (name, value) => {
        map.set(name, value);
      },
      removeItem: (name) => {
        map.delete(name);
      },
    },
    key,
  );
}

export function saveSimulation(
  simulation: Simulation,
  adapter: StorageAdapter,
  settings: SaveSettings = { speed: 1 },
): void {
  adapter.save(serialize(simulation, settings));
}
