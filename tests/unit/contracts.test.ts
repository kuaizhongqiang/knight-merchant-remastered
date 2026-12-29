import { describe, expect, it } from 'vitest';
import {
  assertBaseNamespace,
  assertNonBaseNamespace,
  BASE_NAMESPACE,
  isCheatCommandType,
  isValidContentId,
  isValidNamespace,
  makeContentId,
  parseContentId,
} from '../../src/contracts/index.ts';
import {
  AI_HAND_ID,
  createDefaultHands,
  findHand,
  isHandId,
  LOCAL_PLAYER_HAND_ID,
  makeHandId,
  sortedHands,
  type HandId,
} from '../../src/contracts/world.ts';
import type { Command, DomainEvent } from '../../src/contracts/index.ts';

describe('内容 ID 契约', () => {
  it('解析合法命名空间 ID', () => {
    expect(parseContentId('base:warehouse')).toEqual({ namespace: 'base', name: 'warehouse' });
    expect(parseContentId('com_example_mod:iron_ore')).toEqual({
      namespace: 'com_example_mod',
      name: 'iron_ore',
    });
    expect(isValidContentId('base:warehouse')).toBe(true);
    expect(isValidNamespace('base')).toBe(true);
  });

  it.each([
    '',
    'warehouse',
    'base:',
    ':warehouse',
    'Base:warehouse',
    'base:Warehouse',
    'base:ware-house',
    'base:ware.house',
    'base:ware:house',
    '1base:warehouse',
  ])('拒绝非法内容 ID：%s', (value) => {
    expect(isValidContentId(value)).toBe(false);
    expect(parseContentId(value)).toBeNull();
  });

  it('构造并校验保留命名空间', () => {
    expect(makeContentId(BASE_NAMESPACE, 'warehouse')).toBe('base:warehouse');
    expect(() => assertBaseNamespace('base:warehouse')).not.toThrow();
    expect(() => assertBaseNamespace('mod:warehouse')).toThrow(RangeError);
    expect(() => assertNonBaseNamespace('mod:warehouse')).not.toThrow();
    expect(() => assertNonBaseNamespace('base:warehouse')).toThrow(RangeError);
    expect(() => makeContentId('Bad:ns', 'warehouse')).toThrow(RangeError);
    expect(() => makeContentId('base', 'BadName')).toThrow(RangeError);
  });
});

describe('HandId 与阵营归属契约', () => {
  it('提供稳定的玩家与 AI 阵营', () => {
    const hands = createDefaultHands();
    expect(hands).toHaveLength(2);
    expect(findHand(hands, LOCAL_PLAYER_HAND_ID)?.isLocalPlayer).toBe(true);
    expect(findHand(hands, AI_HAND_ID)?.role).toBe('ai');
    expect(sortedHands(hands).map((hand) => hand.id)).toEqual([AI_HAND_ID, LOCAL_PLAYER_HAND_ID]);
  });

  it('校验 HandId 格式', () => {
    expect(isHandId('hand:player')).toBe(true);
    expect(isHandId('hand:ai_2')).toBe(true);
    expect(isHandId('player')).toBe(false);
    expect(isHandId('hand:Player')).toBe(false);
    expect(makeHandId('ai_2')).toBe('hand:ai_2');
    expect(() => makeHandId('Bad')).toThrow(RangeError);
  });

  it('命令与事件类型携带发送方阵营', () => {
    const command: Command = {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID as HandId,
      type: 'SYSTEM_SET_CHEAT_MODE',
      payload: { enabled: false },
    };
    const event: DomainEvent = {
      tick: 0,
      type: 'cheat_mode_changed',
      handId: command.handId,
      enabled: false,
    };
    expect(command.handId).toBe(event.handId);
    expect(isCheatCommandType('CHEAT_SET_STOCK')).toBe(true);
    expect(isCheatCommandType('SYSTEM_SET_CHEAT_MODE')).toBe(false);
    expect(isCheatCommandType('NOOP')).toBe(false);
  });
});
