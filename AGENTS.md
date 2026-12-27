# AGENTS.md

本文件约束在本仓库工作的 AI 编码代理。人类协作规则见 [贡献指南](CONTRIBUTING.md)，强制机制见 [仓库治理](docs/GOVERNANCE.md)。

## 开始任何工作前

1. 运行 `git status --short --branch`，确认工作区状态与当前分支。
2. 找到或创建本仓库 Issue，写清问题、范围与验收标准。没有 Issue 不开始改文件。
3. 若当前位于 `main`、处于分离头指针或当前分支与任务不符，先从最新 `main` 创建并切换到工作分支：`git switch -c <type>/<issue-number>-<slug>`。**创建分支之前不得编辑、格式化、生成或提交任何文件。**
4. 首次克隆运行 `git lfs install` 与 `pnpm install`（自动触发 `prepare` 启用本地钩子；也可单独运行 `pnpm run setup:git`），启用 Git LFS、依赖与本地钩子。

## 硬约束

- 所有改动只通过 PR + Squash 合并进入 `main`；禁止直接提交或推送 `main`、强推、删除 `main` 或以 `--admin` 绕过保护。
- 每个 PR 正文必须包含 `Closes #N`（或 `Fixes #N` / `Resolves #N`），引用本仓库真实、打开、非 PR 的 Issue；仅写 `Refs #N` 不合格。
- 禁止 `--no-verify`、禁用或改弱 CI、修改断言或自检脚本以掩盖失败、伪造检查输出。门禁失败时定位并修复根因。
- 禁止在 `main` 上直接修改或提交，也禁止把工作分支推送到 `main`。
- 未经用户明确授权，不执行远端推送、PR 合并或仓库设置变更；获得授权后仍必须走完整流程。
- 除用户明确要求修改治理规则外，不得修改本文件、检查脚本或分支保护配置来绕过约束。

## 质量与资产

- 远端必需检查是 `repo-check` 与 `issue-link`；`quality` 工作流（`pnpm check`：仓库自检、lint、format:check、typecheck、test、build）已接入 CI，合并前必须全绿，目前待维护者提升为远端必需检查。提交前至少运行 `pnpm check`，无法运行时说明原因。
- 素材与第三方内容遵循 [素材政策](docs/ASSET_POLICY.md) 并在 `assets/manifest` 登记；禁止提交原作素材、描摹内容或来源不明内容。
- 改变技术路线、架构边界、存档格式或公共契约前先写 ADR，并等待用户决定；实现、文档与 ADR 保持一致。
- 完成时报告关联 Issue、分支/PR、实际运行的检查与结果、未解决风险；不得声称未运行的检查已通过。

## 常用命令

| 目的 | 命令 |
| --- | --- |
| 安装依赖并启用钩子 | `pnpm install`（或 `pnpm run setup:git` 仅启用钩子） |
| 启动本地页面 | `pnpm dev` |
| 运行全部本地门禁 | `pnpm check` |
| 运行仓库自检 | `pnpm run check:repo` |
| 构建产物 | `pnpm build` |
| 查看分支与工作区 | `git status --short --branch` |
| 创建并切换分支 | `git switch -c <type>/<issue-number>-<slug>` |
