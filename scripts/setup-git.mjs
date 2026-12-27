#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hooks = ['.githooks/pre-commit', '.githooks/pre-merge-commit', '.githooks/pre-push'];
const missing = hooks.filter((hook) => !existsSync(join(root, hook)));

if (missing.length > 0) {
  console.error(`无法启用 Git 钩子，缺少文件：${missing.join(', ')}`);
  process.exit(1);
}

try {
  execFileSync('git', ['config', '--local', 'core.hooksPath', '.githooks'], {
    cwd: root,
    encoding: 'utf8',
  });
  const configured = execFileSync('git', ['config', '--local', '--get', 'core.hooksPath'], {
    cwd: root,
    encoding: 'utf8',
  }).trim();
  if (configured !== '.githooks') {
    throw new Error(`core.hooksPath 设置后为 "${configured}"，期望 ".githooks"`);
  }
} catch (error) {
  console.error(`启用 Git 钩子失败：${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

console.log('Git 钩子已启用：core.hooksPath=.githooks');
console.log('- pre-commit：拒绝在 main 或分离头指针上提交，并运行仓库自检');
console.log('- pre-merge-commit：拒绝在 main 或分离头指针上生成本地合并提交');
console.log('- pre-push：拒绝直接推送 main');
console.log('远端规则集与必需检查仍是权威；禁止使用 --no-verify 绕过。');
