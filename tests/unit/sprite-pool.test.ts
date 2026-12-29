import { describe, expect, it, vi } from 'vitest';
import { createSpritePool } from '../../src/render/sprite-pool.ts';

interface FakeSprite {
  readonly id: number;
  visible: boolean;
}

describe('精灵对象池', () => {
  it('释放后复用同一对象并调用重置回调', () => {
    let nextId = 0;
    const resetItem = vi.fn((item: FakeSprite) => {
      item.visible = false;
    });
    const pool = createSpritePool<FakeSprite>(
      () => ({ id: (nextId += 1), visible: false }),
      resetItem,
    );
    const first = pool.acquire();
    first.visible = true;
    expect(pool.stats).toEqual({ created: 1, active: 1, free: 0 });
    pool.release(first);
    expect(resetItem).toHaveBeenCalledTimes(1);
    expect(first.visible).toBe(false);

    const reused = pool.acquire();
    expect(reused).toBe(first);
    expect(pool.stats).toEqual({ created: 1, active: 1, free: 0 });
  });

  it('重复释放同一对象不污染空闲队列', () => {
    const pool = createSpritePool<FakeSprite>(
      () => ({ id: 1, visible: false }),
      () => {},
    );
    const sprite = pool.acquire();
    pool.release(sprite);
    pool.release(sprite);
    expect(pool.stats).toEqual({ created: 1, active: 0, free: 1 });
    expect(pool.acquire()).toBe(sprite);
    expect(pool.stats).toEqual({ created: 1, active: 1, free: 0 });
  });

  it('reset 归还全部在用例并重置状态', () => {
    const resetItem = vi.fn((item: FakeSprite) => {
      item.visible = false;
    });
    const pool = createSpritePool<FakeSprite>(() => ({ id: 0, visible: false }), resetItem);
    const a = pool.acquire();
    const b = pool.acquire();
    a.visible = true;
    b.visible = true;
    pool.reset();
    expect(a.visible).toBe(false);
    expect(b.visible).toBe(false);
    expect(resetItem).toHaveBeenCalledTimes(2);
    expect(pool.stats).toEqual({ created: 2, active: 0, free: 2 });
    expect(pool.acquire()).toBe(b);
    expect(pool.acquire()).toBe(a);
    expect(pool.stats).toEqual({ created: 2, active: 2, free: 0 });
  });
});
