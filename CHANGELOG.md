# 更新日志

本文件记录用户可见或工程上重要的变更。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。0.x 阶段玩法、内容与存档格式仍可能不兼容地调整。

## [Unreleased]

### Added

- 建立仓库基线：项目 README、贡献指南、游戏概念、架构基线、技术选型 ADR、路线图、美术方向、素材政策与更新日志。
- 增加零依赖的仓库自检脚本与 GitHub Actions 工作流，校验必需文件、换行与空白格式、本地链接和包元数据。
- 统一使用 pnpm、Git LFS 与 Conventional Commits，并明确分支、PR、素材来源与质量门禁。
- 写入四条仓库硬规则：只通过 PR + 合并进入 `main`、PR 必须关联真实打开的 Issue、先建分支再工作、必需门禁必须通过；新增 [AGENTS.md](AGENTS.md) 与 [仓库治理](docs/GOVERNANCE.md)。
- 增加 `.githooks` 本地钩子与 `pnpm run setup:git`：拒绝在 `main` 上提交与直接推送，并在提交前运行仓库自检。
- 增加 `PR policy` 工作流与 `pr-policy.mjs`，校验 PR 正文中的 `Closes #N` 并确认关联的是本仓库真实、打开、非 PR 的 Issue。
- `main` 启用规则集：必须经 PR、必需检查为 `repo-check` 与 `issue-link`、分支保持最新、线性历史、仅允许 Squash 合并、禁止强推与删除，无绕过主体。

## [0.0.0] - 2026-12-27

### Added

- 仓库初始提交：MIT 许可证与最小仓库骨架。
