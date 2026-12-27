#!/usr/bin/env node
import { readFileSync } from 'node:fs';

function fail(message) {
  console.error(`PR 关联 Issue 检查失败：${message}`);
  process.exit(1);
}

const eventPath = process.env.GITHUB_EVENT_PATH;
if (!eventPath) {
  fail('缺少 GITHUB_EVENT_PATH，必须在 pull_request 事件中运行。');
}

let payload;
try {
  payload = JSON.parse(readFileSync(eventPath, 'utf8'));
} catch (error) {
  fail(`无法读取事件载荷：${error instanceof Error ? error.message : String(error)}`);
}

const pr = payload.pull_request;
if (!pr) {
  fail('事件载荷不包含 pull_request；本检查只服务于 pull_request 事件。');
}

const [owner, repo] = (process.env.GITHUB_REPOSITORY ?? '').split('/');
if (!owner || !repo) {
  fail('缺少有效的 GITHUB_REPOSITORY（期望 owner/repo）。');
}

const token = process.env.GITHUB_TOKEN;
if (!token) {
  fail('缺少 GITHUB_TOKEN，无法核验 Issue。');
}

const apiUrl = (process.env.GITHUB_API_URL ?? 'https://api.github.com').replace(/\/+$/, '');
const body = (pr.body ?? '').replace(/<!--[\s\S]*?-->/g, '');
const closingPattern =
  /\b(?:close[sd]?|fix(?:es|ed)?|resolve[sd]?)\b\s*:?\s+(?:([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+))?#(\d+)\b/gi;

const references = [];
let match;
while ((match = closingPattern.exec(body)) !== null) {
  const [, refOwner, refRepo, numberText] = match;
  const sameRepo =
    !refOwner ||
    (refOwner.toLowerCase() === owner.toLowerCase() && refRepo.toLowerCase() === repo.toLowerCase());
  references.push({ number: Number(numberText), sameRepo, raw: match[0].trim() });
}

if (references.length === 0) {
  fail('PR 正文必须包含关闭关键字与 Issue 编号，例如 "Closes #123"。只写 Refs #N 或只贴链接不算。');
}

for (const reference of references.filter((item) => !item.sameRepo)) {
  console.warn(`忽略其他仓库的引用：${reference.raw}`);
}

const localReferences = [
  ...new Map(
    references.filter((item) => item.sameRepo).map((item) => [item.number, item]),
  ).values(),
];

if (localReferences.length === 0) {
  fail('PR 正文没有引用本仓库的 Issue；请使用 "Closes #<编号>"。');
}
if (localReferences.length > 10) {
  fail('单个 PR 最多关联 10 个 Issue；超过请拆分 PR。');
}

const headers = {
  Accept: 'application/vnd.github+json',
  Authorization: `Bearer ${token}`,
  'User-Agent': 'knight-merchant-pr-policy',
  'X-GitHub-Api-Version': '2022-11-28',
};

const failures = [];
const validIssues = [];

for (const reference of localReferences) {
  let response;
  try {
    response = await fetch(`${apiUrl}/repos/${owner}/${repo}/issues/${reference.number}`, { headers });
  } catch (error) {
    failures.push(`#${reference.number} 查询失败：${error instanceof Error ? error.message : String(error)}`);
    continue;
  }

  if (!response.ok) {
    const detail =
      response.status === 404
        ? '不存在，或当前 token 无权读取'
        : `查询失败（HTTP ${response.status}）`;
    failures.push(`#${reference.number} ${detail}`);
    continue;
  }

  const issue = await response.json();
  if (issue.pull_request) {
    failures.push(`#${reference.number} 是 Pull Request，不是 Issue`);
    continue;
  }
  if (issue.state !== 'open') {
    failures.push(`#${reference.number} 状态为 ${issue.state}，必须关联打开状态的 Issue`);
    continue;
  }

  validIssues.push({ number: reference.number, title: issue.title, htmlUrl: issue.html_url });
}

if (failures.length > 0) {
  console.error('PR 关联 Issue 检查失败：');
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  console.error('请修正 PR 正文中的 "Closes #N"（必须指向本仓库真实、打开、非 PR 的 Issue）。');
  process.exit(1);
}

for (const issue of validIssues) {
  console.log(`PR 关联 Issue 检查通过：#${issue.number} ${issue.title} (${issue.htmlUrl})`);
}
