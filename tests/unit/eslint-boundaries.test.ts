import { ESLint, Linter } from 'eslint';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { layerBoundaries } from '../../tools/eslint-rules/layer-boundaries.mjs';

const root = resolve(process.cwd());
const linter = new Linter({ configType: 'flat' });

function lintLayer(filename: string, code: string): string[] {
  return linter
    .verify(
      code,
      [
        {
          files: ['**/*.ts', '**/*.tsx', '**/*.mjs'],
          plugins: { kmr: { rules: { 'layer-boundaries': layerBoundaries } } },
          rules: { 'kmr/layer-boundaries': ['error', { root }] },
          languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
        },
      ],
      resolve(root, filename),
    )
    .map((message) => message.message);
}

describe('分层依赖白名单规则', () => {
  const validCases: readonly [string, string][] = [
    ['src/core/simulation.ts', "import { isValidContentId } from '../contracts/ids.ts';"],
    ['src/core/simulation.ts', "import { createClock } from './clock.ts';"],
    ['src/content/goods.ts', "import { makeContentId } from '../contracts/ids.ts';"],
    ['src/render/camera.ts', "import { Container } from 'pixi.js';"],
    ['src/ui/hud.tsx', "import { useState } from 'react';"],
    ['src/app/bootstrap.ts', "import { createSimulation } from '../core/index.ts';"],
    ['tools/bench-tick.mjs', "import { createSimulation } from '../src/core/index.ts';"],
    ['tools/bench-tick.mjs', "import { makeContentId } from '../src/contracts/ids.ts';"],
    ['tools/validate-content.mjs', "import { createRegistry } from '../src/content/index.ts';"],
    ['tools/bench-tick.mjs', "import { readFileSync } from 'node:fs';"],
  ];

  it.each(validCases)('放行合法导入 %s → %s', (filename, code) => {
    expect(lintLayer(filename, code)).toEqual([]);
  });

  const invalidCases: readonly [string, string][] = [
    ['src/core/simulation.ts', "import { createRegistry } from '../content/registry.ts';"],
    ['src/core/simulation.ts', "import { readFileSync } from 'node:fs';"],
    ['src/core/simulation.ts', "import { Application } from 'pixi.js';"],
    ['src/ui/hud.tsx', "import { createSimulation } from '../core/simulation.ts';"],
    ['src/ui/hud.tsx', "import { Application } from 'pixi.js';"],
    ['tools/bench-tick.mjs', "import { createSimulation } from '../src/core/simulation.ts';"],
    ['tools/bench-tick.mjs', "import { App } from '../src/app/bootstrap.ts';"],
    ['tools/bench-tick.mjs', "import { createRenderer } from '../src/render/renderer.ts';"],
    ['tools/bench-tick.mjs', "import { App } from '../src/ui/hud.tsx';"],
  ];

  it.each(invalidCases)('拒绝越界导入 %s → %s', (filename, code) => {
    const messages = lintLayer(filename, code);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(/分层白名单禁止|只允许导入/);
  });
});

describe('core 纯度与仓库 ESLint 配置', () => {
  const eslint = new ESLint({
    overrideConfigFile: resolve(root, 'eslint.config.js'),
  });

  async function messagesFor(filename: string, code: string): Promise<string[]> {
    const [result] = await eslint.lintText(code, {
      filePath: resolve(root, filename),
    });
    return (result?.messages ?? []).map((message) => message.message);
  }

  it('拒绝 core 中的系统时钟、随机数与 DOM 全局', async () => {
    const messages = await messagesFor(
      'src/core/purity-check.ts',
      [
        'export function bad() {',
        '  const now = Date.now();',
        '  const rnd = Math.random();',
        '  const t = performance.now();',
        '  return [now, rnd, t, window, document, localStorage];',
        '}',
      ].join('\n'),
    );
    expect(messages.join('\n')).toContain('系统时钟');
    expect(messages.join('\n')).toContain('未播种随机数');
    expect(messages.join('\n')).toContain('window');
    expect(messages.join('\n')).toContain('document');
    expect(messages.join('\n')).toContain('localStorage');
  });

  it('放行 core 对 contracts 与内部模块的导入', async () => {
    const messages = await messagesFor(
      'src/core/purity-check.ts',
      [
        "import { isValidContentId } from '../contracts/ids.ts';",
        "import { createClock } from './clock.ts';",
        'export function check(id: string) { return isValidContentId(id) && createClock().speed === 1; }',
      ].join('\n'),
    );
    expect(messages).toEqual([]);
  });
});
