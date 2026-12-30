import { describe, expect, it } from 'vitest';
import type { ContentId } from '../../src/contracts/ids.ts';
import {
  createRegistry,
  freeze,
  get,
  listByFamily,
  register,
  type ContentEntry,
} from '../../src/content/registry.ts';
import { validateContentPack, type ContentPack } from '../../src/content/validate.ts';

const goodsEntry = (id: ContentId): ContentEntry => ({ id, family: 'goods' });
const buildingEntry = (id: ContentId): ContentEntry => ({ id, family: 'buildings' });

describe('命名空间内容注册表', () => {
  it('按注册顺序确定性返回内容，支持按族筛选', () => {
    let registry = createRegistry();
    registry = register(registry, goodsEntry('base:wood'));
    registry = register(registry, buildingEntry('base:warehouse'));
    registry = register(registry, goodsEntry('base:stone'));
    expect(registry.order).toEqual(['base:wood', 'base:warehouse', 'base:stone']);
    expect(listByFamily(registry, 'goods').map((entry) => entry.id)).toEqual([
      'base:wood',
      'base:stone',
    ]);
    expect(get(registry, 'base:warehouse')?.family).toBe('buildings');
  });

  it('重复 ID 立即抛错，只增不覆盖', () => {
    const registry = register(createRegistry(), goodsEntry('base:wood'));
    expect(() => register(registry, buildingEntry('base:wood'))).toThrow('重复');
    expect(listByFamily(freeze(registry), 'goods')).toHaveLength(1);
    expect(() => register(freeze(registry), goodsEntry('base:stone'))).toThrow('已冻结');
  });

  it('拒绝非法命名空间 ID 与模组占用 base 保留命名空间', () => {
    expect(() => register(createRegistry(), goodsEntry('Bad:wood' as ContentId))).toThrow(
      '非法内容 ID',
    );
    const pack: ContentPack = {
      namespace: 'base',
      contentVersion: 'base-0.1.0',
      entries: [goodsEntry('base:wood'), goodsEntry('base:wood')],
      references: [
        { from: 'base:wood', family: 'goods', to: 'base:missing' },
        { from: 'base:missing', family: 'goods', to: 'base:wood' },
      ],
    };
    const failures = validateContentPack(pack);
    expect(failures.join('\n')).toContain('重复内容 ID');
    expect(failures.join('\n')).toContain('未知引用 base:missing');
    expect(failures.join('\n')).toContain('来源条目不存在');
  });

  it('Q-19=A 严格正则：本体包与模组包按自身命名空间校验，不得互相占用', () => {
    const modPack: ContentPack = {
      namespace: 'com_example_mod',
      contentVersion: 'base-0.1.0',
      entries: [goodsEntry('com_example_mod:iron_ore')],
    };
    expect(validateContentPack(modPack)).toEqual([]);
    // 本体包放入模组命名空间，以及模组包占用 base，都必须报错。
    expect(
      validateContentPack({
        namespace: 'base',
        contentVersion: 'base-0.1.0',
        entries: [goodsEntry('com_example_mod:iron_ore')],
      }).join('\n'),
    ).toContain('与内容包命名空间 base 不一致');
    expect(
      validateContentPack({
        namespace: 'com_example_mod',
        contentVersion: 'base-0.1.0',
        entries: [goodsEntry('base:wood')],
      }).join('\n'),
    ).toContain('模组不得占用保留命名空间 base');
    expect(
      validateContentPack({
        namespace: 'base',
        contentVersion: 'base-0.1.0',
        entries: [goodsEntry('mod:bad-name' as ContentId)],
      }).join('\n'),
    ).toContain('非法内容 ID');
  });
});
