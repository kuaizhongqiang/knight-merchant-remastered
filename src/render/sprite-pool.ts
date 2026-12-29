/** 精灵对象池：释放后复用，reset 归还全部在用例并重置状态。 */

export interface SpritePoolStats {
  readonly created: number;
  readonly active: number;
  readonly free: number;
}

export interface SpritePool<T> {
  acquire(): T;
  release(item: T): void;
  reset(): void;
  readonly stats: SpritePoolStats;
}

export function createSpritePool<T>(factory: () => T, resetItem: (item: T) => void): SpritePool<T> {
  const free: T[] = [];
  const active = new Set<T>();
  let created = 0;

  return {
    acquire() {
      const item =
        free.pop() ??
        (() => {
          created += 1;
          return factory();
        })();
      active.add(item);
      return item;
    },
    release(item) {
      if (!active.delete(item)) return;
      resetItem(item);
      free.push(item);
    },
    reset() {
      for (const item of active) {
        resetItem(item);
        free.push(item);
      }
      active.clear();
    },
    get stats() {
      return { created, active: active.size, free: free.length };
    },
  };
}
