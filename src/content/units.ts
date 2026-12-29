/** 单位注册表骨架：M3-06 起首次登记预置角色单位，本工作包不登记条目。 */

import type { ContentId } from '../contracts/ids.ts';
import type { ContentEntry } from './registry.ts';

export interface UnitDef extends ContentEntry {
  readonly family: 'units';
  readonly nameKey: string;
}

export const UNITS: readonly UnitDef[] = [];

export function getUnit(id: ContentId): UnitDef | undefined {
  return UNITS.find((unit) => unit.id === id);
}
