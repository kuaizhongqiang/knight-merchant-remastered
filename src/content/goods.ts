/** 货物内容定义：M4-01 首次登记生产链与金币链货物（Q-20=C 金币为普通货物，Q-20a=A 两步链中间产物）。 */

import type { ContentId } from '../contracts/ids.ts';
import type { ContentEntry } from './registry.ts';

export interface GoodDef extends ContentEntry {
  readonly family: 'goods';
  readonly nameKey: string;
}

export const GOODS: readonly GoodDef[] = [
  { id: 'base:wood', family: 'goods', nameKey: 'content.good.wood' },
  { id: 'base:stone', family: 'goods', nameKey: 'content.good.stone' },
  { id: 'base:plank', family: 'goods', nameKey: 'content.good.plank' },
  { id: 'base:wheat', family: 'goods', nameKey: 'content.good.wheat' },
  { id: 'base:flour', family: 'goods', nameKey: 'content.good.flour' },
  { id: 'base:bread', family: 'goods', nameKey: 'content.good.bread' },
  { id: 'base:gold_ore', family: 'goods', nameKey: 'content.good.gold_ore' },
  { id: 'base:gold', family: 'goods', nameKey: 'content.good.gold' },
  { id: 'base:iron_ore', family: 'goods', nameKey: 'content.good.iron_ore' },
  { id: 'base:iron', family: 'goods', nameKey: 'content.good.iron' },
  { id: 'base:weapon', family: 'goods', nameKey: 'content.good.weapon' },
];

export function getGood(id: ContentId): GoodDef | undefined {
  return GOODS.find((good) => good.id === id);
}
