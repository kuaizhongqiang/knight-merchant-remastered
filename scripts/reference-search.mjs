#!/usr/bin/env node
// 在本地参考资料缓存（.reference/）中离线按行检索：KaM Remake 文档、Wiki、抽取文本与原版手册。
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SEARCH_DIRS = [
  join(ROOT, '.reference', 'kam-remake', 'repo'),
  join(ROOT, '.reference', 'kam-remake', 'extracted'),
  join(ROOT, '.reference', 'kam-remake', 'wiki'),
  join(ROOT, '.reference', 'manual'),
];
const TEXT_EXTENSIONS = new Set(['.md', '.txt', '.script', '.xml', '.graphml', '.yml', '.yaml', '.json', '.csv']);

const USAGE = `用法：pnpm run reference:search -- <关键词> [关键词...] [选项]

在本地参考资料缓存中离线按行检索（不联网；包含 KaM Remake 的 Wiki、仓库文档、extracted/ 抽取文本，以及 .reference/manual/ 下的原版手册）。多个关键词需同时出现在同一行（AND，默认不区分大小写）。

选项：
  --limit <N>        最多显示的匹配数（默认 30）
  --context <N>      每条匹配显示前后 N 行上下文（默认 0）
  --file <子串>      只搜索相对路径包含该子串的文件（如 wiki、extracted、manual）
  --case-sensitive   区分大小写
  -h, --help         显示本帮助

首次使用先运行：pnpm run reference:sync；导入原版手册用：pnpm run reference:manual -- --file <手册路径>`;

function parseArgs(argv) {
  const options = { terms: [], limit: 30, context: 0, fileFilter: '', caseSensitive: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--') continue;
    if (arg === '-h' || arg === '--help') {
      options.help = true;
      continue;
    }
    if (arg === '--case-sensitive') {
      options.caseSensitive = true;
      continue;
    }
    if (arg === '--limit' || arg === '--context' || arg === '--file') {
      const value = argv[index + 1];
      if (value === undefined || value === '--') throw new Error(`选项 ${arg} 需要一个值`);
      index += 1;
      assignOption(options, arg, value);
      continue;
    }
    const inline = arg.match(/^--(limit|context|file)=(.+)$/);
    if (inline) {
      assignOption(options, `--${inline[1]}`, inline[2]);
      continue;
    }
    if (arg.startsWith('-')) throw new Error(`未知选项：${arg}`);
    options.terms.push(arg);
  }
  return options;
}

function assignOption(options, name, value) {
  if (name === '--limit' || name === '--context') {
    const number = Number(value);
    if (!Number.isInteger(number) || number < 0) throw new Error(`${name} 需要非负整数，收到：${value}`);
    options[name === '--limit' ? 'limit' : 'context'] = number;
    return;
  }
  if (name === '--file') {
    options.fileFilter = value;
    return;
  }
  throw new Error(`未知选项：${name}`);
}

function walkFiles(dir) {
  const result = [];
  if (!existsSync(dir)) return result;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) result.push(...walkFiles(fullPath));
    else if (entry.isFile() && TEXT_EXTENSIONS.has(extname(entry.name).toLowerCase())) result.push(fullPath);
  }
  return result;
}

function truncateLine(line, maxLength = 400) {
  const trimmed = line.replace(/\s+$/, '');
  return trimmed.length > maxLength ? `${trimmed.slice(0, maxLength)}…` : trimmed;
}

function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`参数错误：${error instanceof Error ? error.message : String(error)}\n`);
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  if (options.help) {
    console.log(USAGE);
    return;
  }
  if (options.terms.length === 0) {
    console.error('缺少检索关键词。\n');
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const hasCache = SEARCH_DIRS.some((dir) => existsSync(dir));
  if (!hasCache) {
    console.error('本地资料缓存不存在：.reference/\n请先运行：pnpm run reference:sync（或 pnpm run reference:manual -- --file <手册路径>）');
    process.exitCode = 1;
    return;
  }

  const terms = options.caseSensitive ? options.terms : options.terms.map((term) => term.toLowerCase());
  const fileFilter = options.fileFilter.toLowerCase();
  const matches = [];
  let totalMatches = 0;
  let totalFiles = 0;
  let scannedFiles = 0;
  let scannedLines = 0;

  for (const searchDir of SEARCH_DIRS) {
    for (const file of walkFiles(searchDir)) {
      const relativePath = relative(ROOT, file).split(sep).join('/');
      if (fileFilter && !relativePath.toLowerCase().includes(fileFilter) && !file.toLowerCase().includes(fileFilter)) {
        continue;
      }
      scannedFiles += 1;
      const content = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
      const lines = content.split(/\r?\n/);
      scannedLines += lines.length;
      let fileHasMatch = false;
      for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
        const rawLine = lines[lineIndex];
        const haystack = options.caseSensitive ? rawLine : rawLine.toLowerCase();
        if (!terms.every((term) => haystack.includes(term))) continue;
        totalMatches += 1;
        fileHasMatch = true;
        if (matches.length < options.limit) {
          matches.push({ relativePath, lineIndex, lines });
        }
      }
      if (fileHasMatch) totalFiles += 1;
    }
  }

  if (totalMatches === 0) {
    console.log(`未找到匹配（扫描 ${scannedFiles} 个文件，关键词：${options.terms.join(' / ')}）。`);
    process.exitCode = 1;
    return;
  }

  for (const match of matches) {
    const { relativePath, lineIndex, lines } = match;
    if (options.context === 0) {
      console.log(`${relativePath}:${lineIndex + 1}: ${truncateLine(lines[lineIndex])}`);
      continue;
    }
    const start = Math.max(0, lineIndex - options.context);
    const end = Math.min(lines.length - 1, lineIndex + options.context);
    const width = String(end + 1).length;
    console.log(`\n${relativePath}:${lineIndex + 1}`);
    for (let index = start; index <= end; index += 1) {
      const marker = index === lineIndex ? '>' : ' ';
      console.log(`${marker} ${String(index + 1).padStart(width, ' ')} | ${truncateLine(lines[index])}`);
    }
  }
  console.log(
    `\n共 ${totalMatches} 处匹配，分布在 ${totalFiles} 个文件（扫描 ${scannedFiles} 个文件、${scannedLines} 行）。`,
  );
  if (totalMatches > matches.length) console.log(`仅显示前 ${matches.length} 处；可用 --limit 调整。`);
}

main();
