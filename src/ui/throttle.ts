/** Snapshot throttle: 5-10 Hz or dirty-flag driven presentation updates. */

export const DEFAULT_THROTTLE_MS = 100;
export const MIN_THROTTLE_HZ = 5;
export const MAX_THROTTLE_HZ = 10;

export interface SnapshotThrottle<T> {
  submit(value: T, nowMs: number, forceDirty?: boolean): boolean;
  reset(): void;
  readonly lastPublishMs: number | null;
}

export function createSnapshotThrottle<T>(
  minIntervalMs: number = DEFAULT_THROTTLE_MS,
): SnapshotThrottle<T> {
  if (!Number.isFinite(minIntervalMs) || minIntervalMs < 0) {
    throw new Error('throttle interval must be a non-negative finite number');
  }
  let lastPublishMs: number | null = null;
  let lastValue: T | null = null;
  let dirty = false;

  return {
    submit(value, nowMs, forceDirty = false) {
      if (lastPublishMs === null) {
        lastPublishMs = nowMs;
        lastValue = value;
        dirty = false;
        return true;
      }
      dirty = dirty || !Object.is(lastValue, value);
      if (!forceDirty && (nowMs - lastPublishMs < minIntervalMs || !dirty)) return false;
      lastPublishMs = nowMs;
      lastValue = value;
      dirty = false;
      return true;
    },
    reset() {
      lastPublishMs = null;
      lastValue = null;
      dirty = false;
    },
    get lastPublishMs() {
      return lastPublishMs;
    },
  };
}
