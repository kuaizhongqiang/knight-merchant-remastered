#!/usr/bin/env node
/** M2-04: 运行时资产清单过滤（生产构建只选 approved；开发服务器可加载占位与样张）。 */
import { existsSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const VIRTUAL_MODULE_ID = 'virtual:kmr-runtime-assets';
export const RESOLVED_VIRTUAL_MODULE_ID = '\0virtual:kmr-runtime-assets';
export const VALID_MODES = new Set(['production', 'development']);

/** 规范化为 POSIX 相对路径，避免 Windows 分隔符影响比较。 */
export function normalizePath(value) {
  return String(value).replace(/\\/g, '/');
}

/**
 * 生产构建排除所有非 approved 条目；开发模式允许 planned 的占位与样张，始终排除 deprecated。
 * 仅用于 Mockup 的条目与仅位于源目录（assets/source/）的参考标尺条目两种模式均排除。
 * @param {{ status?: string, stage?: string, runtime_paths?: string[] }} entry
 * @param {'production' | 'development'} mode
 */
export function isRuntimeAssetAllowed(entry, mode) {
  if (!VALID_MODES.has(mode)) {
    throw new Error(`未知运行时资产模式：${String(mode)}`);
  }
  // 仅用于界面 Mockup 或源目录（参考标尺/源文件）的条目不进入游戏运行时图集与虚拟清单。
  const paths = Array.isArray(entry.runtime_paths) ? entry.runtime_paths.map(normalizePath) : [];
  if (
    paths.length > 0 &&
    paths.every((path) => path.startsWith('mockups/') || path.startsWith('assets/source/'))
  ) {
    return false;
  }
  if (entry.status === 'approved') return true;
  if (mode === 'development' && entry.status === 'planned') {
    return entry.stage === 'placeholder' || entry.stage === 'sample';
  }
  return false;
}

export function selectRuntimeAssets(manifest, options = {}) {
  const { mode = 'production' } = options;
  if (!VALID_MODES.has(mode)) {
    throw new Error(`未知运行时资产模式：${String(mode)}`);
  }
  const parsed = typeof manifest === 'string' ? JSON.parse(manifest) : manifest;
  if (!parsed || !Array.isArray(parsed.assets)) {
    throw new Error('assets.json：assets 必须为数组');
  }
  const sorted = [...parsed.assets].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const entries = [];
  const excluded = [];
  for (const entry of sorted) {
    if (isRuntimeAssetAllowed(entry, mode)) {
      entries.push({
        id: entry.id,
        kind: entry.kind ?? 'image',
        status: entry.status,
        stage: entry.stage ?? null,
        paths: [...entry.runtime_paths].map(normalizePath),
      });
    } else {
      excluded.push({
        id: entry.id,
        status: entry.status,
        stage: entry.stage ?? null,
        paths: [...entry.runtime_paths].map(normalizePath),
      });
    }
  }
  return { mode, entries, excluded };
}

export function selectRuntimeAssetsFile(root = process.cwd(), options = {}) {
  const manifestPath = resolve(root, 'assets/manifest/assets.json');
  return selectRuntimeAssets(readFileSync(manifestPath, 'utf8'), options);
}

/** 生成给打包器消费的虚拟模块代码。字体由 CSS @font-face 加载，不进入纹理清单（Issue #166）。 */
export function renderRuntimeAssetsModule(selection) {
  const excluded = selection.mode === 'production' ? [] : selection.excluded;
  const runtimeEntries = selection.entries.filter((entry) => entry.kind !== 'font');
  return `export const runtimeAssets = ${JSON.stringify(runtimeEntries, null, 2)};\nexport const excludedRuntimeAssets = ${JSON.stringify(excluded, null, 2)};\n`;
}

/** 将生产模式选中的非字体运行时资产按原相对路径发射到产物目录；字体由 CSS 引用并统一哈希输出。 */
export function emitSelectedAssets(selection, assetRoot, emitFile) {
  const emitted = new Set();
  for (const entry of selection.entries) {
    if (entry.kind === 'font') continue;
    for (const path of entry.paths) {
      if (emitted.has(path)) continue;
      const fullPath = resolve(assetRoot, path);
      if (!existsSync(fullPath)) {
        throw new Error(`生产构建缺少已批准资产文件：${path}`);
      }
      emitFile({ type: 'asset', fileName: normalizePath(path), source: readFileSync(fullPath) });
      emitted.add(path);
    }
  }
  return [...emitted];
}

/** Vite 插件：注入器皿化清单，并在生产构建拒绝任何非 approved 资产进入产物。 */
export function runtimeAssetsPlugin(options = {}) {
  const { root = process.cwd(), mode = 'production' } = options;
  let selection = selectRuntimeAssetsFile(root, { mode });
  const excludedPaths = new Set(selection.excluded.flatMap((entry) => entry.paths));
  const excludedBasenames = new Set(
    selection.excluded.flatMap((entry) => entry.paths.map((path) => basename(path))),
  );
  return {
    name: 'kmr-runtime-assets',
    config(_config, env) {
      const effectiveMode =
        env.command === 'build' ? 'production' : mode === 'development' ? 'development' : mode;
      selection = selectRuntimeAssetsFile(root, { mode: effectiveMode });
      excludedPaths.clear();
      excludedBasenames.clear();
      for (const entry of selection.excluded) {
        for (const path of entry.paths) {
          excludedPaths.add(path);
          excludedBasenames.add(basename(path));
        }
      }
      return {
        define: {
          __KMR_RUNTIME_ASSET_MODE__: JSON.stringify(effectiveMode),
        },
      };
    },
    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) return RESOLVED_VIRTUAL_MODULE_ID;
      if (selection.mode === 'production') {
        const normalized = normalizePath(id);
        if (excludedPaths.has(normalized) || excludedBasenames.has(basename(normalized))) {
          throw new Error(`生产构建禁止引入非 approved 资产：${id}`);
        }
      }
      return null;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_MODULE_ID) return renderRuntimeAssetsModule(selection);
      return null;
    },
    generateBundle(_outputOptions, bundle) {
      if (selection.mode !== 'production') return;
      for (const fileName of Object.keys(bundle)) {
        if (excludedBasenames.has(basename(fileName))) {
          throw new Error(`生产产物包含非 approved 资产：${fileName}`);
        }
      }
      const fontPaths = new Set(
        selection.entries
          .filter((entry) => entry.kind === 'font')
          .flatMap((entry) => entry.paths)
          .map((path) => basename(path)),
      );
      for (const fileName of Object.keys(bundle)) {
        if (fontPaths.has(basename(fileName))) {
          throw new Error(`生产产物重复打包字体（应由 CSS @font-face 统一引用）：${fileName}`);
        }
      }
      emitSelectedAssets(selection, root, (asset) => this.emitFile(asset));
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2] === 'development' ? 'development' : 'production';
  const selection = selectRuntimeAssetsFile(process.cwd(), { mode });
  console.log(
    `运行时资产清单（${mode}）：允许 ${selection.entries.length} 项，排除 ${selection.excluded.length} 项`,
  );
}
