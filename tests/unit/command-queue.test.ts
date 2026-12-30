import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import type { ContentId } from '../../src/contracts/ids.ts';
import {
  AI_HAND_ID,
  createDefaultHands,
  LOCAL_PLAYER_HAND_ID,
  type HandId,
} from '../../src/contracts/world.ts';
import {
  createCommandQueue,
  enqueue,
  reject,
  validateAndDrain,
  type CommandAuthority,
} from '../../src/core/command-queue.ts';

const hands = createDefaultHands();
const authority = (cheatModeEnabled: boolean, tick = 0): CommandAuthority => ({
  tick,
  hands,
  cheatModeEnabled,
});

const setCheat = (
  commandId: number,
  enabled: boolean,
  handId: HandId = LOCAL_PLAYER_HAND_ID,
): Command => ({
  commandId,
  handId,
  type: 'SYSTEM_SET_CHEAT_MODE',
  payload: { enabled },
});

const cheatSetStock = (
  commandId: number,
  handId: HandId = LOCAL_PLAYER_HAND_ID,
  targetHandId: HandId = LOCAL_PLAYER_HAND_ID,
): Command => ({
  commandId,
  handId,
  type: 'CHEAT_SET_STOCK',
  payload: { targetHandId, goodId: 'base:wood', quantity: 10 },
});

const noop = (commandId: number, handId: HandId = LOCAL_PLAYER_HAND_ID): Command => ({
  commandId,
  handId,
  type: 'NOOP',
});

describe('命令队列', () => {
  it('按入队顺序排空队列，非法命令只产生拒绝事件', () => {
    const queue = enqueue(
      enqueue(enqueue(createCommandQueue(), noop(1)), {
        commandId: 2,
        handId: 'hand:ghost',
        type: 'NOOP',
      }),
      noop(3),
    );
    const result = validateAndDrain(queue, authority(false));
    expect(result.accepted.map((command) => command.commandId)).toEqual([1, 3]);
    expect(result.rejections).toEqual([
      reject({ commandId: 2, handId: 'hand:ghost', type: 'NOOP' }, 0, 'UNKNOWN_HAND'),
    ]);
    expect(result.events.filter((event) => event.type === 'command_rejected')).toHaveLength(1);
    expect(result.queue.pending).toEqual([]);
  });

  it('ADR-0006 默认关闭时拒绝可作弊命令并记审计事件', () => {
    const result = validateAndDrain(
      enqueue(createCommandQueue(), cheatSetStock(1)),
      authority(false),
    );
    expect(result.accepted).toEqual([]);
    expect(result.rejections[0]?.reason).toBe('CHEAT_MODE_DISABLED');
    expect(result.events.map((event) => event.type)).toEqual([
      'command_rejected',
      'cheat_command_rejected',
    ]);
    expect(result.cheatModeEnabled).toBe(false);
  });

  it('ADR-0006 双条件：独立非作弊系统命令开启后，本地玩家可作弊命令放行并记审计', () => {
    const queue = enqueue(enqueue(createCommandQueue(), setCheat(1, true)), cheatSetStock(2));
    const result = validateAndDrain(queue, authority(false, 4));
    expect(result.cheatModeEnabled).toBe(true);
    expect(result.accepted.map((command) => command.commandId)).toEqual([1, 2]);
    expect(result.rejections).toEqual([]);
    expect(result.events.map((event) => event.type)).toEqual([
      'cheat_mode_changed',
      'cheat_command_executed',
    ]);
  });

  it('ADR-0006 系统命令不需要作弊开关且限定授权方，不自举', () => {
    const aiToggle = validateAndDrain(
      enqueue(createCommandQueue(), setCheat(1, true, AI_HAND_ID)),
      authority(false),
    );
    expect(aiToggle.cheatModeEnabled).toBe(false);
    expect(aiToggle.rejections[0]?.reason).toBe('UNAUTHORIZED');

    const directCheat = validateAndDrain(
      enqueue(createCommandQueue(), cheatSetStock(2)),
      authority(false),
    );
    expect(directCheat.cheatModeEnabled).toBe(false);
    expect(directCheat.accepted).toEqual([]);
  });

  it('ADR-0006 关闭开关后队列中残留的可作弊命令按执行时状态拒绝', () => {
    const queue = enqueue(enqueue(createCommandQueue(), setCheat(1, false)), cheatSetStock(2));
    const result = validateAndDrain(queue, authority(true));
    expect(result.accepted.map((command) => command.commandId)).toEqual([1]);
    expect(result.rejections.map((rejection) => rejection.commandId)).toEqual([2]);
    expect(result.rejections[0]?.reason).toBe('CHEAT_MODE_DISABLED');
    expect(result.cheatModeEnabled).toBe(false);
    expect(result.events.filter((event) => event.type === 'cheat_command_rejected')).toHaveLength(
      1,
    );
  });

  it('普通非法命令不因作弊开关开启而放行', () => {
    const queue = enqueue(enqueue(createCommandQueue(), setCheat(1, true)), noop(2, 'hand:ghost'));
    const result = validateAndDrain(queue, authority(false));
    expect(result.rejections).toHaveLength(1);
    expect(result.rejections[0]?.reason).toBe('UNKNOWN_HAND');
    expect(result.accepted.map((command) => command.commandId)).toEqual([1]);
  });

  it('ADR-0008 校验发送方阵营权限与跨阵营操作', () => {
    const crossFaction = validateAndDrain(
      enqueue(
        enqueue(createCommandQueue(), setCheat(1, true)),
        cheatSetStock(2, LOCAL_PLAYER_HAND_ID, AI_HAND_ID),
      ),
      authority(false),
    );
    expect(crossFaction.rejections[0]?.reason).toBe('CROSS_FACTION');

    const aiCheat = validateAndDrain(
      enqueue(createCommandQueue(), cheatSetStock(3, AI_HAND_ID, AI_HAND_ID)),
      authority(true),
    );
    expect(aiCheat.rejections[0]?.reason).toBe('UNAUTHORIZED');
  });

  it('未知命令类型、缺失 payload、超安全整数与未登记货物均产生拒绝事件而非抛异常', () => {
    const unknown = {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'UNKNOWN_CMD',
    } as unknown as Command;
    const missingPayload = {
      commandId: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
    } as unknown as Command;
    const unsafeQuantity: Command = {
      commandId: 3,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
      payload: {
        targetHandId: LOCAL_PLAYER_HAND_ID,
        goodId: 'base:wood',
        quantity: 1e16,
      },
    };
    const unknownGood: Command = {
      commandId: 4,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
      payload: {
        targetHandId: LOCAL_PLAYER_HAND_ID,
        goodId: 'base:no_such_good' as ContentId,
        quantity: 5,
      },
    };
    let queue = createCommandQueue();
    for (const command of [unknown, missingPayload, unsafeQuantity, unknownGood]) {
      queue = enqueue(queue, command);
    }
    const result = validateAndDrain(queue, {
      ...authority(true),
      knownGoods: new Set<ContentId>(['base:wood']),
    });
    expect(result.rejections.map((rejection) => rejection.reason)).toEqual([
      'UNKNOWN_COMMAND_TYPE',
      'INVALID_PAYLOAD',
      'INVALID_PAYLOAD',
      'UNKNOWN_GOOD',
    ]);
    expect(result.accepted).toEqual([]);
  });

  it('拒绝非法载荷且不修改队列外的状态', () => {
    const badGood: Command = {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'CHEAT_SET_STOCK',
      payload: {
        targetHandId: LOCAL_PLAYER_HAND_ID,
        goodId: 'bad-id' as ContentId,
        quantity: 5,
      },
    };
    const result = validateAndDrain(enqueue(createCommandQueue(), badGood), authority(true));
    expect(result.rejections[0]?.reason).toBe('INVALID_PAYLOAD');
  });
});
