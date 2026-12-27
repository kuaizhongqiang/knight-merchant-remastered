# 仓库治理与门禁

> 状态：生效中 · 2026-12-27

四条硬规则在 [贡献指南](../CONTRIBUTING.md) 中定义，本文件说明它们由哪些机制执行、当前生效的配置以及如何核查。AI 代理还必须遵守 [AGENTS.md](../AGENTS.md)。

## 1. 四条硬规则与执行层

| 规则 | 本地与 CI 执行 | 远端强制 |
| --- | --- | --- |
| 只通过 PR + 合并进入 `main` | `pre-push` 拒绝向 `main` 推送；`repo-check` 与 `issue-link` 是必需检查 | 规则集禁止直接推送、强推与删除；要求 PR 与线性历史；仓库只允许 Squash 合并 |
| PR 必须关联真实 Issue | PR 模板要求 `Closes #N`；`issue-link` 检查 Issue 存在、打开且不是 PR | 必需状态检查 `issue-link` 未通过则不能合并 |
| 先建分支再工作 | `pre-commit` 与 `pre-merge-commit` 拒绝在 `main` 或分离头指针上提交；[AGENTS.md](../AGENTS.md) 要求改文件前切分支 | `main` 不接受任何直接推送；所有内容必须从分支经 PR 进入 |
| 必要门禁必须通过 | 本地 `pre-commit` 运行仓库自检；GitHub Actions 运行 `repo-check`、`issue-link` 与 `quality`（`pnpm check`：lint、format:check、typecheck、test、build） | 规则集将 `repo-check` 与 `issue-link` 列为必需，要求分支与最新 `main` 同步；`quality` 已在 CI 运行，待维护者按治理流程提升为必需检查；不设绕过主体 |

远端规则集与必需检查是权威；本地钩子只是提前反馈。`git commit --no-verify`、`git push --force`、`gh pr merge --admin` 或修改检查脚本以掩盖失败都属于违规，不是例外。

## 2. GitHub `main` 规则集（当前生效）

- **规则集名称**：`main-governance`；目标为分支，仅覆盖 `refs/heads/main`；执行状态为 `active`；绕过主体为空，管理员同样受约束。
- **合并前置条件**：必须存在 Pull Request；必需批准数为 0（不强制额外人工批准，作者可在门禁通过后合并）；不强制 CODEOWNERS。
- **必需状态检查**：`repo-check`（工作流 `Repository check`）与 `issue-link`（工作流 `PR policy`）；必须对最新 `main` 通过，即分支需要先同步基线。
- **质量工作流**：`quality`（工作流 `Quality`）执行 `pnpm install --frozen-lockfile` 与 `pnpm run check`（仓库自检、lint、format:check、typecheck、test、build）。它已在 CI 运行并作为当前阶段的合并前质量要求，但尚未写入 `required_status_checks`；维护者完成规则集变更前，不应把它视为 GitHub 的强制合并条件。
- **历史与保护**：要求线性历史；禁止删除 `main`；禁止非快进（强推）更新。
- **合并方式**：规则集的 Pull Request 规则（`allowed_merge_methods`）与仓库设置均仅允许 Squash merge，不允许 Merge commit 或 Rebase merge；PR 合并后自动删除分支。
- 规则集与仓库设置无法通过 Git 版本化。修改它们必须先有 Issue 和已合并的 PR 记录理由，再由仓库管理员通过 GitHub 界面或 API 执行；不得添加绕过主体或临时关闭必需检查。

## 3. PR 关联 Issue 检查

工作流 [`.github/workflows/pr-policy.yml`](../.github/workflows/pr-policy.yml) 在 PR 的 `opened`、`edited`、`reopened`、`synchronize` 事件上运行 [`.github/scripts/pr-policy.mjs`](../.github/scripts/pr-policy.mjs)：

1. 从 PR 正文中移除 HTML 注释后，查找 `Closes #N`、`Fixes #N` 或 `Resolves #N`（大小写不敏感，可带 `owner/repo#N` 前缀）。
2. 只接受本仓库引用；必须至少有一个有效引用。
3. 通过 GitHub API 逐个核验：Issue 必须存在、处于 `open` 状态且不是 Pull Request。
4. 任何一项不满足，`issue-link` 检查失败；修改 PR 正文会重新触发检查。

只写 `Refs #N`、只在评论里贴 Issue 链接，或关联到已关闭 Issue、另一个 PR、其他仓库的 Issue，都不能通过。多个关联 Issue 请分别写完整的关闭关键字，例如 `Closes #12, Closes #13`。

## 4. 本地钩子

| 钩子 | 行为 |
| --- | --- |
| [`.githooks/pre-commit`](../.githooks/pre-commit) | 在 `main` 或分离头指针上拒绝提交；在普通分支上运行仓库自检 |
| [`.githooks/pre-merge-commit`](../.githooks/pre-merge-commit) | 拒绝在 `main` 或分离头指针上生成本地合并提交 |
| [`.githooks/pre-push`](../.githooks/pre-push) | 拒绝任何直接推送到 `refs/heads/main` 的操作，包括删除 |

启用方式：首次克隆后运行 `pnpm run setup:git`（`pnpm install` 的 `prepare` 也会触发），把本仓库的 `core.hooksPath` 设为 `.githooks`。检查：

```text
git config --get core.hooksPath
# 期望输出：.githooks
pnpm run check:repo
```

钩子可被 `--no-verify` 等技术手段跳过，但那属于违规；即使跳过，远端规则集也会阻止未满足条件的合并与直接推送。

## 5. 维护者核查命令

```bash
# 查看 main 实际生效的规则
gh api repos/kuaizhongqiang/knight-merchant-remastered/rules/branches/main \
  --jq '.[] | {type, parameters}'

# 查看规则集列表与详情（把 <id> 换成列表返回的 id）
gh api repos/kuaizhongqiang/knight-merchant-remastered/rulesets \
  --jq '.[] | {id, name, enforcement}'
gh api repos/kuaizhongqiang/knight-merchant-remastered/rulesets/<id>

# 查看合并方式设置
gh api repos/kuaizhongqiang/knight-merchant-remastered \
  --jq '{allow_squash_merge, allow_merge_commit, allow_rebase_merge, delete_branch_on_merge}'
```

## 6. 规则变更

任何放宽、收紧或替换上述规则与检查的行为，都按同等流程处理：先有 Issue，再建分支，提交 PR，通过所有现有必需检查后合并；合并后由管理员调整远端设置，并在本文件与 [更新日志](../CHANGELOG.md) 中记录。不得以“紧急”为由直接推送 `main`、临时移除必需检查或添加永久绕过主体；真正的紧急修复也先走最长不超过必要范围的短分支 PR。

**首次启用记录**：2026-12-27，[Issue #1](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/1) / [PR #2](https://github.com/kuaizhongqiang/knight-merchant-remastered/pull/2) 首次建立 `main-governance` 与仓库合并设置。为让该 PR 本身在最终规则下合并，规则集在该 PR 的两项必需检查首次通过后、合并前预置（规则集 ID `30615346`）；此一次性引导例外不适用于后续变更。
