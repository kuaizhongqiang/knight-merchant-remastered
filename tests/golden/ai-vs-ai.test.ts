import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createAiCommander, hashWorld, type Simulation } from '../../src/core/index.ts';
import { addSoldier, createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();

function buildScenario(): Simulation {
  let domain = addSoldier(setup.baseDomain, 901, LOCAL_PLAYER_HAND_ID, 9, 5);
  domain = addSoldier(domain, 902, LOCAL_PLAYER_HAND_ID, 9, 6);
  domain = addSoldier(domain, 911, AI_HAND_ID, 10, 5);
  domain = addSoldier(domain, 912, AI_HAND_ID, 10, 6);
  return createRealSimulation({ domain, nextEntityId: 950 });
}

function run(ticks: number): Simulation {
  let simulation = buildScenario();
  const commanders = [
    createAiCommander(LOCAL_PLAYER_HAND_ID, setup.data),
    createAiCommander(AI_HAND_ID, setup.data),
  ];
  for (let tick = 0; tick < ticks; tick += 1) {
    simulation = simulation.step();
    for (const commander of commanders) {
      for (const command of commander.decide(
        simulation.world,
        simulation.commandQueue.nextCommandId,
      )) {
        simulation = simulation.submit(command);
      }
    }
    if (simulation.world.mode?.victory.finished === true) break;
  }
  return simulation;
}

describe('黄金场景：AI 对 AI 固定种子分出胜负或明确平局', () => {
  it('双方 AI 都会编组并交火，固定种子下结果确定且可回放', () => {
    const first = run(600);
    const second = run(600);
    expect(hashWorld(first.world)).toBe(hashWorld(second.world));
    expect(first.world.mode?.victory.finished).toBe(true);
    expect(['victory', 'draw']).toContain(first.world.mode?.victory.outcome);
    if (first.world.mode?.victory.outcome === 'victory') {
      expect([AI_HAND_ID, LOCAL_PLAYER_HAND_ID]).toContain(first.world.mode.victory.winnerHandId);
    }
    const aiUnits = first.world.domain!.units.filter(
      (unit) => unit.handId === AI_HAND_ID && unit.status !== 'dead',
    );
    expect(aiUnits.length).toBeGreaterThan(0);
  });
});
