import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import type { ContentId } from '../../src/contracts/ids.ts';
import { createBootstrap } from '../../src/app/bootstrap.ts';
import { createMemoryStorageAdapter } from '../../src/app/storage.ts';
import { advanceHunger } from '../../src/core/population/hunger.ts';
import { dispatchArmyFood } from '../../src/core/population/meal.ts';
import { advanceHaulTask } from '../../src/core/logistics/haul-task.ts';
import { formSquad, setSquadTarget } from '../../src/core/military/squad.ts';
import {
  advanceTraining,
  BARRACKS_UNIT_ID,
  setBarracksUnit,
  TRAINING_TICKS,
} from '../../src/core/military/training.ts';
import { resolveCombatRound } from '../../src/core/military/combat-system.ts';
import { requiredEquipment } from '../../src/core/military/equipment.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { SATIETY_EAT_THRESHOLD } from '../../src/core/units/movement.ts';
import { buildSnapshot } from '../../src/core/snapshot.ts';
import { deserialize, restoreSimulation, serialize } from '../../src/core/save.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import {
  addCompleteBuilding,
  createSettlementWithUnits,
  createTestGameData,
  createTestSimulation,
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

function barracksSetup() {
  let world = createSettlementWithUnits();
  world = addCompleteBuilding(world, 'base:barracks', 5, 2, data, { foodCapacity: 0 });
  const barracksId = world.domain!.buildings.find((b) => b.buildingId === 'base:barracks')!.id;
  world = {
    ...world,
    nextEntityId: world.nextEntityId + 1,
    domain: {
      ...world.domain!,
      units: [...world.domain!.units, createUnit(50, 'base:recruit', LOCAL_PLAYER_HAND_ID, 2, 4)],
    },
  };
  return { world, barracksId };
}

describe('Issue #163 复审修复：Q-25 军队送粮与离路/分散小队', () => {
  it('小队锚点不在道路格时仍从仓库派送到最近道路格，离路士兵不被饿死', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:canteen', 5, 2, data, {
      foodStock: 10,
      foodCapacity: 100,
    });
    world = {
      ...world,
      nextEntityId: 300,
      stock: [
        ...world.stock.filter(
          (entry) => !(entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:bread'),
        ),
        {
          handId: LOCAL_PLAYER_HAND_ID,
          goodId: 'base:bread' as ContentId,
          quantity: 20,
          locked: false,
        },
      ],
      domain: {
        ...world.domain!,
        units: [
          ...world.domain!.units,
          {
            ...createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 12, 9),
            satiety: SATIETY_EAT_THRESHOLD - 5,
          },
          {
            ...createUnit(102, 'base:soldier', LOCAL_PLAYER_HAND_ID, 14, 9),
            satiety: SATIETY_EAT_THRESHOLD - 5,
          },
        ],
      },
    };
    const formed = formSquad(world, LOCAL_PLAYER_HAND_ID, [101, 102], 'line', data);
    world = formed.world;
    expect(
      world.domain!.roads.cells.some(
        (cell) => cell.x === 13 && cell.y === 9 && cell.status === 'complete',
      ),
    ).toBe(false);
    const breadBefore = quantityOfWorld(world, 'base:bread');
    for (let tick = 1; tick <= 80; tick += 1) {
      world = advanceHunger(world, data, context(tick));
      for (const unit of [...world.domain!.units].sort((a, b) => a.id - b.id)) {
        world = advanceHaulTask(world, unit.id, data, context(tick));
      }
    }
    const reservation = world.domain!.reservations.find((item) =>
      item.target.startsWith('army_food:'),
    );
    expect(reservation?.status).toBe('consumed');
    expect(quantityOfWorld(world, 'base:bread')).toBeLessThan(breadBefore);
    for (const id of [101, 102]) {
      const unit = world.domain!.units.find((item) => item.id === id)!;
      expect(unit.status).not.toBe('dead');
      expect(unit.satiety).toBeGreaterThan(SATIETY_EAT_THRESHOLD);
    }
  });

  it('小队附近仅有他方完工道路时不得以它为目标，仍选择己方道路送粮', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:canteen', 5, 2, data, {
      foodStock: 10,
      foodCapacity: 100,
    });
    world = {
      ...world,
      nextEntityId: 300,
      stock: [
        ...world.stock.filter(
          (entry) => !(entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === 'base:bread'),
        ),
        {
          handId: LOCAL_PLAYER_HAND_ID,
          goodId: 'base:bread' as ContentId,
          quantity: 20,
          locked: false,
        },
      ],
      domain: {
        ...world.domain!,
        units: [
          ...world.domain!.units,
          {
            ...createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 12, 9),
            satiety: SATIETY_EAT_THRESHOLD - 5,
          },
          {
            ...createUnit(102, 'base:soldier', LOCAL_PLAYER_HAND_ID, 14, 9),
            satiety: SATIETY_EAT_THRESHOLD - 5,
          },
        ],
      },
    };
    const formed = formSquad(world, LOCAL_PLAYER_HAND_ID, [101, 102], 'line', data);
    world = formed.world;
    const squadId = world.domain!.squads[0]!.id;
    const enemyRoad = {
      x: 13,
      y: 9,
      handId: AI_HAND_ID,
      status: 'complete' as const,
      progress: data.roadTicks,
      requiredTicks: data.roadTicks,
      materials: [],
    };
    world = {
      ...world,
      domain: {
        ...world.domain!,
        roads: {
          ...world.domain!.roads,
          cells: [...world.domain!.roads.cells, enemyRoad],
        },
      },
    };
    const dispatched = dispatchArmyFood(world, squadId, data);
    const carrier = dispatched.domain!.units.find((unit) => unit.id === 2)!;
    expect(carrier.task?.kind).toBe('haul');
    const destination = carrier.task?.kind === 'haul' ? carrier.task.destination : null;
    expect(destination).not.toBeNull();
    expect(destination).not.toEqual({ x: enemyRoad.x, y: enemyRoad.y });
    const destinationCell = dispatched.domain!.roads.cells.find(
      (cell) => cell.x === destination!.x && cell.y === destination!.y,
    );
    expect(destinationCell?.handId).toBe(LOCAL_PLAYER_HAND_ID);
    expect(
      dispatched.domain!.reservations.find((item) => item.target === `army_food:${squadId}`)
        ?.status,
    ).toBe('reserved');
  });

  it('无法送达军队送粮（无可用道路）时回退平民进食规则，不无声饿死', () => {
    let world = createSettlementWithUnits();
    world = addCompleteBuilding(world, 'base:canteen', 5, 2, data, {
      foodStock: 10,
      foodCapacity: 100,
    });
    world = {
      ...world,
      nextEntityId: 300,
      domain: {
        ...world.domain!,
        roads: { ...world.domain!.roads, cells: [] },
        units: [
          ...world.domain!.units,
          {
            ...createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 12, 9),
            satiety: SATIETY_EAT_THRESHOLD - 5,
          },
        ],
      },
    };
    world = formSquad(world, LOCAL_PLAYER_HAND_ID, [101], 'line', data).world;
    world = advanceHunger(world, data, context(1));
    const soldier = world.domain!.units.find((unit) => unit.id === 101)!;
    expect(soldier.task?.kind).toBe('eat');
    for (let tick = 2; tick <= 40; tick += 1) {
      world = advanceHunger(world, data, context(tick));
    }
    const fed = world.domain!.units.find((unit) => unit.id === 101)!;
    expect(fed.status).not.toBe('dead');
    expect(fed.satiety).toBeGreaterThan(SATIETY_EAT_THRESHOLD);
  });
});

describe('Issue #163 复审修复：兵种装备与战斗状态', () => {
  it('11 个可训练军事兵种均消耗对应装备，民兵消耗 base:weapon', () => {
    const militaryUnitIds = [
      'base:soldier',
      'base:archer',
      'base:knight',
      'base:militia',
      'base:axe_fighter',
      'base:sword_fighter',
      'base:bowman',
      'base:crossbowman',
      'base:lance_carrier',
      'base:pikeman',
      'base:scout',
    ] as const;
    expect(militaryUnitIds).toHaveLength(11);
    expect(requiredEquipment('base:militia', data)).toEqual(['base:weapon']);
    for (const unitId of militaryUnitIds) {
      const equipmentIds = requiredEquipment(unitId, data);
      expect(equipmentIds.length, unitId).toBeGreaterThan(0);
      const equipmentId = equipmentIds[0]!;
      const setup = barracksSetup();
      let world = setup.world;
      const barracksId = setup.barracksId;
      world = {
        ...world,
        stock: [
          ...world.stock.filter(
            (entry) => !(entry.handId === LOCAL_PLAYER_HAND_ID && entry.goodId === equipmentId),
          ),
          {
            handId: LOCAL_PLAYER_HAND_ID,
            goodId: equipmentId,
            quantity: 1,
            locked: false,
          },
        ],
      };
      const selected = setBarracksUnit(world, LOCAL_PLAYER_HAND_ID, barracksId, unitId, data);
      expect(selected.reason, unitId).toBeNull();
      world = selected.world;
      const before = quantityOfWorld(world, equipmentId);
      world = advanceTraining(world, data, context(1));
      expect(world.domain!.trainingQueue[0]?.unitId, unitId).toBe(unitId);
      expect(quantityOfWorld(world, equipmentId), `${unitId} ${equipmentId}`).toBe(before - 1);
      for (let tick = 2; tick <= TRAINING_TICKS + 2; tick += 1) {
        world = advanceTraining(world, data, context(tick));
      }
      const trained = world.domain!.units.find((unit) => unit.unitId === unitId);
      expect(trained, unitId).toBeDefined();
      expect(trained?.equipmentId, unitId).toBe(equipmentId);
    }
    expect(BARRACKS_UNIT_ID).toBe('base:soldier');
  });

  it('被攻击且存活的小队标记为 engaged 并进入快照', () => {
    let world = createSettlementWithUnits();
    world = {
      ...world,
      nextEntityId: 300,
      domain: {
        ...world.domain!,
        units: [
          ...world.domain!.units,
          createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4),
          createUnit(201, 'base:soldier', AI_HAND_ID, 3, 4),
        ],
      },
    };
    const attacker = formSquad(world, LOCAL_PLAYER_HAND_ID, [101], 'wedge', data);
    world = attacker.world;
    const defender = formSquad(world, AI_HAND_ID, [201], 'line', data);
    world = defender.world;
    world = setSquadTarget(
      world,
      LOCAL_PLAYER_HAND_ID,
      attacker.squad!.id,
      defender.squad!.id,
    ).world;
    const resolved = resolveCombatRound(world, data, context(7));
    const defenderSquad = resolved.domain!.squads.find((squad) => squad.id === defender.squad!.id)!;
    expect(defenderSquad.combatStatus).toBe('engaged');
    expect(
      resolved.domain!.squads.find((squad) => squad.id === attacker.squad!.id)?.combatStatus,
    ).toBe('engaged');
    const visibleDomain = {
      ...resolved.domain!,
      map: {
        ...resolved.domain!.map,
        visibility: resolved.domain!.map.visibility.map((entry) =>
          entry.handId === LOCAL_PLAYER_HAND_ID
            ? { ...entry, cells: entry.cells.map(() => 2 as const) }
            : entry,
        ),
      },
    };
    const snapshot = buildSnapshot(createTestSimulation({ domain: visibleDomain }));
    const snapshotDefender = snapshot.world!.squads.find(
      (squad) => squad.id === defender.squad!.id,
    );
    expect(snapshotDefender?.combatStatus).toBe('engaged');
  });

  it('trainingUnitId / combatStatus / lastHitTick 参与存读档往返并保持状态哈希', () => {
    const setup = barracksSetup();
    let world = setup.world;
    const barracksId = setup.barracksId;
    world = setBarracksUnit(world, LOCAL_PLAYER_HAND_ID, barracksId, 'base:archer', data).world;
    world = {
      ...world,
      nextEntityId: 300,
      domain: {
        ...world.domain!,
        units: [
          ...world.domain!.units,
          createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4),
          createUnit(201, 'base:soldier', AI_HAND_ID, 3, 4),
        ],
      },
    };
    const attacker = formSquad(world, LOCAL_PLAYER_HAND_ID, [101], 'wedge', data);
    world = attacker.world;
    const defender = formSquad(world, AI_HAND_ID, [201], 'line', data);
    world = defender.world;
    world = setSquadTarget(
      world,
      LOCAL_PLAYER_HAND_ID,
      attacker.squad!.id,
      defender.squad!.id,
    ).world;
    world = resolveCombatRound(world, data, context(7));
    const simulation = createTestSimulation({ domain: world.domain! });
    const json = JSON.stringify(serialize(simulation));
    const restored = restoreSimulation(deserialize(json));
    expect(restored.stateHash).toBe(simulation.stateHash);
    expect(restored.world.domain!.buildings.find((b) => b.id === barracksId)?.trainingUnitId).toBe(
      'base:archer',
    );
    expect(
      restored.world.domain!.squads.find((s) => s.id === defender.squad!.id)?.combatStatus,
    ).toBe('engaged');
    expect(restored.world.domain!.units.find((u) => u.id === 201)?.lastHitTick).toBe(7);
  });
});

describe('Issue #163 复审修复：bootstrap.recruitUnit 军事兵种分支', () => {
  it('无兵营时静默返回不排队；有兵营时选择首个兵营下发 SET_BARRACKS_UNIT', () => {
    const storage = createMemoryStorageAdapter();
    const app = createBootstrap({
      storage,
      throttleMs: 0,
      mode: 'versus',
      aiEnabled: false,
    });
    app.setSpeed(0);
    app.recruitUnit('base:archer');
    expect(app.snapshot().pendingCommands).toBe(0);

    app.toggleCheatMode(true);
    for (const good of ['base:plank', 'base:stone', 'base:wood']) {
      app.applyCheatStock(good, 200);
    }
    app.placeBuilding('base:school', 6, 2);
    app.completeCheatTick();
    app.setSpeed(1);
    app.advance(100);
    app.setSpeed(0);
    app.placeBuilding('base:barracks', 8, 2);
    app.placeBuilding('base:barracks', 3, 2);
    app.completeCheatTick();
    app.setSpeed(1);
    app.advance(100);
    const barracks = app
      .snapshot()
      .world!.buildings.filter((building) => building.buildingId === 'base:barracks');
    expect(barracks).toHaveLength(2);

    app.setSpeed(0);
    app.recruitUnit('base:archer');
    expect(app.snapshot().pendingCommands).toBe(1);
    app.setSpeed(1);
    app.advance(50);
    expect(app.snapshot().pendingCommands).toBe(0);
    app.save();
    const saved = storage.load();
    const savedBarracks = saved?.domain?.buildings
      .filter((building) => building.buildingId === 'base:barracks')
      .sort((left, right) => left.id - right.id);
    expect(savedBarracks).toHaveLength(2);
    expect(savedBarracks?.[0]?.trainingUnitId).toBe('base:archer');
    expect(savedBarracks?.[1]?.trainingUnitId).toBeUndefined();
    app.dispose();
  });
});
