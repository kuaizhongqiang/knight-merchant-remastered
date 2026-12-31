import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID, type HandId } from '../../src/contracts/world.ts';
import type { ContentId } from '../../src/contracts/ids.ts';
import { createGameSlotRegistry, createInitialDomain } from '../../src/app/game.ts';
import { createSimulation } from '../../src/core/simulation.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import {
  createRoadSystem,
  planRoad,
  removeRoad,
  startRoadConstruction,
  withCompleteRoads,
} from '../../src/core/roads/road-system.ts';
import { placeBuilding } from '../../src/core/buildings/building-system.ts';
import { validatePlacement } from '../../src/core/buildings/placement.ts';
import { assignRoadTask, advanceRoadTask } from '../../src/core/construction/road-task.ts';
import { assignBuilderTask } from '../../src/core/construction/builder-task.ts';
import { cancelConstruction } from '../../src/core/construction/construction-system.ts';
import { deliverMaterials } from '../../src/core/construction/material-reservation.ts';
import { recruit } from '../../src/core/population/school.ts';
import { advanceRecruitQueue } from '../../src/core/population/recruit-queue.ts';
import { advanceHunger } from '../../src/core/population/hunger.ts';
import { starveUnit } from '../../src/core/population/starvation.ts';
import {
  createReservation,
  checkReservationInvariants,
} from '../../src/core/logistics/reservation.ts';
import { advanceHaulTask, assignHaulTask } from '../../src/core/logistics/haul-task.ts';
import {
  dispatchHaulTo,
  createTransportSystem,
} from '../../src/core/logistics/transport-system.ts';
import { formSquad, setSquadTarget } from '../../src/core/military/squad.ts';
import { resolveCombatRound } from '../../src/core/military/combat-system.ts';
import { consumeEquipment, equipmentAvailable } from '../../src/core/military/equipment.ts';
import { createGatherSystem } from '../../src/core/production/gather-system.ts';
import { advanceRecipe } from '../../src/core/production/recipe-runner.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { SATIETY_MAX_TICKS } from '../../src/core/units/movement.ts';
import { validateContentPack, type ContentPack } from '../../src/content/validate.ts';
import {
  addCompleteBuilding,
  createGatherWorld,
  createSettlementWithUnits,
  createTestGameData,
  quantityOfWorld,
  TEST_GOODS,
} from '../helpers/game.ts';
import type { RecipeInfo } from '../../src/core/data.ts';

const data = createTestGameData();

function context(tick = 1): SystemContext & { events: SystemContext['events'] } {
  return {
    tick,
    events: [],
    acceptedCommands: [],
    rejections: [],
    drawRandom: () => 0,
  };
}

describe('Issue #129 组合根自动派工闭环', () => {
  it('经命令队列下单后道路与建筑在 createGameSlotRegistry 中完工', () => {
    const world = createSettlementWithUnits({ data });
    let simulation = createSimulation({
      seed: 20261229,
      mapId: 'versus-01',
      contentVersion: 'base-0.1.0',
      knownGoods: TEST_GOODS,
      initialStock: world.stock,
      domain: world.domain!,
      slotRegistry: createGameSlotRegistry(data),
    });
    simulation = simulation
      .submit({
        commandId: 1,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'PLACE_ROAD',
        payload: { x: 6, y: 4 },
      })
      .submit({
        commandId: 2,
        handId: LOCAL_PLAYER_HAND_ID,
        type: 'PLACE_BUILDING',
        payload: { buildingId: 'base:sawmill', x: 5, y: 2 },
      });
    for (let tick = 0; tick < 300; tick += 1) {
      simulation = simulation.step();
      if (tick % 10 === 9) expect(checkReservationInvariants(simulation.world)).toEqual([]);
    }
    const domain = simulation.world.domain!;
    expect(domain.roads.cells.find((cell) => cell.x === 6 && cell.y === 4)?.status).toBe(
      'complete',
    );
    expect(domain.buildings.find((b) => b.buildingId === 'base:sawmill')?.status).toBe('complete');
    expect(domain.units.find((unit) => unit.id === 3)?.task).toBeNull();
  });
});

describe('Issue #130 学堂招募白名单', () => {
  it('拒绝军事兵种且不扣金币，合法职业仍可招募', () => {
    let world = createSettlementWithUnits({ data });
    world = addCompleteBuilding(world, 'base:school', 5, 2, data);
    const schoolId = world.domain!.buildings.find((b) => b.buildingId === 'base:school')!.id;
    const goldBefore = quantityOfWorld(world, 'base:gold');
    for (const unitId of ['base:soldier', 'base:archer', 'base:knight'] as const) {
      const result = recruit(world, LOCAL_PLAYER_HAND_ID, schoolId, unitId, data);
      expect(result.reason).toBe('not_trainable');
      expect(quantityOfWorld(result.world, 'base:gold')).toBe(goldBefore);
      expect(result.world.domain!.recruitQueue).toHaveLength(0);
    }
    const accepted = recruit(world, LOCAL_PLAYER_HAND_ID, schoolId, 'base:recruit', data);
    expect(accepted.reason).toBeNull();
    expect(quantityOfWorld(accepted.world, 'base:gold')).toBe(goldBefore - 1);
    world = accepted.world;
    for (let tick = 1; tick <= 10; tick += 1) {
      world = advanceRecruitQueue(world, data, context(tick));
    }
    expect(world.domain!.units.some((unit) => unit.unitId === 'base:recruit')).toBe(true);
  });
});

describe('Issue #131 军队送粮消耗', () => {
  it('送粮成功后面包减少 1、预约为 consumed 且饱食回满', () => {
    let world = createSettlementWithUnits({ data });
    const soldiers = [
      { ...createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4), satiety: 3000 },
      { ...createUnit(102, 'base:soldier', LOCAL_PLAYER_HAND_ID, 3, 4), satiety: 3000 },
    ];
    world = {
      ...world,
      nextEntityId: 300,
      domain: { ...world.domain!, units: [...world.domain!.units, ...soldiers] },
      stock: world.stock.map((entry) =>
        entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:bread'
          ? { ...entry, quantity: 1 }
          : entry,
      ),
    };
    const formed = formSquad(world, LOCAL_PLAYER_HAND_ID, [101, 102], 'wedge', data);
    world = formed.world;
    for (let tick = 1; tick <= 40; tick += 1) {
      world = advanceHunger(world, data, context(tick));
      for (const unit of [...world.domain!.units].sort((a, b) => a.id - b.id)) {
        world = advanceHaulTask(world, unit.id, data, context(tick));
      }
    }
    expect(quantityOfWorld(world, 'base:bread')).toBe(0);
    const reservation = world.domain!.reservations.find((item) =>
      item.target.startsWith('army_food:'),
    );
    expect(reservation?.status).toBe('consumed');
    expect(checkReservationInvariants(world)).toEqual([]);
    const alive = world.domain!.units.filter((unit) => unit.id === 101 || unit.id === 102);
    expect(alive.every((unit) => unit.satiety > SATIETY_MAX_TICKS - 100)).toBe(true);
  });
});

describe('Issue #132 双向交战士气', () => {
  it('双方互相攻击时士气都下降，不被陈旧快照覆盖', () => {
    let world = createSettlementWithUnits({ data });
    const units = [
      createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4),
      createUnit(102, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 3),
      createUnit(201, 'base:soldier', AI_HAND_ID, 3, 4),
      createUnit(202, 'base:soldier', AI_HAND_ID, 3, 3),
    ];
    world = {
      ...world,
      nextEntityId: 300,
      domain: { ...world.domain!, units: [...world.domain!.units, ...units] },
    };
    let formed = formSquad(world, LOCAL_PLAYER_HAND_ID, [101, 102], 'wedge', data);
    world = formed.world;
    const playerSquadId = formed.squad!.id;
    formed = formSquad(world, AI_HAND_ID, [201, 202], 'line', data);
    world = formed.world;
    const aiSquadId = formed.squad!.id;
    world = setSquadTarget(world, LOCAL_PLAYER_HAND_ID, playerSquadId, aiSquadId).world;
    world = setSquadTarget(world, AI_HAND_ID, aiSquadId, playerSquadId).world;
    world = resolveCombatRound(world, data);
    world = resolveCombatRound(world, data);
    const player = world.domain!.squads.find((squad) => squad.id === playerSquadId)!;
    const ai = world.domain!.squads.find((squad) => squad.id === aiSquadId)!;
    expect(player.morale).toBeLessThan(100);
    expect(ai.morale).toBe(player.morale);
  });
});

describe('Issue #133 预留生命周期与可用库存', () => {
  it('预留石料期间 planRoad 不能花掉预留库存', () => {
    let world = createSettlementWithUnits({ data });
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    world = {
      ...world,
      stock: world.stock.map((entry) =>
        entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:stone'
          ? { ...entry, quantity: 1 }
          : entry,
      ),
    };
    const reserved = createReservation(world, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:stone',
      quantity: 1,
      source: 'road:1:4',
      target: `building:${placed.buildingId}`,
    });
    expect(reserved.reason).toBeNull();
    expect(planRoad(reserved.world, 6, 4, LOCAL_PLAYER_HAND_ID, data).reason).toBe('no_materials');
  });

  it('取货失败释放预留，同目标可重新预留', () => {
    let world = createSettlementWithUnits({ data });
    const reserved = createReservation(world, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:wood',
      quantity: 1,
      source: 'road:1:4',
      target: 'road:5:4',
    });
    world = {
      ...reserved.world,
      stock: reserved.world.stock.map((entry) =>
        entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:wood'
          ? { ...entry, quantity: 0 }
          : entry,
      ),
    };
    world = assignHaulTask(world, 2, {
      goodId: 'base:wood',
      quantity: 1,
      source: { x: 1, y: 4 },
      destination: { x: 5, y: 4 },
      handId: LOCAL_PLAYER_HAND_ID,
      reservationId: reserved.reservation!.id,
    });
    for (let tick = 1; tick <= 30; tick += 1) {
      world = advanceHaulTask(world, 2, data, context(tick));
    }
    expect(world.domain!.units.find((unit) => unit.id === 2)?.status).toBe('idle');
    expect(
      world.domain!.reservations.find((item) => item.id === reserved.reservation!.id)?.status,
    ).toBe('cancelled');
    const retry = createReservation(world, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:wood',
      quantity: 1,
      source: 'road:1:4',
      target: 'road:5:4',
    });
    expect(retry.reason).toBe('no_stock');
  });

  it('饿死释放预留，满仓时不静默丢货并给出事件', () => {
    let world = createSettlementWithUnits({ data });
    const reserved = createReservation(world, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:wood',
      quantity: 1,
      source: 'road:1:4',
      target: 'road:5:4',
    });
    world = reserved.world;
    world = {
      ...world,
      stock: [{ handId: LOCAL_PLAYER_HAND_ID, goodId: 'base:wood', quantity: 500, locked: false }],
      domain: {
        ...world.domain!,
        units: world.domain!.units.map((unit) =>
          unit.id === 2
            ? {
                ...unit,
                satiety: 0,
                carriedGood: 'base:wood' as const,
                carriedQuantity: 1,
                task: {
                  kind: 'haul' as const,
                  phase: 'to_destination',
                  targetId: 0,
                  goodId: 'base:wood' as const,
                  quantity: 1,
                  origin: { x: 1, y: 4 },
                  destination: { x: 5, y: 4 },
                  reservationId: reserved.reservation!.id,
                },
              }
            : unit,
        ),
      },
    };
    const ctx = context(1);
    world = starveUnit(
      world,
      world.domain!.units.find((unit) => unit.id === 2)!,
      ctx,
    );
    const dead = world.domain!.units.find((unit) => unit.id === 2)!;
    expect(dead.status).toBe('dead');
    expect(dead.carriedQuantity).toBe(1);
    expect(
      ctx.events.some((event) => event.type === 'world_notice' && event.code === 'warehouse_full'),
    ).toBe(true);
    expect(
      world.domain!.reservations.find((item) => item.id === reserved.reservation!.id)?.status,
    ).toBe('cancelled');
    expect(checkReservationInvariants(world)).toEqual([]);
  });

  it('招募与装备消耗不花掉已预留库存', () => {
    let world = createSettlementWithUnits({ data });
    world = addCompleteBuilding(world, 'base:school', 5, 2, data);
    const schoolId = world.domain!.buildings.find((b) => b.buildingId === 'base:school')!.id;
    world = {
      ...world,
      stock: [
        ...world.stock.map((entry) =>
          entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:gold'
            ? { ...entry, quantity: 1 }
            : entry,
        ),
        {
          handId: LOCAL_PLAYER_HAND_ID,
          goodId: 'base:weapon' as const,
          quantity: 1,
          locked: false,
        },
      ],
    };
    const goldReserved = createReservation(world, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:gold',
      quantity: 1,
      source: 'road:1:4',
      target: 'road:5:4',
    });
    expect(
      recruit(goldReserved.world, LOCAL_PLAYER_HAND_ID, schoolId, 'base:carrier', data).reason,
    ).toBe('no_stock');
    const weaponReserved = createReservation(goldReserved.world, {
      handId: LOCAL_PLAYER_HAND_ID,
      goodId: 'base:weapon',
      quantity: 1,
      source: 'road:1:4',
      target: 'road:5:4',
    });
    world = weaponReserved.world;
    expect(equipmentAvailable(world, LOCAL_PLAYER_HAND_ID, ['base:weapon'])).toBe(false);
    expect(consumeEquipment(world, LOCAL_PLAYER_HAND_ID, ['base:weapon']).reason).toBe(
      'no_equipment',
    );
    expect(quantityOfWorld(world, 'base:weapon')).toBe(1);
  });
});

describe('Issue #136 阵营权限与开局道路归属', () => {
  it('AI 不能拆玩家道路，玩家可拆自己的道路且产生拒绝事件', () => {
    let world = createSettlementWithUnits({ data });
    expect(removeRoad(world, 2, 4, AI_HAND_ID).reason).toBe('cross_faction');
    expect(world.domain!.roads.cells.some((cell) => cell.x === 2 && cell.y === 4)).toBe(true);
    const roadSystem = createRoadSystem(data);
    const ctx = {
      ...context(1),
      acceptedCommands: [
        {
          commandId: 7,
          handId: AI_HAND_ID,
          type: 'REMOVE_ROAD' as const,
          payload: { x: 2, y: 4 },
        },
      ],
    };
    world = roadSystem.handleCommands(world, ctx);
    expect(world.domain!.roads.cells.some((cell) => cell.x === 2 && cell.y === 4)).toBe(true);
    expect(
      ctx.events.some(
        (event) => event.type === 'command_rejected' && event.rejection.reason === 'CROSS_FACTION',
      ),
    ).toBe(true);
    expect(removeRoad(world, 2, 4, LOCAL_PLAYER_HAND_ID).reason).toBeNull();
  });

  it('多阵营地图开局道路按起始建筑归属标记', () => {
    const tiles = Array.from({ length: 100 }, () => 'base:grass' as ContentId);
    const domain = createInitialDomain(
      {
        id: 'base:test_multi',
        family: 'maps',
        mapId: 'test-multi',
        contentVersion: 'base-0.1.0',
        width: 10,
        height: 10,
        tiles,
        startingBuildings: [
          { buildingId: 'base:warehouse', handId: LOCAL_PLAYER_HAND_ID, x: 0, y: 0 },
          { buildingId: 'base:warehouse', handId: AI_HAND_ID, x: 5, y: 5 },
        ],
        startingStock: [],
        resourceNodes: [],
      },
      data,
      [LOCAL_PLAYER_HAND_ID, AI_HAND_ID] as readonly HandId[],
    );
    expect(domain.roads.cells.find((cell) => cell.x === 0 && cell.y === 3)?.handId).toBe(
      LOCAL_PLAYER_HAND_ID,
    );
    expect(domain.roads.cells.find((cell) => cell.x === 5 && cell.y === 8)?.handId).toBe(
      AI_HAND_ID,
    );
  });

  it('DISPATCH_HAUL 跨阵营目标点被拒绝', () => {
    let world = createSettlementWithUnits({ data });
    const transport = createTransportSystem(data);
    const ctx = {
      ...context(1),
      acceptedCommands: [
        {
          commandId: 9,
          handId: AI_HAND_ID,
          type: 'DISPATCH_HAUL' as const,
          payload: { goodId: 'base:wood' as const, fromX: 5, fromY: 4, toX: 5, toY: 4 },
        },
      ],
    };
    world = transport.handleCommands(world, ctx);
    expect(world.domain!.units.find((unit) => unit.id === 2)?.task).toBeNull();
    expect(
      ctx.events.some(
        (event) => event.type === 'command_rejected' && event.rejection.reason === 'CROSS_FACTION',
      ),
    ).toBe(true);
  });
});

describe('Issue #137 未完工道路与建筑占位互斥', () => {
  it('道路规划拒绝建筑占地，建筑放置拒绝任意状态道路，先占者优先', () => {
    let world = createSettlementWithUnits({ data });
    expect(planRoad(world, 1, 1, LOCAL_PLAYER_HAND_ID, data).reason).toBe('occupancy_conflict');
    world = planRoad(world, 6, 1, LOCAL_PLAYER_HAND_ID, data).world;
    expect(validatePlacement(world, 'base:sawmill', 5, 1, data)).toBe('occupancy_conflict');
    expect(placeBuilding(world, 'base:sawmill', 5, 1, LOCAL_PLAYER_HAND_ID, data).reason).toBe(
      'occupancy_conflict',
    );
    world = startRoadConstruction(world, 6, 1);
    expect(validatePlacement(world, 'base:sawmill', 5, 1, data)).toBe('occupancy_conflict');
  });
});

describe('Issue #138 拆除道路释放修路任务', () => {
  it('修路途中拆除道路后建筑工立即回 idle 且可接新任务', () => {
    let world = createSettlementWithUnits({ data });
    world = planRoad(world, 6, 4, LOCAL_PLAYER_HAND_ID, data).world;
    world = assignRoadTask(world, 3, { x: 6, y: 4 });
    for (let tick = 1; tick <= 2; tick += 1) world = advanceRoadTask(world, 3, data);
    world = removeRoad(world, 6, 4, LOCAL_PLAYER_HAND_ID).world;
    const released = world.domain!.units.find((unit) => unit.id === 3)!;
    expect(released.status).toBe('idle');
    expect(released.task).toBeNull();
    expect(released.path).toEqual([]);
    for (let tick = 1; tick <= 20; tick += 1) world = advanceRoadTask(world, 3, data);
    expect(world.domain!.units.find((unit) => unit.id === 3)?.status).toBe('idle');
  });

  it('取消建筑释放建筑工任务', () => {
    let world = createSettlementWithUnits({ data });
    const placed = placeBuilding(world, 'base:sawmill', 5, 2, LOCAL_PLAYER_HAND_ID, data);
    world = placed.world;
    world = deliverMaterials(world, placed.buildingId!, 'base:plank', 4, data).world;
    world = deliverMaterials(world, placed.buildingId!, 'base:stone', 3, data).world;
    world = assignBuilderTask(world, 3, placed.buildingId!);
    const cancelled = cancelConstruction(world, placed.buildingId!, LOCAL_PLAYER_HAND_ID);
    expect(cancelled.reason).toBeNull();
    const builder = cancelled.world.domain!.units.find((unit) => unit.id === 3)!;
    expect(builder.status).toBe('idle');
    expect(builder.task).toBeNull();
  });
});

describe('Issue #139 满仓通知节流与恢复', () => {
  it('采集工满仓只提示一次，腾出空间后自动入仓', () => {
    let world = createGatherWorld([{ id: 2, unitId: 'base:woodcutter', x: 2, y: 2 }]);
    const woodBefore = quantityOfWorld(world, 'base:wood');
    const used = world.stock
      .filter((entry) => entry.handId === LOCAL_PLAYER_HAND_ID)
      .reduce((sum, entry) => sum + entry.quantity, 0);
    world = {
      ...world,
      stock: world.stock.map((entry) =>
        entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:stone'
          ? { ...entry, quantity: entry.quantity + (500 - used) }
          : entry,
      ),
    };
    const gather = createGatherSystem(data);
    const units = createUnitSystem(data);
    let fullNotices = 0;
    for (let tick = 1; tick <= 60; tick += 1) {
      const ctx = context(tick);
      world = gather.handleTick(world, ctx);
      world = units.handleTick(world, ctx);
      fullNotices += ctx.events.filter(
        (event) => event.type === 'world_notice' && event.code === 'warehouse_full',
      ).length;
    }
    expect(fullNotices).toBeLessThanOrEqual(2);
    world = {
      ...world,
      stock: world.stock.map((entry) =>
        entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:stone'
          ? { ...entry, quantity: 100 }
          : entry,
      ),
    };
    for (let tick = 61; tick <= 100; tick += 1) {
      const ctx = context(tick);
      world = gather.handleTick(world, ctx);
      world = units.handleTick(world, ctx);
    }
    expect(quantityOfWorld(world, 'base:wood')).toBeGreaterThan(woodBefore);
  });

  it('搬运至满食堂失败只提示一次，腾出容量后送达', () => {
    let world = createSettlementWithUnits({ data });
    world = addCompleteBuilding(world, 'base:canteen', 5, 2, data, {
      foodStock: 100,
      foodCapacity: 100,
    });
    const canteenId = world.domain!.buildings.find((b) => b.buildingId === 'base:canteen')!.id;
    world = withCompleteRoads(world, [{ x: 4, y: 4 }], LOCAL_PLAYER_HAND_ID, data);
    const dispatched = dispatchHaulTo(
      world,
      LOCAL_PLAYER_HAND_ID,
      'base:bread',
      { x: 5, y: 4 },
      data,
      'building',
      undefined,
      canteenId,
    );
    expect(dispatched.reason).toBeNull();
    world = dispatched.world;
    let fullNotices = 0;
    for (let tick = 1; tick <= 40; tick += 1) {
      const ctx = context(tick);
      world = advanceHaulTask(world, 2, data, ctx);
      fullNotices += ctx.events.filter(
        (event) => event.type === 'world_notice' && event.code === 'warehouse_full',
      ).length;
    }
    expect(fullNotices).toBe(1);
    world = {
      ...world,
      domain: {
        ...world.domain!,
        buildings: world.domain!.buildings.map((building) =>
          building.id === canteenId ? { ...building, foodStock: 50 } : building,
        ),
      },
    };
    for (let tick = 41; tick <= 80; tick += 1) {
      world = advanceHaulTask(world, 2, data, context(tick));
    }
    expect(world.domain!.buildings.find((building) => building.id === canteenId)?.foodStock).toBe(
      51,
    );
  });
});

describe('Issue #140 迎面侧身延迟与位置轨迹', () => {
  it('侧身只扣一次 10 tick，不 1 tick 换位且每 tick 每格最多 1 单位', () => {
    let world = createSettlementWithUnits({ data });
    const first = {
      ...createUnit(50, 'base:carrier', LOCAL_PLAYER_HAND_ID, 1, 4),
      status: 'hauling' as const,
      path: [
        { x: 1, y: 4 },
        { x: 2, y: 4 },
        { x: 3, y: 4 },
        { x: 4, y: 4 },
      ],
      pathIndex: 0,
    };
    const second = {
      ...createUnit(51, 'base:carrier', LOCAL_PLAYER_HAND_ID, 2, 4),
      status: 'hauling' as const,
      path: [
        { x: 2, y: 4 },
        { x: 1, y: 4 },
        { x: 1, y: 5 },
        { x: 2, y: 5 },
      ],
      pathIndex: 0,
    };
    world = { ...world, domain: { ...world.domain!, units: [first, second] } };
    const units = createUnitSystem(data);
    world = units.handleTick(world, context(1));
    let a = world.domain!.units.find((unit) => unit.id === 50)!;
    let b = world.domain!.units.find((unit) => unit.id === 51)!;
    expect(a.x).toBe(1);
    expect(a.y).toBe(4);
    expect(b.x).toBe(2);
    expect(b.y).toBe(4);
    expect(a.waitTicks).toBe(-10);
    expect(b.waitTicks).toBe(-10);
    for (let tick = 2; tick <= 20; tick += 1) {
      world = units.handleTick(world, context(tick));
      a = world.domain!.units.find((unit) => unit.id === 50)!;
      b = world.domain!.units.find((unit) => unit.id === 51)!;
      expect(a.x === b.x && a.y === b.y).toBe(false);
    }
    expect(a.x).toBe(4);
    expect(b.x).toBe(2);
  });
});

describe('Issue #141 配方 ticks<=1', () => {
  it('ticks=1 首 tick 即产出且进度归零，只完成一次', () => {
    const recipe: RecipeInfo = {
      id: 'base:fast_recipe',
      buildingId: 'base:sawmill',
      inputs: [{ goodId: 'base:wood', quantity: 1 }],
      outputs: [{ goodId: 'base:plank', quantity: 1 }],
      ticks: 1,
    };
    const building = addCompleteBuilding(
      createSettlementWithUnits({ data }),
      'base:sawmill',
      5,
      2,
      data,
      { inputStock: [{ goodId: 'base:wood', quantity: 1 }] },
    ).domain!.buildings.find((b) => b.buildingId === 'base:sawmill')!;
    const step1 = advanceRecipe(building, recipe);
    expect(step1.completed).toBe(true);
    expect(step1.building.productionProgress).toBe(0);
    expect(step1.building.outputStock).toEqual([{ goodId: 'base:plank', quantity: 1 }]);
    expect(step1.building.inputStock).toEqual([]);
    const step2 = advanceRecipe(step1.building, recipe);
    expect(step2.completed).toBe(false);
    expect(step2.building.outputStock).toEqual([{ goodId: 'base:plank', quantity: 1 }]);
  });

  it('内容校验拒绝 ticks<=0 的配方', () => {
    const pack: ContentPack = {
      namespace: 'base',
      contentVersion: 'base-0.1.0',
      entries: [
        {
          id: 'base:bad_recipe',
          family: 'recipes',
          buildingId: 'base:sawmill',
          inputs: [{ goodId: 'base:wood', quantity: 1 }],
          outputs: [{ goodId: 'base:plank', quantity: 1 }],
          ticks: 0,
        } as never,
      ],
    };
    expect(validateContentPack(pack).join('\n')).toContain('ticks');
  });
});
