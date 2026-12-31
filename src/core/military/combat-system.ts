/** 战斗系统：注册在 M1-04 固定 combat 槽位；处理编组/攻击命令并做确定性回合结算。 */

import type { GameData } from '../data.ts';
import type { DomainState, SquadState } from '../domain.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';
import { resolveAttack, combatModifiers } from './combat.ts';
import {
  applyCasualtyMorale,
  applyDamageMorale,
  recoverMorale,
  routSquad,
  shouldRout,
} from './morale.ts';
import { aliveSquadUnits, formSquad, refreshSquads, setSquadTarget } from './squad.ts';

function terrainAt(domain: DomainState, x: number, y: number): string | undefined {
  return domain.map.tiles[y * domain.map.width + x];
}

function clearSquadTarget(squad: SquadState): SquadState {
  const combatStatus = squad.combatStatus === 'routed' ? ('routed' as const) : ('idle' as const);
  return { ...squad, targetSquadId: null, combatStatus };
}

function updateSquad(squads: readonly SquadState[], next: SquadState): readonly SquadState[] {
  return squads.map((squad) => (squad.id === next.id ? next : squad));
}

export function resolveCombatRound(
  world: WorldState,
  data: GameData,
  context?: SystemContext,
): WorldState {
  const domain = world.domain;
  if (domain === undefined || domain.squads.length === 0) return world;
  let units = [...domain.units];
  let squads: readonly SquadState[] = [...domain.squads];
  const attackers = squads
    .filter((squad) => squad.targetSquadId !== null)
    .sort((left, right) => left.id - right.id);

  for (const attackerSnapshot of attackers) {
    const attacker = findSquadById(attackerSnapshot, squads);
    if (attacker.targetSquadId === null) continue;
    const target = squads.find((squad) => squad.id === attacker.targetSquadId);
    if (target === undefined || target.handId === attacker.handId) {
      squads = updateSquad(squads, clearSquadTarget(attacker));
      continue;
    }
    const attackerUnits = aliveSquadUnits({ ...domain, units }, attacker);
    const targetUnits = aliveSquadUnits({ ...domain, units }, target);
    if (attackerUnits.length === 0 || targetUnits.length === 0) {
      squads = updateSquad(squads, clearSquadTarget(attacker));
      continue;
    }
    let defenderCasualties = 0;
    let defenderDamage = 0;
    let targetIndex = 0;
    for (const attackerUnit of attackerUnits) {
      const aliveTarget = targetUnits.filter(
        (unit) => (units.find((item) => item.id === unit.id)?.status ?? 'dead') !== 'dead',
      );
      if (aliveTarget.length === 0) break;
      const defenderSnapshot = aliveTarget[targetIndex % aliveTarget.length]!;
      const defender = units.find((item) => item.id === defenderSnapshot.id)!;
      const modifiers = combatModifiers(
        attacker.formation,
        target.formation,
        terrainAt(domain, target.x, target.y),
      );
      const outcome = resolveAttack(attackerUnit, defender, data, modifiers, context?.tick);
      units = units.map((unit) => (unit.id === defender.id ? outcome.defender : unit));
      defenderDamage += outcome.damage;
      if (outcome.killed) defenderCasualties += 1;
      targetIndex += 1;
    }
    let updatedTarget = findSquadById(target, squads);
    updatedTarget = applyDamageMorale(updatedTarget, defenderDamage);
    updatedTarget = applyCasualtyMorale(updatedTarget, defenderCasualties);
    const routed = shouldRout(updatedTarget);
    if (routed) updatedTarget = routSquad(updatedTarget);
    else if (aliveSquadUnits({ ...domain, units }, updatedTarget).length > 0) {
      // 被攻击且有存活成员的小队同样进入交战中状态，供快照/渲染显示防守方状态。
      updatedTarget = { ...updatedTarget, combatStatus: 'engaged' };
    }
    squads = updateSquad(squads, updatedTarget);
    if (routed && context !== undefined) {
      context.events.push({
        tick: context.tick,
        type: 'world_notice',
        code: 'squad_routed',
        messageKey: 'alert.squad_routed',
        handId: updatedTarget.handId,
      });
    }
    if (context !== undefined) {
      context.events.push({
        tick: context.tick,
        type: 'world_notice',
        code: 'battle_resolved',
        messageKey: 'alert.battle_resolved',
        handId: attacker.handId,
      });
    }
  }
  // 无目标的小队缓慢恢复士气。
  squads = squads.map((squad) => (squad.targetSquadId === null ? recoverMorale(squad) : squad));
  const nextDomain = refreshSquads({ ...domain, units, squads });
  return { ...world, domain: nextDomain };
}

function findSquadById(squad: SquadState, squads: readonly SquadState[]): SquadState {
  return squads.find((item) => item.id === squad.id) ?? squad;
}

export function handleCombatCommands(
  world: WorldState,
  context: SystemContext,
  data: GameData,
): WorldState {
  let next = world;
  for (const command of context.acceptedCommands) {
    if (command.type === 'FORM_SQUAD') {
      const result = formSquad(
        next,
        command.handId,
        command.payload.unitIds,
        command.payload.formation,
        data,
      );
      if (result.reason !== null) {
        if (result.reason === 'cross_faction') {
          context.events.push({
            tick: context.tick,
            type: 'command_rejected',
            rejection: {
              commandId: command.commandId,
              tick: context.tick,
              handId: command.handId,
              type: command.type,
              reason: 'CROSS_FACTION',
            },
          });
        }
        context.events.push({
          tick: context.tick,
          type: 'world_notice',
          code: result.reason,
          messageKey: `alert.${result.reason}`,
          handId: command.handId,
        });
      } else {
        context.events.push({
          tick: context.tick,
          type: 'world_notice',
          code: 'squad_formed',
          messageKey: 'alert.squad_formed',
          handId: command.handId,
        });
      }
      next = result.world;
    } else if (command.type === 'ORDER_ATTACK') {
      const result = setSquadTarget(
        next,
        command.handId,
        command.payload.squadId,
        command.payload.targetSquadId,
      );
      if (result.reason !== null) {
        if (result.reason === 'cross_faction') {
          context.events.push({
            tick: context.tick,
            type: 'command_rejected',
            rejection: {
              commandId: command.commandId,
              tick: context.tick,
              handId: command.handId,
              type: command.type,
              reason: 'CROSS_FACTION',
            },
          });
        }
        context.events.push({
          tick: context.tick,
          type: 'world_notice',
          code: result.reason,
          messageKey: `alert.${result.reason}`,
          handId: command.handId,
        });
      }
      next = result.world;
    }
  }
  return next;
}

export function createCombatSystem(data: GameData) {
  return {
    handleTick(world: WorldState, context: SystemContext): WorldState {
      const afterCommands = handleCombatCommands(world, context, data);
      return resolveCombatRound(afterCommands, data, context);
    },
  };
}
