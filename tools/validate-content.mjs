#!/usr/bin/env node
/** 内容包加载诊断（方案 A：直接 import TS 源码的 .ts 路径）。 */
import {
  getContentPack,
  validateContentPack,
  validateContentReachability,
  versus01Map,
} from '../src/content/index.ts';

const pack = getContentPack();
const failures = [...validateContentPack(pack), ...validateContentReachability(pack, versus01Map)];
if (failures.length > 0) {
  console.error(`内容包校验失败（${failures.length} 项）：`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    `内容包校验通过：contentVersion=${pack.contentVersion}，条目 ${pack.entries.length}，引用 ${pack.references?.length ?? 0}`,
  );
}
