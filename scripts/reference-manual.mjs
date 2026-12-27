#!/usr/bin/env node
// 把用户合法持有的原版手册导入本地缓存（.reference/manual/，已被 gitignore），供离线阅读与检索。
// 不把手册 PDF 或抽取文本提交进仓库、不随包分发；版权归权利人所有，仅本地研究使用。
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXTRACTABLE_EXTENSIONS, describeError, extractDocumentText } from './reference-extract-lib.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MANUAL_DIR = join(ROOT, '.reference', 'manual');
const SOURCE_DIR = join(MANUAL_DIR, 'source');
const EXTRACTED_DIR = join(MANUAL_DIR, 'extracted');
const MANIFEST_PATH = join(MANUAL_DIR, 'manifest.json');
const USER_AGENT = 'knight-merchant-reference-manual';
const PLAIN_TEXT_EXTENSIONS = new Set(['.txt', '.md']);

const USAGE = `用法：pnpm run reference:manual -- (--file <路径> | --url <http(s) URL>) [选项]

把合法持有的原版游戏手册导入本地缓存 .reference/manual/（已被 .gitignore 忽略），供离线阅读与检索。
不会把手册 PDF 或抽取文本提交到仓库或随包分发；版权归权利人所有，仅本地研究使用。

选项：
  --file <路径>      本地手册文件（如从 GOG 正版版本下载的附加手册 PDF）
  --url <URL>        http(s) 下载地址（只下载你有权获取的官方/正版手册）
  --title <标题>     手册标题，写入 manifest（默认使用文件名）
  --filename <名字>  缓存中的文件名（默认取本地文件名或 URL 路径名）
  --force            即使哈希未变也重新复制/下载并重新抽取
  -h, --help         显示本帮助

抽取依赖（可选）：PDF 用本机 Python 的 PyMuPDF（import fitz）或 pdftotext；
DOCX 用 python-docx 或 pandoc；环境变量 PYTHON 可指定解释器。缺少时只保留原文件并给出警告。
建议从官方/正版渠道获取手册（见 docs/reference/original-manual.md）。`;

function parseArgs(argv) {
  const options = { file: null, url: null, title: null, filename: null, force: false, help: false };
  const setOption = (key, value) => {
    if (key === 'file' && options.url) throw new Error('--file 与 --url 只能指定一个');
    if (key === 'url' && options.file) throw new Error('--file 与 --url 只能指定一个');
    options[key] = value;
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--') continue;
    if (arg === '--force') {
      options.force = true;
      continue;
    }
    if (arg === '-h' || arg === '--help') {
      options.help = true;
      continue;
    }
    if (arg === '--file' || arg === '--url' || arg === '--title' || arg === '--filename') {
      const value = argv[index + 1];
      if (value === undefined || value === '--') throw new Error(`选项 ${arg} 需要一个值`);
      index += 1;
      setOption(arg.slice(2), value);
      continue;
    }
    const inline = arg.match(/^--(file|url|title|filename)=(.+)$/);
    if (inline) {
      setOption(inline[1], inline[2]);
      continue;
    }
    throw new Error(`未知参数：${arg}`);
  }
  return options;
}

function sanitizeFilename(rawName) {
  const name = basename(String(rawName).replace(/\\/g, '/')).trim();
  if (!name || name === '.' || name === '..') throw new Error('无法确定手册文件名，请用 --filename 指定');
  return [...name].map((ch) => ('<>:"/\\|?*'.includes(ch) || ch.charCodeAt(0) < 32 ? '_' : ch)).join('');
}

function hashBuffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function readManifest() {
  const notes = [
    '本地原版手册缓存仅用于个人研究与离线检索：不提交进仓库、不随项目发布。',
    '手册版权归权利人所有；请从官方/正版渠道获取（见 docs/reference/original-manual.md）。',
    '如权利人要求，请直接删除整个 .reference/manual/ 目录。',
  ];
  if (!existsSync(MANIFEST_PATH)) return { schemaVersion: 1, notes, items: [] };
  try {
    const parsed = JSON.parse(await readFile(MANIFEST_PATH, 'utf8'));
    return { schemaVersion: 1, notes, items: Array.isArray(parsed.items) ? parsed.items : [] };
  } catch {
    return { schemaVersion: 1, notes, items: [] };
  }
}

async function main() {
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
  if (!options.file && !options.url) {
    console.error('必须提供 --file <路径> 或 --url <URL>。\n');
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }

  let filename;
  let buffer;
  let sourceType;
  let source;
  if (options.file) {
    const sourcePath = resolve(options.file);
    if (!existsSync(sourcePath)) throw new Error(`本地文件不存在：${sourcePath}`);
    const info = await stat(sourcePath);
    if (!info.isFile()) throw new Error(`不是文件：${sourcePath}`);
    filename = sanitizeFilename(options.filename || basename(sourcePath));
    buffer = await readFile(sourcePath);
    sourceType = 'file';
    source = sourcePath;
  } else {
    let parsedUrl;
    try {
      parsedUrl = new URL(options.url);
    } catch {
      throw new Error(`无法解析 URL：${options.url}`);
    }
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      throw new Error('--url 只支持 http/https');
    }
    const urlName = decodeURIComponent(parsedUrl.pathname.split('/').filter(Boolean).pop() || 'manual.pdf');
    filename = sanitizeFilename(options.filename || urlName);
    console.log(`正在下载：${parsedUrl.toString()}`);
    const response = await fetch(parsedUrl, { headers: { 'User-Agent': USER_AGENT }, redirect: 'follow' });
    if (!response.ok) throw new Error(`下载失败（HTTP ${response.status}）：${parsedUrl.toString()}`);
    buffer = Buffer.from(await response.arrayBuffer());
    sourceType = 'url';
    source = parsedUrl.toString();
  }

  const destPath = join(SOURCE_DIR, filename);
  if (!destPath.startsWith(SOURCE_DIR + sep)) throw new Error('非法目标路径');
  const sha256 = hashBuffer(buffer);
  const manifest = await readManifest();
  const existing = manifest.items.find((item) => item.filename === filename);
  let changed = true;
  if (existing && existing.sha256 === sha256 && existsSync(destPath)) {
    const existingHash = hashBuffer(await readFile(destPath));
    if (existingHash === sha256) changed = false;
  }
  if (changed || options.force) {
    await mkdir(SOURCE_DIR, { recursive: true });
    const tempPath = `${destPath}.tmp-${process.pid}`;
    await writeFile(tempPath, buffer);
    await rename(tempPath, destPath);
  }
  console.log(`${changed || options.force ? '已保存' : '已存在且未变'}：${join('.reference', 'manual', 'source', filename)}（${buffer.length} 字节）`);

  const item = {
    title: options.title || filename,
    filename,
    localPath: `source/${filename}`,
    sourceType,
    source,
    acquiredAt: new Date().toISOString(),
    bytes: buffer.length,
    sha256,
    extracted: existing?.extracted ?? null,
    extractionFailure: null,
  };
  const ext = extname(filename).toLowerCase();
  if (EXTRACTABLE_EXTENSIONS.has(ext)) {
    const extractedLocalPath = `extracted/${filename}.txt`;
    const extractedPath = join(EXTRACTED_DIR, `${filename}.txt`);
    const prior = existing?.extracted;
    const canReuse =
      !options.force &&
      prior?.sourceSha256 === sha256 &&
      prior?.localPath === extractedLocalPath &&
      existsSync(extractedPath) &&
      hashBuffer(await readFile(extractedPath)) === prior.sha256;
    if (canReuse) {
      console.log(`文本抽取：复用已有结果 .reference/manual/${extractedLocalPath}`);
    } else {
      if (prior?.localPath) {
        const stalePath = join(MANUAL_DIR, ...prior.localPath.split('/'));
        if (stalePath.startsWith(MANUAL_DIR + sep)) await rm(stalePath, { force: true });
      }
      item.extracted = null;
      try {
        const { text, method } = extractDocumentText(destPath, ext);
        await mkdir(EXTRACTED_DIR, { recursive: true });
        await writeFile(extractedPath, text, 'utf8');
        item.extracted = {
          localPath: extractedLocalPath,
          sourceSha256: sha256,
          sha256: hashBuffer(Buffer.from(text, 'utf8')),
          method,
          extractedAt: new Date().toISOString(),
        };
        console.log(`文本抽取：.reference/manual/${extractedLocalPath}（${method}）`);
      } catch (error) {
        item.extractionFailure = describeError(error);
        console.warn(`警告：未能抽取 ${filename} 的文本（原文件已保存）：${item.extractionFailure}`);
      }
    }
  } else if (PLAIN_TEXT_EXTENSIONS.has(ext)) {
    const text = buffer.toString('utf8');
    const extractedLocalPath = `extracted/${filename}.txt`;
    await mkdir(EXTRACTED_DIR, { recursive: true });
    await writeFile(join(EXTRACTED_DIR, `${filename}.txt`), text, 'utf8');
    item.extracted = {
      localPath: extractedLocalPath,
      sourceSha256: sha256,
      sha256: hashBuffer(Buffer.from(text, 'utf8')),
      method: 'plain-text',
      extractedAt: new Date().toISOString(),
    };
    console.log(`文本：已复制到 .reference/manual/${extractedLocalPath}`);
  }

  const items = manifest.items.filter((entry) => entry.filename !== filename);
  items.push(item);
  items.sort((a, b) => a.filename.localeCompare(b.filename));
  const nextManifest = { schemaVersion: 1, generatedAt: new Date().toISOString(), notes: manifest.notes, items };
  await writeFile(MANIFEST_PATH, `${JSON.stringify(nextManifest, null, 2)}\n`, 'utf8');
  console.log(`清单：.reference/manual/manifest.json（${items.length} 个手册）`);
  console.log('检索：pnpm run reference:search -- <关键词> --file manual');
  console.log('提醒：手册只保存在本机 .reference/manual/，不要复制到仓库或发布包。');
}

main().catch((error) => {
  console.error(`导入失败：${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
