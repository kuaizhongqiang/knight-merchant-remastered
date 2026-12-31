import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createAiCommander, hashWorld, type Simulation } from '../../src/core/index.ts';
import { createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();

function runAi(ticks: number): Simulation {
  let simulation = createRealSimulation();
  const commander = createAiCommander(AI_HAND_ID, setup.data);
  for (let tick = 0; tick < ticks; tick += 1) {
    simulation = simulation.step();
    for (const command of commander.decide(
      simulation.world,
      simulation.commandQueue.nextCommandId,
    )) {
      simulation = simulation.submit(command);
    }
  }
  return simulation;
}

describe('M7-02 标准难度 AI 经济与建军', () => {
  it('AI 命令全部合法且能完成基础建筑、招募与生产（固定种子确定性）', () => {
    const simulation = runAi(6000);
    const rejections = simulation.audit.filter(
      (event) => event.type === 'command_rejected' && event.rejection.handId === AI_HAND_ID,
    );
    expect(rejections).toEqual([]);

    const domain = simulation.world.domain!;
    const buildings = domain.buildings.filter((building) => building.handId === AI_HAND_ID);
    const completedIds = buildings
      .filter((building) => building.status === 'complete')
      .map((building) => building.buildingId);
    expect(completedIds).toEqual(
      expect.arrayContaining([
        'base:sawmill',
        'base:school',
        'base:canteen',
        'base:mint',
        'base:gold_mine',
        'base:smelter',
        'base:farm',
        'base:mill',
        'base:bakery',
      ]),
    );
    const units = domain.units.filter(
      (unit) => unit.handId === AI_HAND_ID && unit.status !== 'dead',
    );
    expect(units.filter((unit) => unit.unitId === 'base:carrier').length).toBeGreaterThanOrEqual(3);
    expect(units.filter((unit) => unit.unitId === 'base:miner').length).toBeGreaterThanOrEqual(2);
    expect(units.filter((unit) => unit.unitId === 'base:woodcutter').length).toBeGreaterThanOrEqual(
      2,
    );
    expect(units.filter((unit) => unit.unitId === 'base:recruit').length).toBeGreaterThanOrEqual(1);

    expect(
      domain.squads.filter((squad) => squad.handId === AI_HAND_ID).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      simulation.audit.some(
        (event) =>
          event.type === 'world_notice' &&
          event.code === 'production_complete' &&
          event.handId === AI_HAND_ID,
      ),
    ).toBe(true);
  }, 30000);

  it('相同种子重复运行得到相同状态哈希，且不影响玩家阵营状态', () => {
    const first = runAi(600);
    const second = runAi(600);
    expect(hashWorld(first.world)).toBe(hashWorld(second.world));
    expect(
      first.world.domain!.buildings.filter((building) => building.handId === LOCAL_PLAYER_HAND_ID),
    ).toHaveLength(1);
  });
});
