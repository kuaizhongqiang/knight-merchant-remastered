import { describe, expect, it } from 'vitest';
import { AI_HAND_ID, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import type { ContentId } from '../../src/contracts/ids.ts';
import { versus01Map } from '../../src/content/maps/versus-01.ts';
import { gatherGoodsForRole } from '../../src/core/data.ts';
import { createGatherSystem } from '../../src/core/production/gather-system.ts';
import {
  advanceGatherTask,
  assignGatherTask,
  SOW_AMOUNT,
  SOW_TICKS,
} from '../../src/core/units/gather-task.ts';
import { createUnitSystem } from '../../src/core/units/unit-system.ts';
import { resourceNodeStage } from '../../src/core/map/resource-node.ts';
import {
  advanceTraining,
  BARRACKS_UNIT_ID,
  createTrainingSystem,
  setBarracksUnit,
  TRAINING_TICKS,
} from '../../src/core/military/training.ts';
import { createUnit } from '../../src/core/units/unit.ts';
import { createCombatSystem, resolveCombatRound } from '../../src/core/military/combat-system.ts';
import { combatModifiers, computeDamage } from '../../src/core/military/combat.ts';
import { formSquad, setSquadTarget } from '../../src/core/military/squad.ts';
import { recoverMorale, routSquad } from '../../src/core/military/morale.ts';
import { advanceHunger } from '../../src/core/population/hunger.ts';
import { SATIETY_EAT_THRESHOLD, SATIETY_MAX_TICKS } from '../../src/core/units/movement.ts';
import type { SystemContext } from '../../src/core/systems/slots.ts';
import {
  addCompleteBuilding,
  createGatherWorld,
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

describe('Issue #163 资产计划职业审计回写', () => {
  it('F-09/F-12/F-15 已解决，25 职业均有首版口径且无遗留待 #163 项', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const plan = JSON.parse(
      readFileSync(join(process.cwd(), 'docs/plan/asset-plan.json'), 'utf8'),
    ) as {
      findings: { id: string; status: string }[];
      professionAudit: { role: string; status: string; gaps: string }[];
      professionWorkflows: {
        role: string;
        coreTrigger: string;
        workScripts?: { coreStatus?: string }[];
      }[];
      assets: { pending?: string[]; notes?: string }[];
    };
    for (const id of ['F-09', 'F-12', 'F-15']) {
      expect(plan.findings.find((f) => f.id === id)?.status, id).toMatch(/^已解决/);
    }
    expect(plan.professionAudit).toHaveLength(25);
    for (const audit of plan.professionAudit) {
      expect(audit.status, audit.role).not.toContain('有缺口');
      expect(audit.gaps, audit.role).not.toContain('待 #163');
    }
    for (const workflow of plan.professionWorkflows) {
      expect(workflow.coreTrigger, workflow.role).not.toContain('待 #163');
      expect(JSON.stringify(workflow), workflow.role).not.toContain('不一致，见 professionAudit');
    }
    for (const asset of plan.assets) {
      expect(asset.pending ?? [], asset.notes ?? '').not.toContain('待 #163');
    }
  });

  it('SET_BARRACKS_UNIT 命令通过命令队列与存档校验', async () => {
    const { createCommandQueue, enqueue, validateAndDrain } =
      await import('../../src/core/command-queue.ts');
    const { createDefaultHands } = await import('../../src/contracts/world.ts');
    const hands = createDefaultHands();
    let queue = createCommandQueue();
    queue = enqueue(queue, {
      commandId: 1,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'SET_BARRACKS_UNIT',
      payload: { barracksEntityId: 1, unitId: 'base:archer' },
    });
    const drained = validateAndDrain(queue, {
      tick: 1,
      hands,
      cheatModeEnabled: false,
      knownGoods: new Set(data.goods),
    });
    expect(drained.accepted).toHaveLength(1);
    expect(drained.rejections).toHaveLength(0);
    let invalid = createCommandQueue();
    invalid = enqueue(invalid, {
      commandId: 2,
      handId: LOCAL_PLAYER_HAND_ID,
      type: 'SET_BARRACKS_UNIT',
      payload: { barracksEntityId: 0, unitId: 'base:archer' as ContentId },
    });
    const rejected = validateAndDrain(invalid, {
      tick: 1,
      hands,
      cheatModeEnabled: false,
      knownGoods: new Set(data.goods),
    });
    expect(rejected.rejections[0]?.reason).toBe('INVALID_PAYLOAD');
  });
});

describe('Issue #163 农夫葡萄与播种—收割周期', () => {
  it('versus-01 含葡萄与渔场资源点，渔夫可采集鱼', () => {
    const goods = new Set(versus01Map.resourceNodes.map((node) => node.goodId));
    expect(goods.has('base:grapes')).toBe(true);
    expect(goods.has('base:fish')).toBe(true);
    expect(gatherGoodsForRole('fisherman')).toEqual(['base:fish']);
  });

  it('农夫在耗尽的小麦地播种后继续收割并入库', () => {
    let world = createGatherWorld([{ id: 2, unitId: 'base:farmer' }]);
    const depleted = {
      ...world,
      domain: {
        ...world.domain!,
        map: {
          ...world.domain!.map,
          resourceNodes: world.domain!.map.resourceNodes.map((node) =>
            node.goodId === 'base:wheat' ? { ...node, remaining: 0, regrowPerTick: 0 } : node,
          ),
        },
      },
    };
    world = assignGatherTask(depleted, 2, data);
    expect(world.domain!.units.find((unit) => unit.id === 2)?.task?.kind).toBe('gather');
    const gather = createGatherSystem(data);
    const units = createUnitSystem(data);
    let sawSowing = false;
    let sawReplenished = false;
    let tick = 0;
    for (; tick < 200; tick += 1) {
      world = gather.handleTick(world, context(tick + 1));
      world = units.handleTick(world, context(tick + 1));
      const unit = world.domain!.units.find((item) => item.id === 2)!;
      const wheat = world.domain!.map.resourceNodes.find((node) => node.goodId === 'base:wheat')!;
      if (unit.task?.phase === 'sowing') sawSowing = true;
      if (wheat.remaining > 0) sawReplenished = true;
      if (quantityOfWorld(world, 'base:wheat') > 0) break;
    }
    expect(sawSowing).toBe(true);
    expect(sawReplenished).toBe(true);
    expect(quantityOfWorld(world, 'base:wheat')).toBeGreaterThan(0);
    expect(tick).toBeLessThan(200);
    expect(SOW_TICKS).toBeGreaterThan(0);
    expect(SOW_AMOUNT).toBeGreaterThan(0);
    const wheat = world.domain!.map.resourceNodes.find((node) => node.goodId === 'base:wheat')!;
    expect(['full', 'growing', 'depleted']).toContain(resourceNodeStage(wheat));
  });

  it('农夫在耗尽葡萄地块也可进入播种阶段（直接推进）', () => {
    let world = createGatherWorld([{ id: 2, unitId: 'base:farmer', x: 4, y: 2 }]);
    world = {
      ...world,
      domain: {
        ...world.domain!,
        map: {
          ...world.domain!.map,
          resourceNodes: [
            ...world.domain!.map.resourceNodes.filter((node) => node.goodId !== 'base:wheat'),
            {
              id: 'node:4:1',
              x: 4,
              y: 1,
              resourceId: 'base:grapes',
              goodId: 'base:grapes',
              remaining: 0,
              max: 5,
              regrowPerTick: 0,
            },
          ],
        },
      },
    };
    world = assignGatherTask(world, 2, data);
    const task = world.domain!.units.find((unit) => unit.id === 2)?.task;
    expect(task?.goodId).toBe('base:grapes');
    const harvesting = {
      ...world,
      domain: {
        ...world.domain!,
        units: world.domain!.units.map((unit) =>
          unit.id === 2
            ? {
                ...unit,
                x: 4,
                y: 2,
                waitTicks: 99,
                task: { ...unit.task!, phase: 'harvesting' },
              }
            : unit,
        ),
      },
    };
    const sowing = advanceGatherTask(harvesting, 2, data, context(1));
    expect(sowing.domain!.units.find((unit) => unit.id === 2)?.task?.phase).toBe('sowing');
    let next = sowing;
    for (let step = 0; step < SOW_TICKS; step += 1) {
      next = advanceGatherTask(next, 2, data, context(step + 2));
    }
    expect(next.domain!.units.find((unit) => unit.id === 2)?.task?.phase).toBe('harvesting');
    expect(
      next.domain!.map.resourceNodes.find((node) => node.goodId === 'base:grapes')?.remaining,
    ).toBe(SOW_AMOUNT);
  });
});

function barracksSetup() {
  let world = createSettlementWithUnits();
  world = addCompleteBuilding(world, 'base:barracks', 5, 2, data, { foodCapacity: 0 });
  const barracksId = world.domain!.buildings.find((b) => b.buildingId === 'base:barracks')!.id;
  world = {
    ...world,
    nextEntityId: world.nextEntityId + 1,
    stock: [
      ...world.stock.filter((entry) => entry.goodId !== 'base:weapon'),
      {
        handId: LOCAL_PLAYER_HAND_ID,
        goodId: 'base:weapon' as ContentId,
        quantity: 4,
        locked: false,
      },
    ],
    domain: {
      ...world.domain!,
      units: [...world.domain!.units, createUnit(50, 'base:recruit', LOCAL_PLAYER_HAND_ID, 2, 4)],
    },
  };
  return { world, barracksId };
}

describe('Issue #163 兵营多兵种训练入口与远程/骑兵机制', () => {
  it('可把兵营训练目标设为弓手并消耗新兵+装备产出弓手', () => {
    const setup = barracksSetup();
    const selected = setBarracksUnit(
      setup.world,
      LOCAL_PLAYER_HAND_ID,
      setup.barracksId,
      'base:archer',
      data,
    );
    expect(selected.reason).toBeNull();
    let world = selected.world;
    expect(world.domain!.buildings.find((b) => b.id === setup.barracksId)?.trainingUnitId).toBe(
      'base:archer',
    );
    world = advanceTraining(world, data, context(1));
    expect(world.domain!.trainingQueue[0]?.unitId).toBe('base:archer');
    for (let tick = 2; tick <= TRAINING_TICKS + 2; tick += 1) {
      world = advanceTraining(world, data, context(tick));
    }
    const archer = world.domain!.units.find((unit) => unit.unitId === 'base:archer');
    expect(archer).toBeDefined();
    expect(archer?.health).toBe(16);
    expect(archer?.equipmentId).toBe('base:weapon');
  });

  it('SET_BARRACKS_UNIT 命令经训练系统生效，非法目标/阵营被拒绝', () => {
    const setup = barracksSetup();
    const system = createTrainingSystem(data);
    const ctx: SystemContext = {
      ...context(1),
      acceptedCommands: [
        {
          commandId: 1,
          handId: LOCAL_PLAYER_HAND_ID,
          type: 'SET_BARRACKS_UNIT',
          payload: { barracksEntityId: setup.barracksId, unitId: 'base:knight' },
        },
      ],
    };
    const after = system.handleTick(setup.world, ctx);
    expect(after.domain!.buildings.find((b) => b.id === setup.barracksId)?.trainingUnitId).toBe(
      'base:knight',
    );

    expect(
      setBarracksUnit(setup.world, LOCAL_PLAYER_HAND_ID, setup.barracksId, 'base:carrier', data)
        .reason,
    ).toBe('not_trainable');
    expect(
      setBarracksUnit(setup.world, AI_HAND_ID, setup.barracksId, 'base:archer', data).reason,
    ).toBe('cross_faction');
    expect(
      setBarracksUnit(setup.world, LOCAL_PLAYER_HAND_ID, 9999, 'base:archer', data).reason,
    ).toBe('unknown_entity');
    expect(BARRACKS_UNIT_ID).toBe('base:soldier');
  });

  it('弓手无视目标阵型防御，骑士获得冲锋攻击加成', () => {
    const setup = barracksSetup();
    const archer = createUnit(101, 'base:archer', LOCAL_PLAYER_HAND_ID, 2, 4);
    const knight = createUnit(102, 'base:knight', LOCAL_PLAYER_HAND_ID, 2, 4);
    const soldier = createUnit(103, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4);
    const defender = createUnit(201, 'base:soldier', AI_HAND_ID, 3, 4);
    const modifiers = combatModifiers('wedge', 'line', 'base:grass');
    expect(computeDamage(soldier, defender, data, modifiers)).toBe(2);
    expect(computeDamage(archer, defender, data, modifiers)).toBe(4);
    expect(computeDamage(knight, defender, data, modifiers)).toBe(6);
    expect(archer.unitId).toBe('base:archer');
    expect(setup.world.domain!.units.length).toBeGreaterThan(0);
  });

  it('战斗产生可观察状态：交战/受击 tick/溃退与士气恢复回到待命', () => {
    const setup = barracksSetup();
    let world: ReturnType<typeof createSettlementWithUnits> = {
      ...setup.world,
      nextEntityId: 300,
      domain: {
        ...setup.world.domain!,
        units: [
          ...setup.world.domain!.units,
          createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4),
          createUnit(201, 'base:soldier', AI_HAND_ID, 3, 4),
        ],
      },
    };
    const attacker = formSquad(world, LOCAL_PLAYER_HAND_ID, [101], 'wedge', data);
    world = attacker.world;
    const defender = formSquad(world, AI_HAND_ID, [201], 'line', data);
    world = defender.world;
    expect(attacker.squad?.combatStatus).toBe('idle');
    world = setSquadTarget(
      world,
      LOCAL_PLAYER_HAND_ID,
      attacker.squad!.id,
      defender.squad!.id,
    ).world;
    expect(
      world.domain!.squads.find((squad) => squad.id === attacker.squad!.id)?.combatStatus,
    ).toBe('engaged');
    const resolved = resolveCombatRound(world, data, context(7));
    expect(resolved.domain!.units.find((unit) => unit.id === 201)?.lastHitTick).toBe(7);
    expect(resolved.domain!.units.find((unit) => unit.id === 201)?.health).toBe(18);

    const routTarget = resolved.domain!.squads.find((squad) => squad.id === defender.squad!.id)!;
    const routed = routSquad({ ...routTarget, morale: 20 });
    expect(routed.combatStatus).toBe('routed');
    expect(routed.targetSquadId).toBeNull();
    let recovered = routed;
    for (let tick = 0; tick < 10; tick += 1) recovered = recoverMorale(recovered);
    expect(recovered.morale).toBeGreaterThanOrEqual(25);
    expect(recovered.combatStatus).toBe('idle');
    const system = createCombatSystem(data);
    expect(typeof system.handleTick).toBe('function');
  });
});

describe('Issue #163 军队进食口径（Q-25）', () => {
  it('已编入小队士兵不再自行去食堂；未编组士兵仍按平民规则进食', () => {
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
        units: [
          ...world.domain!.units,
          {
            ...createUnit(101, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 4),
            satiety: SATIETY_EAT_THRESHOLD - 5,
          },
          {
            ...createUnit(102, 'base:soldier', LOCAL_PLAYER_HAND_ID, 2, 3),
            satiety: SATIETY_EAT_THRESHOLD - 5,
          },
          {
            ...createUnit(103, 'base:soldier', LOCAL_PLAYER_HAND_ID, 3, 4),
            satiety: SATIETY_EAT_THRESHOLD - 5,
          },
        ],
      },
    };
    const formed = formSquad(world, LOCAL_PLAYER_HAND_ID, [101, 102], 'line', data);
    world = formed.world;
    for (let tick = 1; tick <= 10; tick += 1) {
      world = advanceHunger(world, data, context(tick));
    }
    const squadMember = world.domain!.units.find((unit) => unit.id === 101)!;
    expect(squadMember.task?.kind).not.toBe('eat');
    expect(squadMember.status).not.toBe('eating');
    const ungrouped = world.domain!.units.find((unit) => unit.id === 103)!;
    expect(ungrouped.task?.kind).toBe('eat');
    expect(squadMember.satiety).toBeLessThan(SATIETY_MAX_TICKS);
  });
});
