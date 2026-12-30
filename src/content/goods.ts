/** 货物注册表骨架：M4-01 起按 §0 首次登记生产链与金币链货物，本工作包不登记条目。 */

import type { ContentId } from '../contracts/ids.ts';
import type { ContentEntry } from './registry.ts';

export interface GoodDef extends ContentEntry {
  readonly family: 'goods';
  readonly nameKey: string;
}

export const GOODS: readonly GoodDef[] = [
  { id: 'base:wood', family: 'goods', nameKey: 'content.good.wood' },
];

export function getGood(id: ContentId): GoodDef | undefined {
  return GOODS.find((good) => good.id === id);
}
