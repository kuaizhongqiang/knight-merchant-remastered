import { describe, expect, it } from 'vitest';
import { AI_HAND_ID } from '../../src/contracts/world.ts';
import { createAiCommander, hashWorld, type Simulation } from '../../src/core/index.ts';
import { createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();
const AI_TICKS = 6000;

function runAiEconomy(): Simulation {
  let simulation = createRealSimulation();
  const commander = createAiCommander(AI_HAND_ID, setup.data);
  for (let tick = 0; tick < AI_TICKS; tick += 1) {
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

describe('黄金场景：AI 经济、金币链与建军', () => {
  it('固定种子下 AI 完成建筑/生产/招募与金币链（金矿采集→铸币厂→金币）并可复现', () => {
    const first = runAiEconomy();
    const second = runAiEconomy();
    expect(hashWorld(first.world)).toBe(hashWorld(second.world));

    const domain = first.world.domain!;
    const buildings = domain.buildings.filter((building) => building.handId === AI_HAND_ID);
    const allComplete = buildings.map((building) => building.buildingId);
    expect(allComplete).toEqual(
      expect.arrayContaining([
        'base:sawmill',
        'base:school',
        'base:canteen',
        'base:mint',
        'base:gold_mine',
        'base:smelter',
        'base:barracks',
        'base:farm',
        'base:mill',
        'base:bakery',
      ]),
    );
    expect(buildings.every((building) => building.status === 'complete')).toBe(true);

    const units = domain.units.filter(
      (unit) => unit.handId === AI_HAND_ID && unit.status !== 'dead',
    );
    expect(units.filter((unit) => unit.unitId === 'base:soldier').length).toBeGreaterThanOrEqual(2);

    const stock = (goodId: string) =>
      first.world.stock.find((entry) => entry.handId === AI_HAND_ID && entry.goodId === goodId)
        ?.quantity ?? 0;
    // 铸币厂（金矿石 → 金币）与锯木厂（木材 → 木板）都有实际产出。
    expect(stock('base:gold')).toBeGreaterThan(20);
    expect(
      first.audit.some(
        (event) =>
          event.type === 'world_notice' &&
          event.code === 'production_complete' &&
          event.handId === AI_HAND_ID,
      ),
    ).toBe(true);
    // 矿工采集过金矿石资源点。
    const goldNode = domain.map.resourceNodes.find(
      (node) => node.goodId === 'base:gold_ore' && node.x >= 10,
    );
    expect(goldNode!.remaining).toBeLessThan(goldNode!.max);
    // AI 只提交合法命令。
    expect(
      first.audit.filter(
        (event) => event.type === 'command_rejected' && event.rejection.handId === AI_HAND_ID,
      ),
    ).toEqual([]);
  }, 60000);
});
