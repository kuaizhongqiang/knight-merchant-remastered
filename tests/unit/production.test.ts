import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import { createProductionSystem } from '../../src/core/production/production-system.ts';
import {
  productionStallReason,
  isFoodStallReason,
} from '../../src/core/production/stall-reason.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import {
  addCompleteBuilding,
  createSettlementWithUnits,
  createTestGameData,
  quantityOfWorld,
} from '../helpers/game.ts';

const data = createTestGameData();
const context = (tick: number): SystemContext => ({
  tick,
  events: [],
  acceptedCommands: [],
  rejections: [],
  drawRandom: () => 0,
});

describe('M4-01 生产链与配方执行', () => {
  it('按配方消耗输入、计时产出，缺料停工且补料恢复', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:sawmill', 5, 2, data, {
      inputStock: [{ goodId: 'base:wood', quantity: 2 }],
    });
    const buildingId = world.domain!.buildings.find((b) => b.buildingId === 'base:sawmill')!.id;
    const plankBefore = quantityOfWorld(world, 'base:plank');
    const system = createProductionSystem(data);
    for (let tick = 1; tick <= 12; tick += 1) {
      world = system.handleTick(world, context(tick));
    }
    expect(quantityOfWorld(world, 'base:plank')).toBe(plankBefore + 1);
    const sawmill = () => world.domain!.buildings.find((b) => b.id === buildingId)!;
    expect(sawmill().inputStock).toEqual([]);

    // 第二件把剩余原料用完并产出到仓库；再过 12 tick 后缺料停工
    for (let tick = 13; tick <= 30; tick += 1) {
      world = system.handleTick(world, context(tick));
    }
    expect(quantityOfWorld(world, 'base:plank')).toBe(plankBefore + 2);
    expect(sawmill().inputStock).toEqual([]);
    expect(sawmill().stallReason).toBe('no_input');

    // 恢复补料后继续生产
    world = {
      ...world,
      domain: {
        ...world.domain!,
        buildings: world.domain!.buildings.map((b) =>
          b.id === buildingId ? { ...b, inputStock: [{ goodId: 'base:wood', quantity: 1 }] } : b,
        ),
      },
    };
    for (let tick = 31; tick <= 44; tick += 1) {
      world = system.handleTick(world, context(tick));
    }
    expect(quantityOfWorld(world, 'base:plank')).toBe(plankBefore + 3);
  });

  it('金币两步链：金矿石→铸币厂→金币货物计入仓库容量且满仓停工', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:mint', 5, 2, data, {
      inputStock: [{ goodId: 'base:gold_ore', quantity: 1 }],
    });
    const system = createProductionSystem(data);
    for (let tick = 1; tick <= 13; tick += 1) {
      world = system.handleTick(world, context(tick));
    }
    expect(quantityOfWorld(world, 'base:gold')).toBe(21);

    // 填满仓库后成品逾期无法入仓，产生 warehouse_full 且不凭空增减
    const used = world.stock
      .filter((entry) => entry.handId === LOCAL_PLAYER_HAND_ID)
      .reduce((sum, entry) => sum + entry.quantity, 0);
    const mintId = world.domain!.buildings.find((x) => x.buildingId === 'base:mint')!.id;
    world = {
      ...world,
      stock: world.stock.map((entry) =>
        entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood'
          ? { ...entry, quantity: entry.quantity + (500 - used) }
          : entry,
      ),
      domain: {
        ...world.domain!,
        buildings: world.domain!.buildings.map((b) =>
          b.id === mintId
            ? { ...b, productionProgress: 0, outputStock: [{ goodId: 'base:gold', quantity: 1 }] }
            : b,
        ),
      },
    };
    world = system.handleTick(world, context(14));
    expect(world.domain!.buildings.find((b) => b.id === mintId)?.stallReason).toBe(
      'warehouse_full',
    );
    expect(quantityOfWorld(world, 'base:gold')).toBe(21);
    expect(world.domain!.buildings.find((b) => b.id === mintId)?.outputStock).toEqual([
      { goodId: 'base:gold', quantity: 1 },
    ]);
  });

  it('S3 不产生食物相关停工原因（Q-25=A）', () => {
    for (const hasRoad of [true, false]) {
      for (const hasInputs of [true, false]) {
        for (const hasWorker of [true, false]) {
          for (const warehouseFull of [true, false]) {
            const reason = productionStallReason({ hasRoad, hasInputs, hasWorker, warehouseFull });
            expect(isFoodStallReason(reason)).toBe(false);
          }
        }
      }
    }
  });
});
