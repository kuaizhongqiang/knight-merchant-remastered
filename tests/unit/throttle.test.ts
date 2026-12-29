import { describe, expect, it } from 'vitest';
import {
  createSnapshotThrottle,
  DEFAULT_THROTTLE_MS,
  MAX_THROTTLE_HZ,
  MIN_THROTTLE_HZ,
} from '../../src/ui/throttle.ts';

describe('快照节流', () => {
  it('默认 100ms 落在 5–10 Hz 区间', () => {
    expect(1000 / DEFAULT_THROTTLE_MS).toBeGreaterThanOrEqual(MIN_THROTTLE_HZ);
    expect(1000 / DEFAULT_THROTTLE_MS).toBeLessThanOrEqual(MAX_THROTTLE_HZ);
  });

  it('首帧立即发布，间隔内即使变化也不发布', () => {
    const throttle = createSnapshotThrottle<number>(100);
    expect(throttle.submit(1, 0)).toBe(true);
    expect(throttle.submit(1, 50)).toBe(false);
    expect(throttle.submit(1, 99)).toBe(false);
    expect(throttle.submit(1, 100)).toBe(false);
    expect(throttle.submit(2, 101)).toBe(true);
    expect(throttle.submit(2, 150)).toBe(false);
    expect(throttle.submit(3, 201)).toBe(true);
  });

  it('脏标记可在间隔内强制提前发布高优先级告警', () => {
    const throttle = createSnapshotThrottle<number>(100);
    throttle.submit(1, 0);
    expect(throttle.submit(1, 20, true)).toBe(true);
    expect(throttle.lastPublishMs).toBe(20);
  });

  it('reset 后可立即重新发布并拒绝非法间隔', () => {
    const throttle = createSnapshotThrottle<number>(100);
    throttle.submit(1, 0);
    throttle.reset();
    expect(throttle.lastPublishMs).toBeNull();
    expect(throttle.submit(1, 10)).toBe(true);
    expect(() => createSnapshotThrottle(-1)).toThrow('throttle interval');
  });
});
