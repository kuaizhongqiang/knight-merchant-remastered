#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BASELINE_DOCS,
  DESIGN_INDEX_DOCS,
  PLAN_INDEX_DOCS,
  ROOT_INDEX_DOCS,
  validateBaselineDoc,
  validateIndexLinks,
  validateManifestJson,
} from './check-repo-lib.mjs';
import { validateAssetsFile } from '../tools/validate-assets.mjs';
import { validateAssetPlanFile } from '../tools/validate-asset-plan.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

const REQUIRED_FILES = [
  'README.md',
  'LICENSE',
  'AGENTS.md',
  'CONTRIBUTING.md',
  'CHANGELOG.md',
  'THIRD_PARTY_NOTICES.md',
  'package.json',
  'pnpm-lock.yaml',
  'tsconfig.json',
  'vite.config.ts',
  'vitest.config.ts',
  'eslint.config.js',
  '.prettierrc.json',
  '.prettierignore',
  '.nvmrc',
  '.gitignore',
  '.gitattributes',
  '.editorconfig',
  '.githooks/pre-commit',
  '.githooks/pre-merge-commit',
  '.githooks/pre-push',
  'docs/GAME_CONCEPT.md',
  'docs/ROADMAP.md',
  'docs/ARCHITECTURE.md',
  'docs/ART_DIRECTION.md',
  'docs/ASSET_POLICY.md',
  'docs/GOVERNANCE.md',
  'docs/design/README.md',
  'docs/design/01-game-design.md',
  'docs/design/02-modding.md',
  'docs/design/03-original-reference.md',
  'docs/design/00-document-system.md',
  'docs/design/_template-system-spec.md',
  'docs/reference/README.md',
  'docs/reference/_template.md',
  'docs/reference/kam-remake/README.md',
  'docs/reference/kam-remake/source-map.md',
  'docs/reference/kam-remake/snapshot.md',
  'docs/reference/kam-remake/coverage.md',
  'docs/reference/kam-remake/local-search.md',
  'docs/reference/original-manual.md',
  'docs/adr/0001-tech-baseline.md',
  'docs/adr/0002-tech-baseline.md',
  'docs/adr/0003-runtime-memory-and-ai.md',
  'docs/adr/0004-simulation-and-save.md',
  'docs/adr/0005-content-namespace.md',
  'docs/UX_CONTROLS.md',
  'docs/AUDIO_DIRECTION.md',
  'docs/TEST_AND_BENCHMARK.md',
  'docs/design/04-naming-i18n.md',
  'docs/plan/README.md',
  'docs/plan/01-planning-phase.md',
  'docs/plan/02-first-release.md',
  'docs/plan/03-follow-up.md',
  'docs/plan/assets-inventory.md',
  'docs/plan/art-pipeline.md',
  'docs/plan/verification-matrix.md',
  'docs/plan/open-questions.md',
  'docs/design/systems/simulation-core.md',
  'docs/design/systems/content-registry.md',
  'docs/design/systems/map-terrain.md',
  'docs/design/systems/roads-logistics.md',
  'docs/design/systems/construction.md',
  'docs/design/systems/economy-production.md',
  'docs/design/systems/units-movement.md',
  'docs/design/systems/population-food.md',
  'docs/design/systems/military-combat.md',
  'docs/design/systems/ai-standard.md',
  'docs/design/systems/versus-mode.md',
  'docs/design/systems/mission-mode.md',
  'docs/design/systems/cheat-console.md',
  'assets/manifest/README.md',
  'assets/manifest/assets.json',
  'assets/manifest/licenses/README.md',
  'assets/manifest/prompts/README.md',
  '.github/PULL_REQUEST_TEMPLATE.md',
  '.github/workflows/repo-check.yml',
  '.github/workflows/pr-policy.yml',
  '.github/workflows/quality.yml',
  '.github/scripts/pr-policy.mjs',
  'scripts/setup-git.mjs',
  'scripts/check-repo.mjs',
  'scripts/reference-sync.mjs',
  'scripts/reference-search.mjs',
  'scripts/reference-extract.py',
  'scripts/reference-manual.mjs',
  'scripts/reference-extract-lib.mjs',
  'src/contracts/ids.ts',
  'src/contracts/commands.ts',
  'src/contracts/events.ts',
  'src/contracts/snapshot.ts',
  'src/contracts/world.ts',
  'src/contracts/reservations.ts',
  'src/contracts/index.ts',
  'src/core/clock.ts',
  'src/core/command-queue.ts',
  'src/core/prng.ts',
  'src/core/fixed.ts',
  'src/core/state-hash.ts',
  'src/core/systems/slots.ts',
  'src/core/simulation.ts',
  'src/core/snapshot.ts',
  'src/core/save.ts',
  'src/core/migrate.ts',
  'src/core/index.ts',
  'tools/eslint-rules/layer-boundaries.mjs',
  'tools/bench-tick.mjs',
  'tools/bench-sim.mjs',
  'tests/golden/bootstrap.test.ts',
  'tests/golden/save-load.test.ts',
  'tests/fixtures/saves/v0-sample.json',
  'playwright.config.ts',
  'tools/validate-assets.mjs',
  'tools/validate-assets.d.mts',
  'tests/e2e/fixtures.ts',
  'tests/e2e/smoke.spec.ts',
  'tests/unit/validate-assets.test.ts',
];

const TEXT_EXTENSIONS = new Set([
  '.md',
  '.json',
  '.mjs',
  '.cjs',
  '.js',
  '.ts',
  '.tsx',
  '.jsx',
  '.css',
  '.html',
  '.yml',
  '.yaml',
  '.txt',
  '.toml',
]);

const TEXT_BASENAMES = new Set([
  '.gitignore',
  '.gitattributes',
  '.editorconfig',
  '.nvmrc',
  '.prettierignore',
  'LICENSE',
  'pre-commit',
  'pre-merge-commit',
  'pre-push',
]);

function isTextFile(file) {
  const basename = file.split('/').pop() ?? '';
  return TEXT_BASENAMES.has(basename) || TEXT_EXTENSIONS.has(extname(file).toLowerCase());
}

function normalizePath(file) {
  return file.split(sep).join('/');
}

for (const file of REQUIRED_FILES) {
  if (!existsSync(join(root, file))) {
    failures.push(`缺少必需文件：${file}`);
  }
}

let files = [];
try {
  const output = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { cwd: root, encoding: 'utf8' },
  );
  files = [...new Set(output.split('\0').filter(Boolean))];
} catch (error) {
  failures.push(
    `无法列出仓库文件（需要 Git 与完整的 .git 目录）：${error instanceof Error ? error.message : String(error)}`,
  );
}

let textFileCount = 0;
let linkCount = 0;

for (const file of files) {
  const fullPath = join(root, file);
  if (!existsSync(fullPath) || !statSync(fullPath).isFile()) {
    continue;
  }
  if (!isTextFile(file)) {
    continue;
  }

  let content;
  try {
    content = readFileSync(fullPath, 'utf8');
  } catch (error) {
    failures.push(`无法读取文本文件 ${file}：${error instanceof Error ? error.message : String(error)}`);
    continue;
  }
  textFileCount += 1;

  if (content.includes('\uFEFF')) {
    failures.push(`${file}：包含 UTF-8 BOM`);
  }
  if (content.includes('\r')) {
    failures.push(`${file}：使用了 CRLF/CR 换行，请改为 LF`);
  }
  if (content.length > 0 && !content.endsWith('\n')) {
    failures.push(`${file}：文件末尾缺少换行`);
  }
  if (content.endsWith('\n\n')) {
    failures.push(`${file}：文件末尾有多余空行`);
  }

  const lines = content.split('\n');
  lines.forEach((line, index) => {
    if (/[ \t]+$/.test(line)) {
      failures.push(`${file}:${index + 1}：行尾有多余空白`);
    }
  });

  if (extname(file).toLowerCase() !== '.md') {
    continue;
  }

  const withoutFences = content
    .replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm, '')
    .replace(/^~~~[^\n]*\n[\s\S]*?^~~~[ \t]*$/gm, '');
  const withoutInlineCode = withoutFences.replace(/`[^`\n]*`/g, '');
  const linkPattern = /!?\[[^\]]*\]\(([^)\n]+)\)/g;
  let match;
  while ((match = linkPattern.exec(withoutInlineCode)) !== null) {
    let target = match[1].trim();
    if (target.startsWith('<') && target.endsWith('>')) {
      target = target.slice(1, -1).trim();
    } else {
      const withTitle = target.match(/^(\S+)\s+["'(].*$/);
      if (withTitle) {
        target = withTitle[1];
      }
    }
    if (!target || target.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(target)) {
      continue;
    }
    if (target.startsWith('//')) {
      continue;
    }

    const pathPart = target.split(/[?#]/)[0];
    if (!pathPart) {
      continue;
    }

    linkCount += 1;
    let decoded;
    try {
      decoded = decodeURIComponent(pathPart);
    } catch {
      failures.push(`${file}：链接路径无法解码 → ${pathPart}`);
      continue;
    }

    const resolvedTarget = decoded.startsWith('/')
      ? resolve(root, decoded.slice(1))
      : resolve(dirname(fullPath), decoded);
    const relativeTarget = normalizePath(relative(root, resolvedTarget));
    if (relativeTarget === '..' || relativeTarget.startsWith('../')) {
      failures.push(`${file}：本地链接指向仓库之外 → ${pathPart}`);
      continue;
    }
    if (!existsSync(resolvedTarget)) {
      failures.push(`${file}：本地链接目标不存在 → ${pathPart}`);
    }
  }
}

const packagePath = join(root, 'package.json');
if (existsSync(packagePath)) {
  try {
    const pkg = JSON.parse(readFileSync(packagePath, 'utf8'));
    if (pkg.private !== true) {
      failures.push('package.json：private 必须为 true，避免误发布');
    }
    if (pkg.license !== 'MIT') {
      failures.push('package.json：license 必须与 LICENSE 一致（MIT）');
    }
    if (pkg.type !== 'module') {
      failures.push('package.json：type 必须为 module');
    }
    const requiredScripts = [
      'check:repo',
      'setup:git',
      'prepare',
      'dev',
      'build',
      'lint',
      'format:check',
      'typecheck',
      'test',
      'check',
      'reference:sync',
      'reference:search',
      'reference:manual',
    ];
    for (const scriptName of requiredScripts) {
      if (typeof pkg.scripts?.[scriptName] !== 'string' || pkg.scripts[scriptName].trim() === '') {
        failures.push(`package.json：缺少必需脚本 ${scriptName}`);
      }
    }
  } catch (error) {
    failures.push(`package.json：无法解析（${error instanceof Error ? error.message : String(error)}）`);
  }
}

const licensePath = join(root, 'LICENSE');
if (existsSync(licensePath) && !readFileSync(licensePath, 'utf8').startsWith('MIT License')) {
  failures.push('LICENSE：文件开头不是 MIT License');
}

for (const doc of BASELINE_DOCS) {
  const fullPath = join(root, doc);
  if (!existsSync(fullPath)) {
    continue;
  }
  for (const problem of validateBaselineDoc(readFileSync(fullPath, 'utf8'))) {
    failures.push(`${doc}：${problem}`);
  }
}

const manifestPath = join(root, 'assets/manifest/assets.json');
if (existsSync(manifestPath)) {
  for (const problem of validateManifestJson(readFileSync(manifestPath, 'utf8'))) {
    failures.push(problem);
  }
  for (const problem of validateAssetsFile(root)) {
    failures.push(problem);
  }
}

// Issue #190：资产计划/资源行/图标与 src/content 自动对账（失败输出缺失/多余 ID）。
failures.push(...validateAssetPlanFile(root));

const readmePath = join(root, 'README.md');
if (existsSync(readmePath)) {
  failures.push(
    ...validateIndexLinks(readFileSync(readmePath, 'utf8'), ROOT_INDEX_DOCS, 'README.md'),
  );
}

const designIndexPath = join(root, 'docs/design/README.md');
if (existsSync(designIndexPath)) {
  failures.push(
    ...validateIndexLinks(
      readFileSync(designIndexPath, 'utf8'),
      DESIGN_INDEX_DOCS,
      'docs/design/README.md',
    ),
  );
}

const planIndexPath = join(root, 'docs/plan/README.md');
if (existsSync(planIndexPath)) {
  failures.push(
    ...validateIndexLinks(
      readFileSync(planIndexPath, 'utf8'),
      PLAN_INDEX_DOCS,
      'docs/plan/README.md',
    ),
  );
}

if (failures.length > 0) {
  console.error(`仓库自检失败（${failures.length} 项）：`);
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exitCode = 1;
} else {
  console.log(`仓库自检通过：检查 ${files.length} 个文件，其中 ${textFileCount} 个文本文件；校验 ${linkCount} 个本地链接。`);
}
