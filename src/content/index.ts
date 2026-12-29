/** 内容层公开入口：加载时不产生副作用，由 app 组合根调用 getContentPack。 */

import type { ContentPack } from './validate.ts';

export * from './registry.ts';
export * from './validate.ts';

export function getContentPack(): ContentPack {
  return { contentVersion: 'base-0.1.0', entries: [], references: [] };
}
