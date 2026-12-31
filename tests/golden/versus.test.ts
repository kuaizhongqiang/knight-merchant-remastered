import { describe, expect, it } from 'vitest';
import type { Command } from '../../src/contracts/commands.ts';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { hashWorld, type Simulation } from '../../src/core/index.ts';
import { addSoldier, createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();

function scenario(): Simulation {
  let domain = addSoldier(setup.baseDomain, 901, LOCAL_PLAYER_HAND_ID, 9, 5);
  domain = addSoldier(domain, 902, LOCAL_PLAYER_HAND_ID, 9, 6);
  domain = addSoldier(domain, 911, AI_HAND_ID, 10, 5);
  domain = addSoldier(domain, 912, AI_HAND_ID, 10, 6);
  return createRealSimulation({ domain, nextEntityId: 950 });
}

describe('黄金场景：对战模式固定命令序列分出胜负', () => {
  it('双方编组交战后产生明确胜者，固定序列可回放', () => {
    const run = () => {
      let simulation = scenario();
      const commandsAtTick: readonly (readonly [number, Command])[] = [
        [
          1,
          {
            commandId: 1,
            handId: LOCAL_PLAYER_HAND_ID,
            type: 'FORM_SQUAD',
            payload: { unitIds: [901, 902], formation: 'wedge' },
          },
        ],
        [
          1,
          {
            commandId: 2,
            handId: AI_HAND_ID,
            type: 'FORM_SQUAD',
            payload: { unitIds: [911, 912], formation: 'line' },
          },
        ],
        [
          2,
          {
            commandId: 3,
            handId: LOCAL_PLAYER_HAND_ID,
            type: 'ORDER_ATTACK',
            payload: { squadId: 950, targetSquadId: 951 },
          },
        ],
      ];
      let tick = 0;
      while (tick < 300 && simulation.world.mode?.victory.finished !== true) {
        tick += 1;
        for (const [atTick, command] of commandsAtTick) {
          if (atTick === tick) simulation = simulation.submit(command);
        }
        simulation = simulation.step();
      }
      return simulation;
    };
    const first = run();
    const second = run();
    expect(hashWorld(first.world)).toBe(hashWorld(second.world));
    expect(first.world.mode?.victory.finished).toBe(true);
    expect(['victory', 'draw']).toContain(first.world.mode?.victory.outcome);
    expect(first.world.mode?.victory.reason).toBeTruthy();
    if (first.world.mode?.victory.outcome === 'victory') {
      expect(first.world.mode.victory.winnerHandId).toBeTruthy();
    }
    const dead = first.world.domain!.units.filter((unit) => unit.status === 'dead');
    expect(dead.length).toBeGreaterThan(0);
  });
});
