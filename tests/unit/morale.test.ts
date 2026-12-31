import { describe, expect, it } from 'vitest';
import { LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  applyCasualtyMorale,
  clampMorale,
  recoverMorale,
  routSquad,
  shouldRout,
} from '../../src/core/military/morale.ts';
import type { SquadState } from '../../src/core/domain.ts';

const baseSquad: SquadState = {
  id: 1,
  handId: LOCAL_PLAYER_HAND_ID,
  unitIds: [10, 11],
  x: 2,
  y: 4,
  formation: 'line',
  morale: 100,
  targetSquadId: 2,
};

describe('M5-04 士气与溃退', () => {
  it('伤亡降低士气并钳制边界，低于阈值触发溃退', () => {
    let squad = applyCasualtyMorale(baseSquad, 3);
    expect(squad.morale).toBe(55);
    expect(shouldRout(squad)).toBe(false);
    squad = applyCasualtyMorale(squad, 3);
    expect(squad.morale).toBe(10);
    expect(shouldRout(squad)).toBe(true);
    expect(clampMorale(-5)).toBe(0);
    expect(clampMorale(150)).toBe(100);
    expect(applyCasualtyMorale(baseSquad, 0)).toBe(baseSquad);

    const routed = routSquad(squad);
    expect(routed.targetSquadId).toBeNull();
    expect(routed.morale).toBe(squad.morale);
  });

  it('脱离战斗后士气逐 tick 恢复至上限', () => {
    const calm = routSquad({ ...baseSquad, morale: 20 });
    expect(recoverMorale(calm).morale).toBe(21);
    expect(recoverMorale(baseSquad)).toBe(baseSquad);
    let recovered: SquadState = { ...baseSquad, morale: 99, targetSquadId: null };
    for (let tick = 0; tick < 5; tick += 1) recovered = recoverMorale(recovered);
    expect(recovered.morale).toBe(100);
  });
});
