import { describe, expect, it } from 'vitest';
import { AI_HAND_ID } from '../../src/contracts/world.ts';
import { createAiCommander, hashWorld, type Simulation } from '../../src/core/index.ts';
import { createRealSimulation, loadRealGameSetup } from '../helpers/real-game.ts';

const setup = loadRealGameSetup();
const LONG_TICKS = 20000;

function runAiLong(): Simulation {
  let simulation = createRealSimulation({ mode: 'none' });
  const commander = createAiCommander(AI_HAND_ID, setup.data);
  for (let tick = 0; tick < LONG_TICKS; tick += 1) {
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

describe('黄金场景：标准 AI 长局食物自给（Issue #152）', () => {
  it('超过初始食物耗尽时间后仍持续补产面包、单位不饿死、命令合法且可复现', () => {
    const first = runAiLong();
    const second = runAiLong();
    expect(hashWorld(first.world)).toBe(hashWorld(second.world));

    const domain = first.world.domain!;
    const buildings = domain.buildings.filter((building) => building.handId === AI_HAND_ID);
    expect(buildings.every((building) => building.status === 'complete')).toBe(true);
    expect(buildings.map((building) => building.buildingId)).toEqual(
      expect.arrayContaining(['base:farm', 'base:mill', 'base:bakery', 'base:canteen']),
    );

    const stock = (goodId: string) =>
      first.world.stock.find((entry) => entry.handId === AI_HAND_ID && entry.goodId === goodId)
        ?.quantity ?? 0;
    const canteenFood = buildings
      .filter((building) => building.buildingId === 'base:canteen')
      .reduce((sum, building) => sum + building.foodStock, 0);
    expect(stock('base:bread')).toBeGreaterThan(0);
    expect(canteenFood).toBeGreaterThan(0);
    expect(stock('base:wheat')).toBeGreaterThan(0);

    const units = domain.units.filter((unit) => unit.handId === AI_HAND_ID);
    const alive = units.filter((unit) => unit.status !== 'dead');
    const dead = units.filter((unit) => unit.status === 'dead');
    expect(alive.length).toBeGreaterThanOrEqual(20);
    expect(dead).toEqual([]);
    expect(
      first.audit.filter(
        (event) => event.type === 'command_rejected' && event.rejection.handId === AI_HAND_ID,
      ),
    ).toEqual([]);
  }, 120000);
});
