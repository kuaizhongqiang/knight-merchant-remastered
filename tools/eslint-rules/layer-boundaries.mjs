/** 本地轻量 ESLint 插件：按 docs/ARCHITECTURE.md 分层表检查依赖方向与 core 公开入口。 */

const REACT_MODULES = new Set(['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime']);
const PIXI_MODULES = new Set(['pixi.js']);

/** contracts 全部文件均为公开契约；其余层仅 index.ts 为公开入口。 */
const PUBLIC_ENTRY_LAYERS = new Set(['contracts', 'content', 'core', 'render', 'ui']);

const ALLOWED = {
  contracts: { contracts: 'any' },
  core: { contracts: 'any', core: 'any' },
  content: { contracts: 'any', content: 'any' },
  render: { contracts: 'any', render: 'any', pixi: true },
  ui: { contracts: 'any', ui: 'any', react: true },
  app: {
    contracts: 'any',
    core: 'public',
    content: 'public',
    render: 'public',
    ui: 'public',
    app: 'any',
    pixi: true,
    react: true,
    external: true,
  },
  tools: {
    contracts: 'any',
    core: 'public',
    content: 'public',
    tools: 'any',
    node: true,
    external: true,
  },
  scripts: { scripts: 'any', tools: 'public', node: true, external: true },
  tests: {
    contracts: 'any',
    core: 'any',
    content: 'any',
    render: 'any',
    ui: 'any',
    app: 'any',
    tools: 'any',
    scripts: 'any',
    pixi: true,
    react: true,
    node: true,
    external: true,
  },
};

function normalizePath(value) {
  return value.replace(/\\/g, '/');
}

function layerOf(relativePath) {
  if (relativePath.startsWith('src/contracts/')) return 'contracts';
  if (relativePath.startsWith('src/core/')) return 'core';
  if (relativePath.startsWith('src/content/')) return 'content';
  if (relativePath.startsWith('src/render/')) return 'render';
  if (relativePath.startsWith('src/ui/')) return 'ui';
  if (relativePath.startsWith('src/app/') || relativePath === 'src/App.tsx') return 'app';
  if (relativePath.startsWith('tools/')) return 'tools';
  if (relativePath.startsWith('scripts/')) return 'scripts';
  if (relativePath.startsWith('tests/')) return 'tests';
  return null;
}

function isPublicEntry(relativePath, layer) {
  if (layer === 'contracts') return true;
  if (!PUBLIC_ENTRY_LAYERS.has(layer)) return false;
  return relativePath === `src/${layer}/index.ts`;
}

function classifySource(relativeFrom, source) {
  if (source.startsWith('node:')) return { key: 'node' };
  if (REACT_MODULES.has(source)) return { key: 'react' };
  if (PIXI_MODULES.has(source)) return { key: 'pixi' };
  if (source.startsWith('.') || source.startsWith('/')) {
    const joined = source.startsWith('/')
      ? source.slice(1)
      : normalizePath(`${relativeFrom.slice(0, relativeFrom.lastIndexOf('/') + 1)}${source}`);
    const segments = [];
    for (const segment of joined.split('/')) {
      if (segment === '' || segment === '.') continue;
      if (segment === '..') segments.pop();
      else segments.push(segment);
    }
    const target = segments.join('/');
    const layer = layerOf(target);
    return {
      key: layer,
      isPublic: layer !== null && isPublicEntry(target, layer),
      target,
    };
  }
  return { key: 'external', target: source };
}

function checkImport(context, source, node, root) {
  const filename = normalizePath(context.filename ?? '');
  const relativeFrom =
    root && filename.toLowerCase().startsWith(`${root.toLowerCase()}/`)
      ? filename.slice(root.length + 1)
      : filename;
  const fromLayer = layerOf(relativeFrom);
  if (fromLayer === null || fromLayer === 'tests') return;

  const target = classifySource(relativeFrom, source);
  const policy = ALLOWED[fromLayer];
  const permission = target.key === null ? undefined : policy?.[target.key];

  if (permission === true || permission === 'any') return;
  if (permission === 'public' && target.isPublic) return;
  if (fromLayer === 'scripts' && target.key === 'external') return;

  const reason =
    target.key === null
      ? `分层白名单禁止导入仓库外路径：${source}`
      : permission === 'public'
        ? `只允许导入 ${target.key} 层公开入口（src/${target.key}/index.ts）：${source}`
        : `分层白名单禁止 ${fromLayer} 层导入 ${target.key ?? '外部模块'}：${source}`;
  context.report({ node, message: reason });
}

export const layerBoundaries = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce src layer dependency whitelist and ADR-0007 tools public-entry boundary',
    },
    schema: [
      {
        type: 'object',
        properties: { root: { type: 'string' } },
        additionalProperties: false,
      },
    ],
    messages: {},
  },
  create(context) {
    const rootOption = context.options[0]?.root;
    const root = rootOption ? normalizePath(rootOption).replace(/\/$/, '') : '';
    return {
      ImportDeclaration(node) {
        checkImport(context, node.source.value, node, root);
      },
      ExportNamedDeclaration(node) {
        if (node.source) checkImport(context, node.source.value, node, root);
      },
      ExportAllDeclaration(node) {
        checkImport(context, node.source.value, node, root);
      },
      ImportExpression(node) {
        if (node.source.type === 'Literal' && typeof node.source.value === 'string') {
          checkImport(context, node.source.value, node, root);
        }
      },
    };
  },
};

export const layerBoundariesPlugin = {
  rules: {
    'layer-boundaries': layerBoundaries,
  },
};
