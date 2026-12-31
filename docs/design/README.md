# 设计文档索引与状态约定

> 状态：交接整理 v0.2 · 2026-12-27

本目录整理 2026-12-27 项目讨论交接中的维护者已确认事项、草案提议、原作查证结论与待决项。它不替代已接受的 ADR；与上位文档冲突时，以已接受 ADR 与开放 Issue 的结论为准。

原版/社区重制资料与来源锚点单独放在 [原版资料库](../reference/README.md)；我们自己的文档体系、分层与写作流程见 [设计文档体系](00-document-system.md)。资料事实不混写进设计决定。

## 状态标记

| 标记 | 含义 |
| --- | --- |
| **已确认（维护者）** | 必须遵守的设计决定；改动需维护者明确同意 |
| **草案提议（未确认）** | 讨论中提出的具体实现或数值；可以继续讨论，不得当作已定案实施 |
| **原作查证（未实机）** | 从公开资料整理的结论，尚未实机验证，不是设计决定 |
| **Proposed ADR** | 已写成 ADR 但尚未接受；当前不构成强制约束 |
| **待补 / 风险** | 尚未解决、缺少依据或存在合规风险的事项 |

## 文档导航

| 文档 | 内容 |
| --- | --- |
| [00-document-system.md](00-document-system.md) | 我们的设计文档体系：分层、状态、从资料到决定的流程与写作规范 |
| [04-naming-i18n.md](04-naming-i18n.md) | 现行 ID 规范、核心术语表与本地化基线（含 ADR-0005 过渡约定） |
| [05-ui-style-baseline.md](05-ui-style-baseline.md) | 界面风格基线：原版 1998 界面考证、1920×1080 固定画布高清复现约定、界面/状态矩阵与视觉语言（Issue #53） |
| [06-ui-design-system.md](06-ui-design-system.md) | 界面设计系统：token 分层/唯一来源、共享 CSS 文件职责、对比度与硬编码守卫规则（Issue #54–#57） |
| [07-ui-mockup-review.md](07-ui-mockup-review.md) | 界面 Mockup 自检评审记录：状态矩阵、原版结构还原与偏离、可读性/守卫结果与待确认项（Issue #59–#64） |
| [systems/](systems/simulation-core.md) | 13 份系统规格（B1/B2、S1–S6、P 层与官方修改器页面），按 [路线图](../ROADMAP.md) 分层与[覆盖矩阵](../reference/kam-remake/coverage.md) 建立，状态随开发更新 |
| [systems/ai-capability-framework.md](systems/ai-capability-framework.md) | AI 能力等级（行为成熟度）框架：L0–L3 等级、五轴行为签名、工具数量与操作数量两把尺子、等级与难度档位分离（草案，Issue #171） |
| [_template-system-spec.md](_template-system-spec.md) | 后续系统规格模板（含原版对照与开放问题） |
| [原版资料库](../reference/README.md) | KaM Remake 仓库与 Wiki 的来源地图、快照、覆盖矩阵与资料条目规范 |
| [01-game-design.md](01-game-design.md) | 已确认规则、体验支柱、机制草案、范围与待决项 |
| [02-modding.md](02-modding.md) | 未来模组方向、编辑器边界与分期草案 |
| [03-original-reference.md](03-original-reference.md) | 原作公开资料查证、未验证事项与来源缺口 |
| [ADR-0004：确定性与存档（Accepted）](../adr/0004-simulation-and-save.md) | 固定步长、确定性、快照与迁移草案 |
| [ADR-0005：内容命名空间（Accepted）](../adr/0005-content-namespace.md) | 运行时与存档使用 `命名空间:名称` ID（2026-12-28 接受） |
| [ADR-0006：可作弊命令通道与作弊总开关语义（Accepted）](../adr/0006-cheat-command-mode.md) | 双条件放行、总开关、开关切换命令与残留队列；修订 ADR-0004 第 13 条（2026-12-28 接受，Issue `#51`） |
| [ADR-0007：工具脚本依赖边界（Accepted）](../adr/0007-tools-dependency.md) | 允许 `tools/` 依赖 `core` 公开入口（2026-12-28 接受，Issue `#51`） |
| [ADR-0008：hand 阵营模型公共契约（Accepted）](../adr/0008-hand-faction-contract.md) | 阵营表、`HandId` 归属、命令权限与存档字段（2026-12-28 接受，Issue `#51`） |
| [游戏概念](../GAME_CONCEPT.md) | 体验支柱、复刻边界与首版范围 |
| [路线图](../ROADMAP.md) | 策划阶段 / 首版开发 / 后续开发范围、底座分层、美术工序与待确认标注 |
| [架构](../ARCHITECTURE.md) | 内容注册表、存档与分层约束 |
| [素材政策](../ASSET_POLICY.md) | 素材红线与「原版搬用」数值边界（2026-12-28 已裁决） |

## 编号说明

交接文档中的 “ADR-0002（确定性与存档）” 与 “ADR-0003（内容命名空间）” 已被本仓库先前的 ADR-0002（TypeScript 技术基线）与 ADR-0003（运行时与 AI 行为）占号，因此顺延为 **ADR-0004** 与 **ADR-0005**；两份 ADR 均已于 2026-12-28 接受为 **Accepted**。

## 来源、范围与缺口

- 内容来源：2026-12-27 讨论总结与交接文档；本轮没有实机验证、数值模拟或外部合规审查。
- 当前仓库收录的是可核验的整理稿；交接提到的完整详细文档、职业/兵种定义、数值平衡表等未随资料提供，待补。文中数值不得当作已确认平衡数据。
- 交接目录中未提供配套 `design-docs.patch`，本轮按交接 Markdown 正文整理；若之后取得该补丁，应逐项对照本目录与现有 ADR、路线图，保留已有的 TypeScript 与运行时决策，不得整包覆盖。
- 2026-12-27 新增 [原版资料库](../reference/README.md)（KaM Remake 项目总览、来源地图、快照与覆盖矩阵）和 [设计文档体系](00-document-system.md)、[系统规格模板](_template-system-spec.md)、[资料条目模板](../reference/_template.md)；系统资料条目与我们的系统规格尚未逐项建立，按覆盖矩阵分批补充。
