#!/usr/bin/env node
// 同步 KaM Remake 的文档文件到本地缓存（.reference/kam-remake/），供离线检索。
// 只用于本地研究：原文不提交进仓库、不随项目发布；引用规范见 docs/reference/README.md。
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE_DIR = join(ROOT, '.reference', 'kam-remake');
const PYTHON_HELPER = join(ROOT, 'scripts', 'reference-extract.py');
const REPO = 'reyandme/kam_remake';
const REPO_URL = `https://github.com/${REPO}`;
const WIKI_URL = `${REPO_URL}/wiki`;
const WIKI_CLONE_URL = `${REPO_URL}.wiki.git`;
const REPO_BRANCH = 'master';
const PINNED_REPO_COMMIT = '5a192b5209f3181124339f1975215dc79fb28948';
const PINNED_WIKI_COMMIT = 'b6302ab3ecdd0d885145442c2c90acdad364be96';
const USER_AGENT = 'knight-merchant-reference-sync';
const TEXT_EXTENSIONS = new Set(['.md', '.txt', '.script', '.xml', '.graphml', '.yml', '.yaml', '.json', '.csv']);
const EXTRACTABLE_EXTENSIONS = new Set(['.pdf', '.docx']);
const REPO_DOC_FILES = new Set([
  'README.md',
  'LICENSE.txt',
  'Changelog.txt',
  'Changelog (r6720-r8999, needs pruning).txt',
  'KaM_Remake_Settings_ini_readme.txt',
  'Modding graphics/Readme.txt',
]);

const USAGE = `用法：pnpm run reference:sync -- [选项]

按固定快照把 KaM Remake 仓库 Docs/ 下的全部文件（含 PDF/DOCX/ZIP/MAP/DAT/PNG 等）与 Wiki 的 Markdown 下载到 .reference/kam-remake/（已被 .gitignore 忽略）。
PDF 与 DOCX 会尝试抽取纯文本到 extracted/ 供离线检索（依赖本机 Python 的 PyMuPDF / python-docx，或 pdftotext / pandoc）。
只做本地研究与离线检索；不下载源码、美术、音频与 Docs/ 之外的素材，也不要把缓存内容提交或随包分发。

选项：
  --force    忽略已有缓存，重新下载全部文档并重新抽取文本
  --update   先用 git ls-remote 解析仓库 master 与 Wiki HEAD 的最新提交，再拉取（不修改仓库内文档）
  -h, --help 显示本帮助

环境变量：
  GITHUB_TOKEN  可选；GitHub API 未认证限流时设置后可提高额度
  PYTHON        可选；指定用于抽取 PDF/DOCX 的 python 命令路径`;

const flags = { force: false, update: false, help: false };
for (const arg of process.argv.slice(2)) {
  if (arg === '--force') flags.force = true;
  else if (arg === '--update') flags.update = true;
  else if (arg === '--help' || arg === '-h') flags.help = true;
  else if (arg === '--') continue;
  else {
    console.error(`未知参数：${arg}\n`);
    console.error(USAGE);
    process.exit(1);
  }
}
if (flags.help) {
  console.log(USAGE);
  process.exit(0);
}

function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

function githubHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': USER_AGENT,
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return headers;
}

function encodePath(filePath) {
  return filePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function hashText(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function hashBuffer(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function describeError(error) {
  if (error instanceof Error) {
    const stderr = typeof error.stderr === 'string' ? error.stderr.trim().split(/\r?\n/)[0] : '';
    return stderr || error.message.split(/\r?\n/)[0];
  }
  return String(error);
}

async function fetchWithRetry(url, options = {}, tries = 3) {
  let lastError;
  for (let attempt = 1; attempt <= tries; attempt += 1) {
    try {
      const response = await fetch(url, options);
      if (response.ok) return response;
      const details = (await response.text().catch(() => '')).slice(0, 200);
      if (
        (response.status === 403 || response.status === 429) &&
        response.headers.get('x-ratelimit-remaining') === '0'
      ) {
        const reset = Number(response.headers.get('x-ratelimit-reset'));
        const resetAt = Number.isFinite(reset) ? new Date(reset * 1000).toISOString() : '未知时间';
        const error = new Error(
          `GitHub API 限流（剩余 0），约在 ${resetAt} 重置。请稍后重试，或设置环境变量 GITHUB_TOKEN 后重跑。`,
        );
        error.noRetry = true;
        throw error;
      }
      const error = new Error(`请求失败（HTTP ${response.status}）：${url}${details ? ` — ${details}` : ''}`);
      if (response.status >= 400 && response.status < 500 && response.status !== 403 && response.status !== 429) {
        error.noRetry = true;
      }
      lastError = error;
    } catch (error) {
      if (error?.noRetry) throw error;
      lastError = error;
    }
    if (attempt < tries) await sleep(800 * attempt);
  }
  throw lastError ?? new Error(`请求失败：${url}`);
}

function lsRemote(url, ref) {
  const output = execFileSync('git', ['ls-remote', url, ref], { encoding: 'utf8' }).trim();
  const line = output.split(/\r?\n/).find(Boolean);
  if (!line) throw new Error(`git ls-remote 未返回 ${ref}：${url}`);
  return line.split(/\s+/)[0];
}

async function resolveSnapshot() {
  if (!flags.update) return { repoCommit: PINNED_REPO_COMMIT, wikiCommit: PINNED_WIKI_COMMIT };
  console.log('正在通过 git ls-remote 解析最新提交…');
  try {
    const repoCommit = lsRemote(`https://github.com/${REPO}.git`, `refs/heads/${REPO_BRANCH}`);
    const wikiCommit = lsRemote(WIKI_CLONE_URL, 'HEAD');
    return { repoCommit, wikiCommit };
  } catch (error) {
    throw new Error(
      `无法解析最新提交（需要本机安装 git 且能访问 GitHub）：${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

async function fetchRepoTree(commit) {
  const url = `https://api.github.com/repos/${REPO}/git/trees/${commit}?recursive=1`;
  const response = await fetchWithRetry(url, { headers: githubHeaders() });
  const payload = await response.json();
  if (payload.truncated) throw new Error('GitHub 返回的仓库树被截断，无法完整枚举文档。');
  return payload.tree.filter((entry) => entry.type === 'blob');
}

function selectRepoDocs(entries) {
  const selected = [];
  for (const entry of entries) {
    const { path } = entry;
    const inDocsDir = path.startsWith('Docs/');
    const inAiDir = path.startsWith('.ai/');
    const isRootDoc = REPO_DOC_FILES.has(path);
    if (!inDocsDir && !inAiDir && !isRootDoc) continue;
    const isText = TEXT_EXTENSIONS.has(extname(path).toLowerCase());
    if (!inDocsDir && !isRootDoc && !isText) continue;
    selected.push({ ...entry, kind: isText ? 'text' : 'binary' });
  }
  selected.sort((a, b) => a.path.localeCompare(b.path));
  return { selected, skipped: [] };
}

async function fetchRepoFile(commit, entry) {
  const rawUrl = `https://raw.githubusercontent.com/${REPO}/${commit}/${encodePath(entry.path)}`;
  let apiError;
  try {
    const response = await fetchWithRetry(`https://api.github.com/repos/${REPO}/git/blobs/${entry.sha}`, {
      headers: githubHeaders(),
    });
    const blob = await response.json();
    if (blob.encoding !== 'base64') {
      throw new Error(`无法解码 ${entry.path}：GitHub blob 编码为 ${String(blob.encoding)}`);
    }
    return Buffer.from(blob.content, 'base64');
  } catch (error) {
    apiError = error;
  }
  try {
    const response = await fetchWithRetry(rawUrl, { headers: { 'User-Agent': USER_AGENT } }, 2);
    return Buffer.from(await response.arrayBuffer());
  } catch (error) {
    const apiMessage = apiError instanceof Error ? apiError.message : String(apiError);
    const rawMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`下载 ${entry.path} 失败：GitHub API 与 raw 均不可用（${apiMessage}；${rawMessage}）`, {
      cause: error,
    });
  }
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;
  async function run() {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await worker(items[index], index);
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, () => run());
  await Promise.all(workers);
  return results;
}

async function readExistingHash(filePath) {
  try {
    const buffer = await readFile(filePath);
    return hashBuffer(buffer);
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

async function syncRepoDocs({ commit, force, priorManifest }) {
  const tree = await fetchRepoTree(commit);
  const { selected, skipped } = selectRepoDocs(tree);
  const priorByLocalPath = new Map((priorManifest?.files ?? []).map((file) => [file.localPath, file]));
  let downloaded = 0;
  let upToDate = 0;

  const files = await mapLimit(selected, 6, async (entry) => {
    const localPath = `repo/${entry.path}`;
    const absolutePath = join(CACHE_DIR, ...localPath.split('/'));
    const prior = priorByLocalPath.get(localPath);
    if (!force && prior?.source === 'repo' && prior.commit === commit && prior.blobSha === entry.sha) {
      const existingHash = await readExistingHash(absolutePath);
      if (existingHash && existingHash === prior.sha256) {
        upToDate += 1;
        return { ...prior, kind: entry.kind };
      }
    }
    const buffer = await fetchRepoFile(commit, entry);
    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, buffer);
    downloaded += 1;
    return {
      source: 'repo',
      commit,
      path: entry.path,
      localPath,
      kind: entry.kind,
      bytes: buffer.length,
      sha256: hashBuffer(buffer),
      blobSha: entry.sha,
      url: `${REPO_URL}/blob/${commit}/${encodePath(entry.path)}`,
    };
  });
  const extraction = await syncExtractedTexts({ files, force, priorManifest });
  files.sort((a, b) => a.localPath.localeCompare(b.localPath));
  return { files, skipped, downloaded, upToDate, selectedCount: selected.length, extraction };
}

async function syncExtractedTexts({ files, force, priorManifest }) {
  const priorByLocalPath = new Map((priorManifest?.files ?? []).map((file) => [file.localPath, file]));
  let extracted = 0;
  let reused = 0;
  const failures = [];
  for (const file of files) {
    if (file.source !== 'repo') continue;
    const ext = extname(file.path).toLowerCase();
    if (!EXTRACTABLE_EXTENSIONS.has(ext)) continue;
    const sourcePath = join(CACHE_DIR, ...file.localPath.split('/'));
    const extractedLocalPath = `extracted/${file.path}.txt`;
    const extractedPath = join(CACHE_DIR, ...extractedLocalPath.split('/'));
    const prior = priorByLocalPath.get(file.localPath);
    if (
      !force &&
      prior?.extracted?.sourceSha256 === file.sha256 &&
      prior?.extracted?.localPath === extractedLocalPath
    ) {
      const existingHash = await readExistingHash(extractedPath);
      if (existingHash && existingHash === prior.extracted.sha256) {
        file.extracted = prior.extracted;
        reused += 1;
        continue;
      }
    }
    if (prior?.extracted?.localPath) {
      const stalePath = join(CACHE_DIR, ...prior.extracted.localPath.split('/'));
      if (stalePath.startsWith(CACHE_DIR + sep)) await rm(stalePath, { force: true });
    }
    try {
      const { text, method } = await extractBinaryText(sourcePath, ext);
      await mkdir(dirname(extractedPath), { recursive: true });
      await writeFile(extractedPath, text, 'utf8');
      file.extracted = {
        localPath: extractedLocalPath,
        sourceSha256: file.sha256,
        sha256: hashText(text),
        method,
        extractedAt: new Date().toISOString(),
      };
      extracted += 1;
    } catch (error) {
      const reason = describeError(error);
      failures.push({ path: file.path, reason });
      console.warn(`  警告：未能抽取 ${file.path} 的文本（原文件已下载）：${reason}`);
    }
  }
  return { extracted, reused, failures };
}

async function extractBinaryText(filePath, ext) {
  const attempts = [];
  const run = (command, args) =>
    execFileSync(command, args, {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  const pythonCommands = process.env.PYTHON ? [process.env.PYTHON] : ['python', 'py'];
  for (const python of pythonCommands) {
    try {
      const text = run(python, [PYTHON_HELPER, ext === '.pdf' ? 'pdf' : 'docx', filePath]);
      if (!text.trim()) throw new Error('抽取结果为空');
      return { text, method: `${python} + scripts/reference-extract.py` };
    } catch (error) {
      attempts.push(`${python}: ${describeError(error)}`);
    }
  }
  try {
    if (ext === '.pdf') {
      const text = run('pdftotext', ['-layout', filePath, '-']);
      if (!text.trim()) throw new Error('抽取结果为空');
      return { text, method: 'pdftotext' };
    }
    const text = run('pandoc', ['-t', 'plain', filePath]);
    if (!text.trim()) throw new Error('抽取结果为空');
    return { text, method: 'pandoc' };
  } catch (error) {
    attempts.push(`${ext === '.pdf' ? 'pdftotext' : 'pandoc'}: ${describeError(error)}`);
  }
  throw new Error(attempts.join('；'));
}

async function syncWiki({ commit, force, priorManifest }) {
  const tempDir = await mkdtemp(join(tmpdir(), 'kam-wiki-'));
  try {
    const git = (...gitArgs) =>
      execFileSync('git', ['-C', tempDir, ...gitArgs], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    try {
      git('init', '-q');
      git('remote', 'add', 'origin', WIKI_CLONE_URL);
      git('fetch', '--depth', '1', 'origin', commit);
      git('checkout', '-q', 'FETCH_HEAD');
    } catch (error) {
      throw new Error(
        `拉取 Wiki 快照 ${commit} 失败（需要本机安装 git 且能访问 GitHub）：${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
    const actualCommit = git('rev-parse', 'HEAD').trim();
    if (actualCommit !== commit) throw new Error(`Wiki 快照不一致：期望 ${commit}，实际 ${actualCommit}`);

    const names = (await readdir(tempDir))
      .filter((name) => name.toLowerCase().endsWith('.md'))
      .sort((a, b) => a.localeCompare(b));
    const priorByLocalPath = new Map((priorManifest?.files ?? []).map((file) => [file.localPath, file]));
    let downloaded = 0;
    let upToDate = 0;
    const files = [];
    for (const name of names) {
      const text = await readFile(join(tempDir, name), 'utf8');
      const localPath = `wiki/${name}`;
      const absolutePath = join(CACHE_DIR, 'wiki', name);
      const sha256 = hashText(text);
      const prior = priorByLocalPath.get(localPath);
      if (!force && prior?.source === 'wiki' && prior.commit === commit && prior.sha256 === sha256) {
        const existingHash = await readExistingHash(absolutePath);
        if (existingHash === sha256) {
          upToDate += 1;
          files.push(prior);
          continue;
        }
      }
      await mkdir(dirname(absolutePath), { recursive: true });
      await writeFile(absolutePath, text, 'utf8');
      downloaded += 1;
      files.push({
        source: 'wiki',
        commit,
        path: name,
        localPath,
        kind: 'text',
        bytes: Buffer.byteLength(text, 'utf8'),
        sha256,
        url: `${WIKI_URL}/${encodeURIComponent(name.replace(/\.md$/, ''))}`,
      });
    }
    files.sort((a, b) => a.localPath.localeCompare(b.localPath));
    return { files, skipped: [], downloaded, upToDate, selectedCount: names.length };
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}

async function readManifest() {
  const manifestPath = join(CACHE_DIR, 'manifest.json');
  if (!existsSync(manifestPath)) return null;
  try {
    return JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch {
    return null;
  }
}

async function removeStaleFiles(priorManifest, files) {
  const keep = new Set();
  for (const file of files) {
    keep.add(file.localPath);
    if (file.extracted?.localPath) keep.add(file.extracted.localPath);
  }
  for (const file of priorManifest?.files ?? []) {
    const localPath = file?.localPath;
    if (!localPath || keep.has(localPath)) continue;
    if (!localPath.startsWith('repo/') && !localPath.startsWith('wiki/')) continue;
    const absolutePath = resolve(CACHE_DIR, ...localPath.split('/'));
    if (!absolutePath.startsWith(CACHE_DIR + sep)) continue;
    await rm(absolutePath, { force: true });
  }
  const priorExtracted = (priorManifest?.files ?? [])
    .map((file) => file?.extracted?.localPath)
    .filter((localPath) => typeof localPath === 'string' && localPath.startsWith('extracted/') && !keep.has(localPath));
  for (const localPath of priorExtracted) {
    const absolutePath = resolve(CACHE_DIR, ...localPath.split('/'));
    if (!absolutePath.startsWith(CACHE_DIR + sep)) continue;
    await rm(absolutePath, { force: true });
  }
}

async function writeIndex(manifest) {
  const repoFiles = manifest.files.filter((file) => file.source === 'repo');
  const wikiFiles = manifest.files.filter((file) => file.source === 'wiki');
  const repoTextCount = repoFiles.filter((file) => file.kind !== 'binary').length;
  const repoBinaryCount = repoFiles.filter((file) => file.kind === 'binary').length;
  const extractedFiles = repoFiles.filter((file) => file.extracted);
  const lines = [
    '# KaM Remake 本地参考资料缓存',
    '',
    '> 由 `pnpm run reference:sync` 自动生成。位于仓库根 `.reference/`，已被 `.gitignore` 忽略：仅供本地阅读与检索，**不是本项目产物，不要提交或随包分发**。',
    '',
    `- 同步时间：${manifest.generatedAt}`,
    `- 仓库文档：[${REPO}](https://github.com/${REPO}) @ \`${manifest.sources.repo.commit}\`（Docs/ 下全部文件 + 根文档 + .ai/ 文本，共 ${repoFiles.length} 个：文本 ${repoTextCount}，二进制 ${repoBinaryCount}）`,
    `- 抽取文本：${extractedFiles.length} 个（来自 PDF/DOCX，位于 \`extracted/\`；图片/截图不做 OCR）`,
    `- Wiki：[${WIKI_URL}](${WIKI_URL}) @ \`${manifest.sources.wiki.commit}\`（Markdown，${wikiFiles.length} 个文件）`,
    `- 跳过（未下载）：${manifest.skipped.length} 个（明细见 \`manifest.json\`）`,
    '',
    '## 许可与边界',
    '',
    '- KaM Remake 主仓库为 AGPL-3.0（见 `repo/LICENSE.txt`）；Wiki 在快照中未见单独许可声明。',
    '- 仅在本地阅读与检索；不要复制进 `docs/`、`assets/`、`src/` 或发布包。写进我们文档的只能是自己的摘要与来源链接。',
    '- 规则依据见 `docs/reference/README.md` 与 `docs/reference/kam-remake/local-search.md`。',
    '',
    '## 检索',
    '',
    '```powershell',
    'pnpm run reference:search -- school --limit 5',
    'pnpm run reference:search -- CampaignData --file extracted',
    '```',
    '',
    '## 文件清单',
    '',
    '### 仓库文档（`repo/`）',
    '',
    ...repoFiles.map((file) => {
      const extracted = file.extracted
        ? `；抽取文本：[${file.extracted.localPath}](${encodeURI(file.extracted.localPath)})（${file.extracted.method}）`
        : '';
      const kind = file.kind === 'binary' ? '二进制' : '文本';
      return `- [${file.localPath}](${encodeURI(file.localPath)}) — ${kind}，${file.bytes} 字节${extracted}`;
    }),
    '',
    '### 抽取文本（`extracted/`）',
    '',
    ...(extractedFiles.length > 0
      ? extractedFiles.map(
          (file) =>
            `- [${file.extracted.localPath}](${encodeURI(file.extracted.localPath)}) — 来自 [repo/${file.path}](${encodeURI(`repo/${file.path}`)})（${file.extracted.method}）`,
        )
      : ['- 无（没有可抽取的 PDF/DOCX，或本机缺少抽取工具）']),
    '',
    '### Wiki（`wiki/`）',
    '',
    ...wikiFiles.map((file) => `- [${file.localPath}](${encodeURI(file.localPath)}) — ${file.bytes} 字节`),
    '',
    '### 跳过项（未下载）',
    '',
    ...(manifest.skipped.length > 0
      ? manifest.skipped.map((item) => `- [${item.path}](${item.url}) — ${item.reason}`)
      : ['- 无']),
    '',
  ];
  await writeFile(join(CACHE_DIR, 'README.md'), lines.join('\n'), 'utf8');
}

async function main() {
  const startedAt = new Date();
  const snapshot = await resolveSnapshot();
  await mkdir(CACHE_DIR, { recursive: true });
  const priorManifest = await readManifest();
  console.log(`快照：仓库 ${snapshot.repoCommit}；Wiki ${snapshot.wikiCommit}`);
  console.log(`缓存目录：${CACHE_DIR}（已被 git 忽略）`);
  console.log('正在同步仓库文档文件…');
  const repoResult = await syncRepoDocs({
    commit: snapshot.repoCommit,
    force: flags.force,
    priorManifest,
  });
  console.log(
    `  仓库文档：${repoResult.selectedCount} 个，更新 ${repoResult.downloaded}，未变 ${repoResult.upToDate}（跳过 ${repoResult.skipped.length}）`,
  );
  console.log(
    `  文本抽取：新抽取 ${repoResult.extraction.extracted}，复用 ${repoResult.extraction.reused}，失败 ${repoResult.extraction.failures.length}`,
  );
  const manifestFor = (wikiFiles, provisional) => ({
    schemaVersion: 1,
    generatedAt: startedAt.toISOString(),
    sources: {
      repo: {
        url: REPO_URL,
        ref: REPO_BRANCH,
        commit: snapshot.repoCommit,
        license: 'AGPL-3.0',
        localPath: 'repo',
      },
      wiki: {
        url: WIKI_URL,
        cloneUrl: WIKI_CLONE_URL,
        commit: snapshot.wikiCommit,
        license: '未在快照中看到单独许可声明（仅本地研究）',
        localPath: 'wiki',
      },
    },
    files: [...repoResult.files, ...wikiFiles].sort((a, b) => a.localPath.localeCompare(b.localPath)),
    skipped: repoResult.skipped,
    extractionFailures: repoResult.extraction.failures,
    notes: [
      '本地缓存仅用于研究与离线检索，不提交到版本库，不随项目发布。',
      '下载 Docs/ 下全部文件（含 PDF/DOCX/ZIP/MAP/DAT/PNG 等）、根文档与 .ai/ 文本、Wiki Markdown；不下载 src/ 源码、Utils 工具与 Docs/ 之外的素材。',
      'PDF/DOCX 的文本抽取结果放在 extracted/，仅用于本地检索；嵌入图片/截图不做 OCR。',
      ...(provisional ? ['仓库文档已同步；Wiki 尚未同步完成，重跑本命令会继续补齐。'] : []),
    ],
  });
  const priorWikiFiles = (priorManifest?.files ?? []).filter((file) => file?.source === 'wiki');
  const provisionalManifest = manifestFor(priorWikiFiles, true);
  await writeFile(join(CACHE_DIR, 'manifest.json'), `${JSON.stringify(provisionalManifest, null, 2)}\n`, 'utf8');
  console.log('正在同步 Wiki Markdown…');
  const wikiResult = await syncWiki({ commit: snapshot.wikiCommit, force: flags.force, priorManifest });
  console.log(`  Wiki：${wikiResult.selectedCount} 页，更新 ${wikiResult.downloaded}，未变 ${wikiResult.upToDate}`);
  const manifest = manifestFor(wikiResult.files, false);
  await removeStaleFiles(priorManifest, manifest.files);
  await writeFile(join(CACHE_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  await writeIndex(manifest);
  console.log(
    `完成：共 ${manifest.files.length} 个文档文件（仓库 ${repoResult.files.length} + Wiki ${wikiResult.files.length}），抽取文本 ${repoResult.extraction.extracted + repoResult.extraction.reused} 个。`,
  );
  console.log(`索引：${join(CACHE_DIR, 'README.md')}`);
  console.log('下一步：pnpm run reference:search -- <关键词>');
}

main().catch((error) => {
  console.error(`同步失败：${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
