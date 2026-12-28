# 贡献指南

本文件是仓库协作的硬约束，与 [游戏概念](docs/GAME_CONCEPT.md)、[架构](docs/ARCHITECTURE.md)、[素材政策](docs/ASSET_POLICY.md) 配套使用；AI 代理还必须遵守 [AGENTS.md](AGENTS.md)，执行机制与核查方式见 [仓库治理](docs/GOVERNANCE.md)。**以下四条硬规则、素材红线与必需门禁没有例外，也不能用 `--no-verify`、管理员权限或改写检查来绕过。**

## 0. 四条硬规则

1. **只通过 PR + 合并进入 `main`**：禁止在 `main` 上直接提交、直接推送、强推或删除分支；所有改动先进入工作分支，由 PR 合并（统一 Squash）。
2. **PR 必须关联真实 Issue**：PR 正文必须包含 `Closes #<issue>`、`Fixes #<issue>` 或 `Resolves #<issue>`，且引用的 Issue 存在、处于打开状态、不是另一个 PR；`issue-link` 必需检查负责验证，缺失或无效即不能合并。
3. **先建分支再工作**：先创建或认领 Issue，再从最新 `main` 创建工作分支，之后才能编辑、生成或提交文件；禁止在 `main` 上修改任何文件。本地 Git 钩子拒绝在 `main` 上提交和向 `main` 推送，GitHub 规则集拒绝所有直接推送。
4. **必要门禁必须通过**：仓库自检 `repo-check` 与 PR 关联检查 `issue-link` 是当前必需状态检查；首版开发起还要通过 lint、类型检查、单元/黄金场景测试、构建与浏览器测试。远端保护要求分支最新、线性历史与 Squash 合并，管理员同样受约束。

规则由本地钩子、GitHub Actions 与 `main` 规则集三层执行；本地钩子只是提前反馈，远端保护与必需检查才是权威。任何绕过（`git commit --no-verify`、`git push --force`、`gh pr merge --admin`、改弱断言等）都视为违规。

## 1. 开始之前

- 阅读 [README](README.md) 的文档导航，至少读完与本次改动相关的设计文档（规则、提案与待决项见 [设计文档索引](docs/design/README.md)）；AI 代理先读 [AGENTS.md](AGENTS.md)。
- 运行环境：Node.js 24.x、pnpm 11.x、Git；美术与音频贡献还需安装 Git LFS（克隆后执行一次 `git lfs install`）。
- 克隆后执行 `pnpm install`（安装锁定依赖，并触发 `prepare` 把本仓库的 `core.hooksPath` 指向 `.githooks`）；也可手动运行 `pnpm run setup:git`。用 `git config --get core.hooksPath` 应输出 `.githooks`。钩子会拒绝在 `main` 上提交、在提交前运行仓库自检、拒绝直接推送 `main`。
- 依赖与最小脚本已落地：`pnpm dev` 启动本地页面，`pnpm check` 顺序运行仓库自检、`lint`、`format:check`、`typecheck`、`test` 与 `build`；`pnpm-lock.yaml` 必须与 `package.json` 同步提交。

## 2. Issue、分支、提交与合并

- **先 Issue，后分支**：任何改动（包括文档、配置、素材与依赖升级）先有本仓库 Issue，写清问题、范围与验收标准；再从最新 `main` 创建短分支。没有 Issue 的 PR 会被 `issue-link` 检查拒绝。
- **禁止在 `main` 上工作**：创建并切换到工作分支后才允许修改文件；分支命名推荐 `<type>/<issue-number>-<kebab-case-slug>`，例如 `feat/12-road-network`、`chore/1-repo-workflow-gates`。分支只服务一个目标，合并后删除。
- **提交与推送**：在分支上按 Conventional Commits 提交并推送到 `origin`；禁止直接推送 `main`、强推 `main` 或删除 `main`。本地 `pre-push` 钩子会拦截向 `main` 的推送。
- **PR 必须关联 Issue**：PR 正文必须保留 `Closes #<issue>`（或 `Fixes` / `Resolves`），且关联 Issue 真实存在、处于打开状态、不是另一个 PR。不得用 `Refs #N` 代替关闭关键字；如果 PR 描述更新，`issue-link` 会重新检查。
- **提交信息**遵循 [Conventional Commits](https://www.conventionalcommits.org/)：

```text
<type>(<scope>): <summary>

[可选正文：解释为什么、改了什么、如何验证]

[可选脚注：BREAKING CHANGE: ... / Refs: #123]
```

| type | 用途 |
| --- | --- |
| `feat` | 新能力或玩家可见的新内容 |
| `fix` | 修复缺陷 |
| `docs` | 仅文档 |
| `refactor` | 不改变行为的代码重构 |
| `perf` | 性能优化 |
| `test` | 测试补充或修正 |
| `build` | 构建、依赖或工具链 |
| `ci` | 持续集成配置 |
| `chore` | 其他不改变产品行为的维护 |
| `style` | 仅格式调整 |
| `revert` | 回滚既有提交 |

- `type` 与 `scope` 用英文小写；`scope` 可选，推荐使用 `economy`、`combat`、`render`、`ui`、`assets`、`repo` 等稳定词。摘要用中文或英文均可，使用祈使语气、不加句号，建议不超过 72 个字符。
- 破坏性变更在 type 后加 `!`，并在脚注写 `BREAKING CHANGE:`。
- 一个提交只做一件逻辑上的事，并保证单独可以构建、测试和回滚。格式化、重命名与行为改动不要混在同一提交。
- **合并方式**：只允许 Squash merge，保持 `main` 线性；合并前必须所有必需检查通过、分支同步最新 `main`；合并后删除分支。维护者同样走完整流程。
- 不提交密钥、`.env`、日志、依赖目录、构建产物、本地存档或非 pnpm 锁文件。`pnpm-lock.yaml` 必须随依赖变更提交。

示例：

```text
feat(economy): 实现面包生产链

- 农舍产出小麦，磨坊加工为面粉，面包房烘烤面包
- 生产建筑缺少原料时停工，并在建筑面板显示原因
- 追加黄金场景测试，验证投入产出守恒

Refs: #12
```

## 3. 一次改动的流程

1. 创建或认领本仓库 Issue，写清问题、范围与验收标准；PR 正文最终用 `Closes #N` 关联它。
2. 确认工作区与 `main` 同步后，从最新 `main` 切出工作分支。若当前在 `main` 上，禁止修改、格式化或生成任何文件。
3. 在分支上小步实现并频繁验证，按 Conventional Commits 提交。
4. 推送分支并创建 PR，填写 [PR 模板](.github/PULL_REQUEST_TEMPLATE.md)；正文必须包含 `Closes #N`，并附验证、截图与素材来源（如适用）。
5. 等待 `repo-check`、`issue-link` 及所有适用门禁通过，保持分支最新；完成审阅（小团队允许作者自审）后 Squash 合并并删除分支。

## 4. 质量门禁

| 时点 | 检查 | 合并要求 |
| --- | --- | --- |
| 当前 | `repo-check`（`pnpm run check:repo`） | 远端必需状态检查；本地 `pre-commit` 同步运行 |
| 当前 | `issue-link`（PR policy 工作流） | 远端必需状态检查；PR 必须关联真实、打开、非 PR 的本仓库 Issue |
| 当前（已落地） | `quality`：`pnpm check`（仓库自检、lint、format:check、typecheck、test、build） | CI 必须全绿、本地 PR 前必须运行；当前尚未加入远端必需检查列表，待维护者按治理流程提升 |
| 工具链 / 依赖改动 | `pnpm install --frozen-lockfile` 与 `pnpm check` | 提交锁文件；新增或变更依赖同步更新第三方声明 |
| UI / 渲染改动 | 浏览器测试与 50% / 100% / 200% 截图或录屏 | 附在 PR 中；Playwright 作为 M2-00 前置接入（首个可交互切片为 M2），视觉回归在首版发布前补齐 |
| 核心模拟改动 | 单元测试 + 黄金场景 | 同一初始状态、种子与命令序列必须得到相同哈希 |
| 存档格式改动 | 兼容性测试与迁移说明 | 破坏兼容需提升版本并写 ADR/迁移步骤 |

远端必需状态检查由 GitHub `main` 规则集强制执行，规则与核查命令见 [仓库治理](docs/GOVERNANCE.md)；`quality` 工作流已在 CI 运行，但在维护者完成规则集变更前不构成 GitHub 的强制合并条件，因此审阅时同样不得跳过。测试不能调用真实网络、系统时间或未固定种子的随机数。缺陷修复必须先写出能复现问题的测试（纯文档或纯资源修复除外）。`--no-verify`、`--admin` 或删除、改弱检查都不是通过门禁的方式。

## 5. 代码与架构纪律

- `src/core` 是权威规则层：纯 TypeScript，不依赖 DOM、PixiJS、React、Node API、系统时钟或全局可变状态。经济与位置结算优先使用整数/定点数，随机数必须来自显式种子。
- 渲染层只读模拟状态并发出玩家命令，不计算伤害、价格或生产结果；UI 层不重写规则，只调用核心导出的命令与查询。
- 内容数据化：建筑、配方、单位、关卡与平衡参数放在内容目录中，不写死在流程代码里；新增内容必须有校验与测试。
- 依赖从简。引入重量级库、改变渲染引擎、存档格式或模块边界，必须先写 ADR 并合并，再改代码。包管理器只使用 pnpm。
- 文件与目录使用英文 kebab-case；类型用 PascalCase，函数与变量用 camelCase；数据 ID 使用英文 `snake_case` 且发布后不复用。玩家可见文本从第一行界面代码起就通过本地化表管理。
- 内容 ID 的 `命名空间:名称` 方案见已接受的 [ADR-0005](docs/adr/0005-content-namespace.md)（2026-12-28）；自接受日起运行时、内容注册表与存档使用 `命名空间:名称`（内置 `base:`），旧草案 `snake_case` 数据在实现前统一补齐前缀，不得混用两套格式。
- 文档默认用简体中文；代码、标识符与提交 type 用英文。注释解释原因与约束，不重复代码表面行为。
- 内存、调度、寻路缓存与 AI 分层遵守 [ADR-0003](docs/adr/0003-runtime-memory-and-ai.md)：稳态热路径低分配、事件驱动唤醒、单位层任务队列与状态机、指挥官层效用评分（必要时行为树）、文本数据与调试优先。规则、数值与物流改动须有对应测试与设计注记。
- Electron 外壳（打包阶段）只做薄适配：renderer 保持 `contextIsolation: true`、关闭 `nodeIntegration`；主进程与 preload 不承载规则，Web 与 Windows renderer 共用同一份前端构建产物；依赖版本以 `package.json` 与 `pnpm-lock.yaml` 为准。

## 6. 规则、内容与文档

- 涉及公式、经济数值、战斗规则或玩家体验取舍的改动，先写清问题、可选方案、决策和验收场景；影响长期架构的写入 `docs/adr/`。
- 设计文档必须用“已确认 / 草案提议 / 原作查证 / 待定”区分状态（见 [设计文档索引](docs/design/README.md)）；未确认的数值、机制与分期不得写成既定事实，确认后须回写设计文档与 CHANGELOG。
- 原版或社区重制的资料整理放在 `docs/reference/`，遵循 [原版资料库](docs/reference/README.md) 的来源锚点、快照与“原版继承 / KMR 改动 / 未知”标注；只做事实摘要并附引用，不复制第三方代码、Wiki 原文、数据表或素材。设计文档写作与模板见 [设计文档体系](docs/design/00-document-system.md)。
- 检索原版资料可先用本地缓存：`pnpm run reference:sync` 同步 KaM Remake 文档文本与 Wiki 到被 gitignore 的 `.reference/`，`pnpm run reference:search -- <关键词>` 离线检索（见 [本地资料缓存与离线检索](docs/reference/kam-remake/local-search.md)）。缓存是第三方原文，不得复制进仓库或发布包。
- 已接受的 ADR 是历史记录，不回写结论；被取代时标为 `Superseded` 并链接新 ADR。
- 用户可见的改动在 [CHANGELOG](CHANGELOG.md) 的 `Unreleased` 下追加条目；纯内部重构可省略。
- 文档中的本地链接必须有效，由 `check:repo` 自动校验。

## 7. 素材与第三方内容

- **禁止**提交从原作或任何未授权来源提取、下载、截图描摹的图片、音频、字体、地图、文本、代码或数据；也禁止把原作 Logo、角色或具体美术作品稍作修改后使用。
- 新增素材必须能说明来源与许可，并按 [素材政策](docs/ASSET_POLICY.md) 登记。来源不明即视为不可用。
- AI 辅助生成的素材必须记录工具、日期、提示词意图与人工修改，由维护者审核风格、版权风险与质量后方可合入；不得要求模型模仿在世艺术家或复刻原作具体作品。
- 大体积源文件与媒体使用 Git LFS；不提交缓存、预览工程或导出临时文件。第三方依赖的许可证需与 MIT 项目兼容，并在引入时记录。

## 8. 完成定义（Definition of Done）

一项工作只有在以下条件都满足时才算完成：

- [ ] Issue 中的验收标准逐条满足，范围外改动已拆分。
- [ ] 适用门禁全部通过，并新增或更新了测试。
- [ ] 相关设计文档、ADR 与 CHANGELOG 已同步。
- [ ] 素材来源、许可证与修改记录已登记，PR 附视觉证据（如适用）。
- [ ] 完整 diff 已自查，无密钥、生成物、无关格式改动或遗漏文件。
- [ ] PR 已获审阅并按约定方式合并。

## 9. 报告问题

使用 [缺陷模板](.github/ISSUE_TEMPLATE/bug_report.yml) 并提供提交号、系统/浏览器、复现步骤、种子、日志或最小存档。安全问题不要公开披露可利用细节或密钥，先通过 GitHub 仓库的私密漏洞报告渠道联系维护者。
