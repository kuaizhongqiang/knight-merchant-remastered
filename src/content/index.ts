/** 内容层公开入口：加载时不产生副作用，由 app 组合根调用 getContentPack。 */

import { baseContentPack } from './pack.ts';
import type { ContentPack } from './validate.ts';

export * from './registry.ts';
export * from './validate.ts';
export { baseContentPack } from './pack.ts';
export { getMessage, zhCN } from './i18n/zh-CN.ts';

export function getContentPack(): ContentPack {
  return baseContentPack;
}
