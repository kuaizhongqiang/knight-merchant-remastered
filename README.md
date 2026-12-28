# 骑士与商人：复刻版

> 工作标题 · Knight & Merchant Remastered

用现代 Web 技术与全新美术，重做 1998 年经典中世纪等距即时战略游戏《骑士与商人》（Knights and Merchants）的核心体验：**修路、运输、生产、供给、练兵、征战**。

> [!IMPORTANT]
> 本项目是非官方、从零开始的复刻与致敬项目，与 Joymania Entertainment、TopWare Interactive 及其关联方无关。仓库不包含、也不接受从原作提取的美术、音频、关卡、文本或代码。名称、商标与素材的合规边界见 [素材政策](docs/ASSET_POLICY.md)。

## 当前状态

- **阶段：策划阶段（决策冻结 + 规格齐全）**。项目按策划阶段 / 首版开发 / 后续开发三阶段推进；仓库基线、技术路线与工具链已落地，道路、搬运、生产等可玩切片尚未实现。
- **已有**：项目定位与技术决策（ADR-0002 / ADR-0003 / ADR-0004 / ADR-0005）、仓库规范与治理规则、Issue → 分支 → PR → 门禁的强制流程、锁定的 pnpm 依赖、ESLint / Prettier / TypeScript / Vitest 质量门禁、可运行的起始页面与 20 Hz 模拟时钟测试，以及 [设计文档整理](docs/design/README.md)（已接受 ADR-0004 确定性与存档、ADR-0005 内容命名空间）；另有 [实时开发计划](docs/plan/README.md)（含 13 份系统规格骨架、验收矩阵与开放问题）、[交互与操作基线](docs/UX_CONTROLS.md)、[音频方向](docs/AUDIO_DIRECTION.md)、[测试与基准基线](docs/TEST_AND_BENCHMARK.md)、命名与本地化基线，以及以 KaM Remake 为来源的 [原版资料库](docs/reference/README.md) 与 [设计文档体系](docs/design/00-document-system.md) 框架（系统规格内容与数值待查证）。
- **尚无**：最小数值表与资料条目（待补）、PixiJS 场景与模拟切片、Electron 外壳与 Windows 安装包、Playwright 浏览器测试、美术与音频资产。下一步见 [路线图](docs/ROADMAP.md)。

## 我们想做成什么

- **会呼吸的等距村庄**：全新高清手绘 2.5D 美术，保留中世纪田园的尺度感与生活感，同时让建筑状态、道路和货物一眼可读。
- **以道路为骨架的间接经济**：建筑必须通过道路接入物流网络，由建筑工施工、搬运工逐件运送货物。没有瞬移，没有无限仓库；堵点会真实地影响生产。
- **有重量的生产链**：原料 → 加工 → 成品，食物养活工人，军备武装军队。玩家的乐趣来自规划、观察、定位瓶颈并优化，而不是比拼点击速度。
- **有指挥感的战斗**：小队编组、阵型、士气、地形与后勤共同决定战果，让经济成果在战场上得到检验。
- **现代化的体验**：1080p 以上清晰显示、缩放与图层控制、运输规则与库存告警、生产统计、暂停与调速、可靠存读档、完整教学与键位设置。

首版聚焦**单人体验**：教学、原创战役与对 AI 的遭遇战；不包含联机。完整边界见 [游戏概念](docs/GAME_CONCEPT.md)。

## 技术基线

| 方面 | 选择 |
| --- | --- |
| 语言 | TypeScript 6.0，严格模式，ESM |
| 渲染 | PixiJS 8.24（依赖已锁定；首个场景在首版开发的 B3 世界与表现底座接入，WebGL2 为验收入口） |
| 界面 | React 19.3 + ReactDOM（仅负责 DOM HUD 与菜单，不承载规则） |
| Windows 外壳 | Electron（决策已定；外壳、签名与打包在垂直切片稳定后接入） |
| 构建与包管理 | Vite 8.4 + pnpm 11，Node.js 24 LTS |
| 代码质量 | ESLint 10 + Prettier 3.10 |
| 测试 | Vitest 5.1（已接入单元测试）；Playwright 作为 M2-00 前置接入（首个可交互切片为 M2） |
| 发布验收入口 | Web（最新两个大版本 Chrome / Edge）与 Windows App；1920×1080 基线 |

选型依据与 Rust、Phaser 4、Godot 4 C#、Unity 6、Tauri 的取舍见 [ADR-0002](docs/adr/0002-tech-baseline.md)；低分配运行时、调度与 AI 行为约束见 [ADR-0003](docs/adr/0003-runtime-memory-and-ai.md)。依赖已安装并锁定，Electron 外壳、Playwright 与最终美术按路线图接入。

## 文档导航

| 文档 | 内容 |
| --- | --- |
| [游戏概念](docs/GAME_CONCEPT.md) | 原作是什么、哪些体验必须保留、首版范围与版权边界 |
| [路线图](docs/ROADMAP.md) | 策划阶段 / 首版开发 / 后续开发三阶段、底座分层、美术工序、退出标准与当前下一步 |
| [架构](docs/ARCHITECTURE.md) | 确定性模拟、渲染与 UI 分层、内存/AI 纪律、性能与测试预算 |
| [技术基线 ADR](docs/adr/0002-tech-baseline.md) | TypeScript、PixiJS、React、Electron（Windows）与发布形态 |
| [运行时与 AI 行为 ADR](docs/adr/0003-runtime-memory-and-ai.md) | 低分配调度、寻路缓存、AI 分层、可观察优先与编辑策略 |
| [实时开发计划](docs/plan/README.md) | 三阶段执行与状态看板、逐层工作包、资产清单、验收矩阵与开放问题 |
| [设计文档索引](docs/design/README.md) | 已确认规则、机制草案、模组提纲、原作查证、待决项与系统规格入口 |
| [原版资料库](docs/reference/README.md) | 以 KaM Remake 仓库与 Wiki 为来源的项目总览、来源地图、快照、覆盖矩阵与引用规范（资料事实，不是我们的决定） |
| [本地资料检索](docs/reference/kam-remake/local-search.md) | 把 KaM Remake 文档（含 PDF/DOCX 抽取文本）与 Wiki 同步到本地缓存并离线全文检索；原文不入库、不随包分发 |
| [原版手册（仅本地）](docs/reference/original-manual.md) | 原版手册的官方/正版渠道调研与 `reference:manual` 本地导入；手册原文不入库、不随包分发 |
| [复刻设计文档体系](docs/design/00-document-system.md) | 资料事实与我们的设计如何分层、状态标记、从资料到决定的流程与系统规格模板 |
| [确定性与存档 ADR（Accepted）](docs/adr/0004-simulation-and-save.md) | 确定性、快照存档、可作弊命令与迁移规则（2026-12-28 接受） |
| [内容命名空间 ADR（Accepted）](docs/adr/0005-content-namespace.md) | `命名空间:名称` 内容 ID 方案（2026-12-28 接受） |
| [美术方向](docs/ART_DIRECTION.md) | 视觉目标、等距规格、动画与 UI 风格 |
| [交互与操作基线](docs/UX_CONTROLS.md) | 键鼠语义、HUD 信息层级、告警可读性与原版/KMR 操作对照 |
| [音频方向](docs/AUDIO_DIRECTION.md) | 音频体验目标、分类、技术规格与准入规则 |
| [测试与基准基线](docs/TEST_AND_BENCHMARK.md) | 测试分层、黄金场景/状态哈希口径、不变量与基准报告模板 |
| [素材政策](docs/ASSET_POLICY.md) | 版权红线、来源登记、AI 辅助与 Git LFS |
| [第三方声明](THIRD_PARTY_NOTICES.md) | 随包第三方组件、字体与素材的许可证记录 |
| [贡献指南](CONTRIBUTING.md) | 四条硬规则、Issue/分支/PR 流程、质量门禁与完成定义 |
| [仓库治理](docs/GOVERNANCE.md) | 本地钩子、PR 关联 Issue 检查、main 规则集与核查命令 |
| [AI 代理规则](AGENTS.md) | 智能编码代理的分支、PR、门禁与报告义务 |
| [更新日志](CHANGELOG.md) | 用户可见与工程重要变更 |

## 参与开发

1. 阅读 [贡献指南](CONTRIBUTING.md)、[仓库治理](docs/GOVERNANCE.md) 与 [素材政策](docs/ASSET_POLICY.md)；规则草案与待决项见 [设计文档索引](docs/design/README.md)。任何改动先创建或认领 Issue，再切工作分支；禁止在 `main` 上修改、提交或推送。
2. 环境为 Node.js 24.x 与 pnpm 11.x。首次克隆执行 `git lfs install` 与 `pnpm install`（自动运行 `prepare` 启用本地钩子；也可以手动运行 `pnpm run setup:git`）。
3. 本地命令：`pnpm dev` 启动 `http://127.0.0.1:5173`；`pnpm check` 顺序执行仓库自检、lint、format:check、typecheck、test 与 build；`pnpm build` 产物输出到 `dist/`；资料检索先用 `pnpm run reference:sync` 拉取 KaM Remake 文档文本到本地缓存，再用 `pnpm run reference:search -- <关键词>` 离线检索（见 [本地资料检索](docs/reference/kam-remake/local-search.md)）。
4. 门禁：`repo-check` 与 `issue-link` 是 `main` 规则集的必需检查；`quality` 工作流执行 `pnpm check`，PR 合并前必须全绿，当前尚未提升为远端必需检查。PR 正文必须写 `Closes #<issue>`，所有要求满足后仅允许 Squash 合并。
5. Electron 外壳、Playwright 浏览器测试、美术与音频资产以及首版两种可玩形式按 [路线图](docs/ROADMAP.md) 推进。

## 许可与声明

- 代码与文档采用 [MIT License](LICENSE)，除非文件或目录另有说明。
- 美术、音频、字体等资产各自保留其许可证与来源记录；**原作者素材不在本项目许可范围内，也不会被引入仓库**。
- 《Knights and Merchants》及相关名称、商标与作品的权利归其权利人所有。本项目仅以说明性方式提及原作；对外发布前须另行完成名称、商标、素材授权与平台合规复核。
