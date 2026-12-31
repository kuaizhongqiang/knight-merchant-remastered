/**
 * 货物内容定义：M4-01 首次登记生产链与金币链货物（Q-20=C 金币为普通货物，Q-20a=A 两步链中间产物）。
 * 2026-12-31（#167）：保留既有 ID 与顺序，追加原版 Ware Types（KMR 索引 5/8/12–27）货物；
 * `base:weapon` 为我方通用武器（原版拆分为手斧/长剑/长矛/长枪/长弓/弩等，保留兼容）；
 * `base:grapes` 为葡萄园原料中间产物（原创，原版仓库货物表无此项）。
 */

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
  { id: 'base:coal', family: 'goods', nameKey: 'content.good.coal' },
  { id: 'base:wine', family: 'goods', nameKey: 'content.good.wine' },
  { id: 'base:leather', family: 'goods', nameKey: 'content.good.leather' },
  { id: 'base:sausage', family: 'goods', nameKey: 'content.good.sausage' },
  { id: 'base:pig', family: 'goods', nameKey: 'content.good.pig' },
  { id: 'base:skin', family: 'goods', nameKey: 'content.good.skin' },
  { id: 'base:wooden_shield', family: 'goods', nameKey: 'content.good.wooden_shield' },
  { id: 'base:long_shield', family: 'goods', nameKey: 'content.good.long_shield' },
  { id: 'base:leather_armor', family: 'goods', nameKey: 'content.good.leather_armor' },
  { id: 'base:iron_armament', family: 'goods', nameKey: 'content.good.iron_armament' },
  { id: 'base:handaxe', family: 'goods', nameKey: 'content.good.handaxe' },
  { id: 'base:longsword', family: 'goods', nameKey: 'content.good.longsword' },
  { id: 'base:lance', family: 'goods', nameKey: 'content.good.lance' },
  { id: 'base:pike', family: 'goods', nameKey: 'content.good.pike' },
  { id: 'base:longbow', family: 'goods', nameKey: 'content.good.longbow' },
  { id: 'base:crossbow', family: 'goods', nameKey: 'content.good.crossbow' },
  { id: 'base:horse', family: 'goods', nameKey: 'content.good.horse' },
  { id: 'base:fish', family: 'goods', nameKey: 'content.good.fish' },
  { id: 'base:grapes', family: 'goods', nameKey: 'content.good.grapes' },
];

export function getGood(id: ContentId): GoodDef | undefined {
  return GOODS.find((good) => good.id === id);
}
