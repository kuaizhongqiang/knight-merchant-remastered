/** 阵型位置与修正：line（线列）偏防御、wedge（楔形）偏进攻，位置相对小队锚点确定性生成。 */

import type { GridPoint, SquadState } from '../domain.ts';

export type FormationKind = SquadState['formation'];

export function formationOffsets(formation: FormationKind, count: number): readonly GridPoint[] {
  const offsets: GridPoint[] = [];
  if (formation === 'line') {
    const half = Math.floor((count - 1) / 2);
    for (let index = 0; index < count; index += 1) {
      offsets.push({ x: index - half, y: 0 });
    }
    return offsets;
  }
  // wedge：奇数行递增展开
  let row = 0;
  while (offsets.length < count) {
    const rowWidth = row * 2 + 1;
    for (let column = 0; column < rowWidth && offsets.length < count; column += 1) {
      offsets.push({ x: column - row, y: row });
    }
    row += 1;
    if (row > count + 1) break;
  }
  return offsets;
}

export function formationPositions(
  squad: Pick<SquadState, 'x' | 'y' | 'formation'>,
  count: number,
): readonly GridPoint[] {
  return formationOffsets(squad.formation, count).map((offset) => ({
    x: squad.x + offset.x,
    y: squad.y + offset.y,
  }));
}

export function formationAttackBonus(formation: FormationKind): number {
  return formation === 'wedge' ? 1 : 0;
}

export function formationDefenseBonus(formation: FormationKind): number {
  return formation === 'line' ? 1 : 0;
}
