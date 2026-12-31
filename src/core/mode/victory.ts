/** 胜负判定统一接口（M7-01）：对战与任务共用结束状态写入，评估逻辑按模式分派。 */

import type { GameData } from '../data.ts';
import type { DomainState } from '../domain.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';
import { finalizeVictory, type GameModeState, type VictoryOutcome } from './game-mode.ts';

const MILITARY_ROLES: ReadonlySet<string> = new Set(['soldier', 'archer', 'knight']);

export interface VictoryEvaluation {
  readonly outcome: Exclude<VictoryOutcome, 'playing'>;
  readonly winnerHandId: WorldState['hands'][number]['id'] | null;
  readonly reason: string;
}

export type VictoryEvaluator = (world: WorldState, data: GameData) => VictoryEvaluation | null;

interface HandMilitary {
  readonly aliveUnits: number;
  readonly aliveMilitary: number;
  readonly deadMilitary: number;
}

function summarizeHand(domain: DomainState, data: GameData): Map<string, HandMilitary> {
  const byHand = new Map<
    string,
    { aliveUnits: number; aliveMilitary: number; deadMilitary: number }
  >();
  for (const unit of domain.units) {
    const role = data.units.get(unit.unitId)?.role;
    const military = role !== undefined && MILITARY_ROLES.has(role);
    const entry = byHand.get(unit.handId) ?? { aliveUnits: 0, aliveMilitary: 0, deadMilitary: 0 };
    if (unit.status === 'dead') {
      if (military) entry.deadMilitary += 1;
    } else {
      entry.aliveUnits += 1;
      if (military) entry.aliveMilitary += 1;
    }
    byHand.set(unit.handId, entry);
  }
  return byHand;
}

/**
 * 对战胜负（原创近似，P-5 待试玩核验）：
 * 1. 军事歼灭：唯一仍有存活军事单位的手，且其余各手军事单位已全灭或在战场上产生过军事伤亡/已无存活单位。
 * 2. 全面消灭：全场仅剩一个手仍有存活单位。
 * 3. 全员覆灭：所有手均无存活单位时判平局。
 * 开局双方均无军事单位时不结束，避免空场即判负。
 */
export function evaluateVersusVictory(world: WorldState, data: GameData): VictoryEvaluation | null {
  const domain = world.domain;
  if (domain === undefined) return null;
  const military = summarizeHand(domain, data);
  const hands = world.hands.map((hand) => hand.id);
  const stats = (handId: string): HandMilitary =>
    military.get(handId) ?? { aliveUnits: 0, aliveMilitary: 0, deadMilitary: 0 };

  const aliveHands = hands.filter((handId) => stats(handId).aliveUnits > 0);
  if (aliveHands.length === 0) {
    return { outcome: 'draw', winnerHandId: null, reason: 'all_eliminated' };
  }
  if (aliveHands.length === 1) {
    return { outcome: 'victory', winnerHandId: aliveHands[0]!, reason: 'elimination' };
  }

  const militaryHands = hands.filter((handId) => stats(handId).aliveMilitary > 0);
  if (militaryHands.length === 0 && hands.some((handId) => stats(handId).deadMilitary > 0)) {
    return { outcome: 'draw', winnerHandId: null, reason: 'mutual_annihilation' };
  }
  if (militaryHands.length === 1) {
    const winner = militaryHands[0]!;
    const othersDefeated = hands
      .filter((handId) => handId !== winner)
      .every((handId) => {
        const entry = stats(handId);
        return entry.aliveMilitary === 0 && (entry.deadMilitary > 0 || entry.aliveUnits === 0);
      });
    if (othersDefeated) {
      return { outcome: 'victory', winnerHandId: winner, reason: 'military_elimination' };
    }
  }
  return null;
}

/** 把评估结果写入模式状态；已结束状态保持幂等，不覆盖原结果。 */
export function applyVictory(
  world: WorldState,
  evaluation: VictoryEvaluation | null,
  tick: number,
): { readonly world: WorldState; readonly changed: boolean } {
  const mode = world.mode;
  if (mode === undefined || evaluation === null || mode.victory.finished) {
    return { world, changed: false };
  }
  const nextMode: GameModeState = finalizeVictory(mode, evaluation, tick);
  return { world: { ...world, mode: nextMode }, changed: true };
}

export function victoryNoticeCode(outcome: VictoryOutcome): string {
  if (outcome === 'victory') return 'match_victory';
  if (outcome === 'defeat') return 'match_defeat';
  if (outcome === 'draw') return 'match_draw';
  return 'match_playing';
}

export function createVictorySystem(data: GameData) {
  return {
    handleTick(world: WorldState, context: SystemContext): WorldState {
      if (world.mode === undefined || world.mode.kind !== 'versus') return world;
      if (world.mode.victory.finished) return world;
      for (const command of context.acceptedCommands) {
        if (command.type !== 'RESIGN') continue;
        const others = world.hands.filter((hand) => hand.id !== command.handId);
        const winner = others.length === 1 ? others[0]!.id : null;
        const evaluation: VictoryEvaluation = {
          outcome: others.length === 1 ? 'victory' : 'draw',
          winnerHandId: winner,
          reason: 'resign',
        };
        const applied = applyVictory(world, evaluation, context.tick);
        if (!applied.changed) return world;
        const code = victoryNoticeCode(evaluation.outcome);
        context.events.push({
          tick: context.tick,
          type: 'world_notice',
          code,
          messageKey: `alert.${code}`,
          handId: command.handId,
        });
        return applied.world;
      }
      const evaluation = evaluateVersusVictory(world, data);
      if (evaluation === null) return world;
      const applied = applyVictory(world, evaluation, context.tick);
      if (!applied.changed) return world;
      const code = victoryNoticeCode(evaluation.outcome);
      context.events.push({
        tick: context.tick,
        type: 'world_notice',
        code,
        messageKey: `alert.${code}`,
        handId: evaluation.winnerHandId ?? world.hands[0]?.id ?? 'hand:player',
      });
      return applied.world;
    },
  };
}
