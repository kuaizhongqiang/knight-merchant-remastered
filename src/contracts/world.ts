/** 阵营表、稳定 HandId 与归属字段契约（ADR-0008）。 */

export type HandId = `hand:${string}`;
export type HandRole = 'player' | 'ai';

export const HAND_ID_PATTERN = /^hand:[a-z][a-z0-9_]*$/;
export const LOCAL_PLAYER_HAND_ID: HandId = 'hand:player';
export const AI_HAND_ID: HandId = 'hand:ai';

export interface Hand {
  readonly id: HandId;
  readonly role: HandRole;
  readonly isLocalPlayer: boolean;
  readonly label: string;
}

export interface Owned {
  readonly handId: HandId;
}

export function isHandId(value: string): value is HandId {
  return HAND_ID_PATTERN.test(value);
}

export function makeHandId(name: string): HandId {
  if (!/^[a-z][a-z0-9_]*$/.test(name)) {
    throw new RangeError(`非法阵营标识：${name}`);
  }
  return `hand:${name}`;
}

export function createDefaultHands(): readonly Hand[] {
  return [
    { id: LOCAL_PLAYER_HAND_ID, role: 'player', isLocalPlayer: true, label: '本地玩家' },
    { id: AI_HAND_ID, role: 'ai', isLocalPlayer: false, label: '标准 AI' },
  ];
}

export function findHand(hands: readonly Hand[], id: HandId): Hand | undefined {
  return hands.find((hand) => hand.id === id);
}

export function sortedHands(hands: readonly Hand[]): readonly Hand[] {
  return [...hands].sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
}
