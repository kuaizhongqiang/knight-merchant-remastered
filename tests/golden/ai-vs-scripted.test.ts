import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createAiCommander, hashWorld, type Simulation } from '../../src/core/index.ts';
import { addSoldier, createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();

function buildScenario(): Simulation {
  let domain = addSoldier(setup.baseDomain, 901, LOCAL_PLAYER_HAND_ID, 16, 6);
  domain = addSoldier(domain, 902, LOCAL_PLAYER_HAND_ID, 17, 6);
  return createRealSimulation({
    domain,
    nextEntityId: 950,
    formSquads: [{ handId: LOCAL_PLAYER_HAND_ID, unitIds: [901, 902], formation: 'line' }],
  });
}

function run(ticks: number): Simulation {
  let simulation = buildScenario();
  const commander = createAiCommander(AI_HAND_ID, setup.data);
  for (let tick = 0; tick < ticks; tick += 1) {
    simulation = simulation.step();
    for (const command of commander.decide(
      simulation.world,
      simulation.commandQueue.nextCommandId,
    )) {
      simulation = simulation.submit(command);
    }
    if (simulation.world.mode?.victory.finished === true) break;
  }
  return simulation;
}

describe('黄金场景：标准 AI 对固定脚本对手取胜', () => {
  it('AI 建军后主动编组进攻并击溃可见脚本守军获胜，结果可回放', () => {
    const first = run(4000);
    const second = run(4000);
    expect(hashWorld(first.world)).toBe(hashWorld(second.world));
    expect(first.world.mode?.victory.finished).toBe(true);
    expect(first.world.mode?.victory.outcome).toBe('victory');
    expect(first.world.mode?.victory.winnerHandId).toBe(AI_HAND_ID);
    expect(first.world.mode?.victory.reason).toBe('military_elimination');
    const playerSoldiers = first.world.domain!.units.filter(
      (unit) => unit.handId === LOCAL_PLAYER_HAND_ID && unit.unitId === 'base:soldier',
    );
    expect(playerSoldiers.every((unit) => unit.status === 'dead')).toBe(true);
    const aiSoldiers = first.world.domain!.units.filter(
      (unit) =>
        unit.handId === AI_HAND_ID && unit.unitId === 'base:soldier' && unit.status !== 'dead',
    );
    expect(aiSoldiers.length).toBeGreaterThan(0);
  }, 60000);
});
