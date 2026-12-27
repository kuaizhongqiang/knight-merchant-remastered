// 共享的 PDF/DOCX 文本抽取逻辑（供 reference-sync.mjs 与 reference-manual.mjs 使用）。
// 只输出纯文本；原文件与抽取文本仅在本地 .reference/ 缓存中使用，不随项目发布。
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PYTHON_HELPER = join(ROOT, 'scripts', 'reference-extract.py');

export const EXTRACTABLE_EXTENSIONS = new Set(['.pdf', '.docx']);

export function describeError(error) {
  if (error instanceof Error) {
    const stderr = typeof error.stderr === 'string' ? error.stderr.trim().split(/\r?\n/)[0] : '';
    return stderr || error.message.split(/\r?\n/)[0];
  }
  return String(error);
}

export function extractDocumentText(filePath, ext) {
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
