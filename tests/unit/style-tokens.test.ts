import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();

const NAMED_COLORS = [
  'aliceblue',
  'antiquewhite',
  'aqua',
  'aquamarine',
  'azure',
  'beige',
  'bisque',
  'black',
  'blanchedalmond',
  'blue',
  'blueviolet',
  'brown',
  'burlywood',
  'cadetblue',
  'chartreuse',
  'chocolate',
  'coral',
  'cornflowerblue',
  'cornsilk',
  'crimson',
  'cyan',
  'darkblue',
  'darkcyan',
  'darkgoldenrod',
  'darkgray',
  'darkgreen',
  'darkgrey',
  'darkkhaki',
  'darkmagenta',
  'darkolivegreen',
  'darkorange',
  'darkorchid',
  'darkred',
  'darksalmon',
  'darkseagreen',
  'darkslateblue',
  'darkslategray',
  'darkslategrey',
  'darkturquoise',
  'darkviolet',
  'deeppink',
  'deepskyblue',
  'dimgray',
  'dimgrey',
  'dodgerblue',
  'firebrick',
  'floralwhite',
  'forestgreen',
  'fuchsia',
  'gainsboro',
  'ghostwhite',
  'gold',
  'goldenrod',
  'gray',
  'green',
  'greenyellow',
  'grey',
  'honeydew',
  'hotpink',
  'indianred',
  'indigo',
  'ivory',
  'khaki',
  'lavender',
  'lavenderblush',
  'lawngreen',
  'lemonchiffon',
  'lightblue',
  'lightcoral',
  'lightcyan',
  'lightgoldenrodyellow',
  'lightgray',
  'lightgreen',
  'lightgrey',
  'lightpink',
  'lightsalmon',
  'lightseagreen',
  'lightskyblue',
  'lightslategray',
  'lightslategrey',
  'lightsteelblue',
  'lightyellow',
  'lime',
  'limegreen',
  'linen',
  'magenta',
  'maroon',
  'mediumaquamarine',
  'mediumblue',
  'mediumorchid',
  'mediumpurple',
  'mediumseagreen',
  'mediumslateblue',
  'mediumspringgreen',
  'mediumturquoise',
  'mediumvioletred',
  'midnightblue',
  'mintcream',
  'mistyrose',
  'moccasin',
  'navajowhite',
  'navy',
  'oldlace',
  'olive',
  'olivedrab',
  'orange',
  'orangered',
  'orchid',
  'palegoldenrod',
  'palegreen',
  'paleturquoise',
  'palevioletred',
  'papayawhip',
  'peachpuff',
  'peru',
  'pink',
  'plum',
  'powderblue',
  'purple',
  'rebeccapurple',
  'red',
  'rosybrown',
  'royalblue',
  'saddlebrown',
  'salmon',
  'sandybrown',
  'seagreen',
  'seashell',
  'sienna',
  'silver',
  'skyblue',
  'slateblue',
  'slategray',
  'slategrey',
  'snow',
  'springgreen',
  'steelblue',
  'tan',
  'teal',
  'thistle',
  'tomato',
  'turquoise',
  'violet',
  'wheat',
  'white',
  'whitesmoke',
  'yellow',
  'yellowgreen',
];

const ALLOWED_COLOR_WORDS = new Set([
  'transparent',
  'currentcolor',
  'inherit',
  'initial',
  'unset',
  'none',
  'auto',
  'normal',
  'solid',
  'dashed',
  'dotted',
  'double',
  'groove',
  'ridge',
  'inset',
  'outset',
  'hidden',
  'visible',
  'revert',
  'revert-layer',
]);

const COLOR_PROPERTY =
  /^(color|background|background-color|background-image|border|border-[a-z-]+|outline|outline-[a-z-]+|box-shadow|text-shadow|fill|stroke|stop-color|flood-color|lighting-color|text-decoration-color|text-emphasis-color|accent-color|caret-color|column-rule-color|scrollbar-color)$/i;

const TOKEN_GUARDED_PROPERTIES = new Set([
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'gap',
  'row-gap',
  'column-gap',
  'border-radius',
  'box-shadow',
  'font-size',
  'line-height',
]);

function walk(dir: string, extensions: string[]): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.' || name === '..') continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...walk(full, extensions));
    } else if (extensions.some((ext) => name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '');
}

function unVar(value: string): string {
  let prev = '';
  let next = value;
  let guard = 0;
  while (next !== prev && guard < 10) {
    prev = next;
    next = next.replace(/var\([^()]*(?:\([^()]*\)[^()]*)*\)/g, ' ');
    guard += 1;
  }
  return next;
}

function hasColorLiteral(value: string): boolean {
  const stripped = unVar(value)
    .replace(/url\([^)]*\)/g, ' ')
    .replace(/"[^"]*"|'[^']*'/g, ' ');
  if (/#[0-9a-fA-F]{3,8}\b/.test(stripped)) return true;
  if (/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|color)\s*\(/i.test(stripped)) return true;
  const words = stripped.toLowerCase().match(/[a-z][a-z-]*/g) ?? [];
  return words.some((word) => NAMED_COLORS.includes(word) && !ALLOWED_COLOR_WORDS.has(word));
}

type CssIssue = { file: string; line: number; message: string };

function checkCssText(css: string, file: string, isSharedComponents: boolean): CssIssue[] {
  const issues: CssIssue[] = [];
  const text = stripComments(css);
  const declaration = /([-a-zA-Z_][\w-]*)\s*:\s*([^;{}]+);/g;
  let match: RegExpExecArray | null;
  while ((match = declaration.exec(text))) {
    const prop = (match[1] ?? '').toLowerCase();
    const value = match[2] ?? '';
    const line = text.slice(0, match.index).split('\n').length;
    if (COLOR_PROPERTY.test(prop)) {
      if (hasColorLiteral(value)) {
        issues.push({ file, line, message: prop + ': ' + value.trim() });
      }
      const words =
        unVar(value)
          .toLowerCase()
          .match(/[a-z][a-z-]*/g) ?? [];
      for (const word of words) {
        if (NAMED_COLORS.includes(word) && !ALLOWED_COLOR_WORDS.has(word)) {
          issues.push({ file, line, message: prop + ': ' + value.trim() });
          break;
        }
      }
    }
    if (
      prop === 'font-family' &&
      !/^\s*(inherit|initial|unset|var\(--km-font-family-)/i.test(value)
    ) {
      issues.push({
        file,
        line,
        message: 'font-family 必须使用 var(--km-font-family-*)：' + value.trim(),
      });
    }
    if (isSharedComponents && TOKEN_GUARDED_PROPERTIES.has(prop)) {
      const leftover = unVar(value).replace(/calc\([^)]*\)/g, ' ');
      if (/\d(?:\.\d+)?(?:px|rem|em|%|vh|vw)\b/.test(leftover)) {
        issues.push({
          file,
          line,
          message: '共享组件属性必须走 token：' + prop + ': ' + value.trim(),
        });
      }
    }
  }
  return issues;
}

function checkHtml(html: string, file: string): CssIssue[] {
  const issues: CssIssue[] = [];
  const styleBlocks = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let block: RegExpExecArray | null;
  while ((block = styleBlocks.exec(html))) {
    issues.push(...checkCssText(block[1] ?? '', file, false));
  }
  const styleAttrs = /\bstyle\s*=\s*"([^"]*)"/gi;
  let attr: RegExpExecArray | null;
  while ((attr = styleAttrs.exec(html))) {
    const raw = attr[1] ?? '';
    if (/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\(/.test(unVar(raw))) {
      issues.push({ file, line: 0, message: 'style 属性含颜色字面量：' + raw });
    }
    if (/font-family\s*:\s*(?!var\(--km-font-family-)/i.test(raw)) {
      issues.push({ file, line: 0, message: 'style 属性含 font-family 字面量：' + raw });
    }
  }
  const colorAttrs =
    /\b(fill|stroke|color|stop-color|flood-color|lighting-color)\s*=\s*"([^"]*)"/gi;
  let colorAttr: RegExpExecArray | null;
  while ((colorAttr = colorAttrs.exec(html))) {
    const value = (colorAttr[2] ?? '').trim();
    const allowed =
      /^(none|currentColor|inherit|transparent|initial|unset)$/i.test(value) ||
      /^var\(--km-[\w-]+\)$/i.test(value) ||
      /^url\(#[^)]+\)$/i.test(value);
    if (!allowed && hasColorLiteral(value)) {
      issues.push({ file, line: 0, message: 'SVG 属性含颜色字面量：' + colorAttr[0] });
    }
  }
  return issues;
}

const mockupHtmlFiles = walk(join(root, 'mockups'), ['.html']);
const cssFiles = [...walk(join(root, 'src'), ['.css']), ...walk(join(root, 'mockups'), ['.css'])];
const tsxFiles = walk(join(root, 'src'), ['.tsx']);

describe('style tokens and mockup guard', () => {
  it('locks the 1920x1080 fixed canvas in token.css', () => {
    const tokens = readFileSync(join(root, 'src/styles/token.css'), 'utf8');
    expect(tokens).toMatch(/--km-canvas-width:\s*1920px/);
    expect(tokens).toMatch(/--km-canvas-height:\s*1080px/);
    expect(tokens).toMatch(/--km-sidebar-width:\s*360px/);
    expect(tokens).toMatch(/--km-world-width:\s*1560px/);
  });

  it('keeps raw colors and font-family literals inside token.css only', () => {
    const issues: CssIssue[] = [];
    for (const file of cssFiles) {
      const rel = relative(root, file).replace(/\\/g, '/');
      if (rel === 'src/styles/token.css') continue;
      const css = readFileSync(file, 'utf8');
      issues.push(...checkCssText(css, rel, rel === 'src/styles/components.css'));
    }
    expect(issues).toEqual([]);
  });

  it('keeps mockup HTML free of color literals, font literals and duplicated tokens', () => {
    const issues: CssIssue[] = [];
    for (const file of mockupHtmlFiles) {
      const rel = relative(root, file).replace(/\\/g, '/');
      const html = readFileSync(file, 'utf8');
      issues.push(...checkHtml(html, rel));
      for (const required of [
        '/src/styles/token.css?direct',
        '/src/styles/base.css?direct',
        '/src/styles/components.css?direct',
        '/mockups/shared/mockup.css?direct',
      ]) {
        if (!html.includes(required)) {
          issues.push({ file: rel, line: 0, message: '缺少共享样式引用：' + required });
        }
      }
    }
    expect(issues).toEqual([]);
  });

  it('keeps TSX free of inline literal colors and font families', () => {
    const issues: CssIssue[] = [];
    for (const file of tsxFiles) {
      const rel = relative(root, file).replace(/\\/g, '/');
      const text = readFileSync(file, 'utf8');
      if (/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\s*\(/.test(text)) {
        issues.push({ file: rel, line: 0, message: 'TSX 含颜色字面量' });
      }
      if (/fontFamily\s*:\s*['"]/.test(text)) {
        issues.push({ file: rel, line: 0, message: 'TSX 含 fontFamily 字面量' });
      }
    }
    expect(issues).toEqual([]);
  });
});
