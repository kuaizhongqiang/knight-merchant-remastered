/** AI 攻击目标评分（原创整数评分，确定性打破平局）。 */

import type { AiObservation, ObservedEnemySquad } from './observation.ts';

export function distanceBetween(
  left: { readonly x: number; readonly y: number },
  right: { readonly x: number; readonly y: number },
): number {
  return Math.abs(left.x - right.x) + Math.abs(left.y - right.y);
}

/**
 * 评分原则：可见成员越多越优先削减其战力；士气越低越容易击溃；距离越近越优先。
 * 仅使用观察信息，不读取迷雾中的隐藏数据。
 */
export function scoreAttackTarget(
  observation: AiObservation,
  ownSquad: { readonly x: number; readonly y: number },
  target: ObservedEnemySquad,
): number {
  void observation;
  if (target.visibleUnitCount <= 0) return -1000;
  const distance = distanceBetween(ownSquad, target);
  return (
    target.visibleUnitCount * 20 +
    Math.max(0, 100 - target.morale) +
    // 阵型加成：线列偏防守，优先级略降。
    (target.formation === 'line' ? 2 : 0) -
    distance
  );
}

export function rankAttackTargets(
  observation: AiObservation,
  ownSquad: { readonly x: number; readonly y: number },
  targets: readonly ObservedEnemySquad[],
): readonly ObservedEnemySquad[] {
  return [...targets]
    .filter((target) => target.visibleUnitCount > 0)
    .sort((left, right) => {
      const scoreDiff =
        scoreAttackTarget(observation, ownSquad, right) -
        scoreAttackTarget(observation, ownSquad, left);
      if (scoreDiff !== 0) return scoreDiff;
      if (left.id !== right.id) return left.id - right.id;
      return 0;
    });
}
