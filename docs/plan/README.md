# 实时开发计划总览

> 状态：实时跟踪 · 版本：v0.2 · 更新：2026-12-28
> 关联：Issue `#19`、Issue `#22` · 权威依据：[路线图](../ROADMAP.md)、[游戏概念](../GAME_CONCEPT.md)、[架构](../ARCHITECTURE.md)
> 更新规则：每个相关 PR 同步状态、证据与阻塞；仅记录已核实事实，未查证写“未知/待验证”，不预填未实测数值。

本目录是三阶段路线的**执行与状态层**，与静态基线文档分工：[ROADMAP](../ROADMAP.md) 定方向与退出标准，本目录与 [系统规格](../design/systems/) 记录工作包、规则状态、资产状态、验收证据和开放问题。

## 阶段与层状态看板

| 阶段 / 层 | 当前状态 | 阻塞或待拍板 | 备注 | 责任入口 | 更新日期 | 关联 PR/Issue |
| --- | --- | --- | --- | --- | --- | --- |
| 策划阶段 | 进行中 | Q-17a、Q-18、Q-19、Q-22、P-1~P-6 文档与数值核验 | 前置基线已完成；D-01~D-05 决策已全部拍板 | [策划阶段清单](01-planning-phase.md) | 2026-12-28 | `#19`、`#22` |
| B0 工程与规范底座 | 已落地 | 无 | 随 PR 增量维护 | [首版工作包](02-first-release.md) | 2026-12-28 | `#15`、`#22` |
| B1 权威模拟底座 | 未开始 | Q-17a（B1 前置细则，M0-02 定稿） | 仅 20 Hz 时钟常量与单测；ADR-0004 已接受 | [simulation-core](../design/systems/simulation-core.md) | 2026-12-28 | `#22` |
| B2 内容与扩展预留 | 未开始 | Q-19（ID 字符集细则） | 仅 `assets/manifest` 实体；ADR-0005 已接受，按 `base:` 规则实现 | [content-registry](../design/systems/content-registry.md) | 2026-12-28 | `#22` |
| B3 世界与表现底座 | 未开始 | 无 | 默认键位与缩放初值已定（[UX_CONTROLS](../UX_CONTROLS.md)），待试玩微调 | [UX_CONTROLS](../UX_CONTROLS.md) | 2026-12-28 | `#22` |
| S1 地形与路网 | 未开始 | 无 | 道路仅横竖 4 向、斜向阶梯式已确认（属偏离原版特批） | [map-terrain](../design/systems/map-terrain.md)、[roads-logistics](../design/systems/roads-logistics.md) | 2026-12-28 | `#22` |
| S2 建筑与施工 | 未开始 | Q-18（原版解锁链核验或降级） | 基础单位/搬运/建筑工最小任务在 M3-06 先行 | [construction](../design/systems/construction.md) | 2026-12-28 | `#22` |
| S3 货物与生产链 | 未开始 | Q-18（生产周期与数值核验或降级） | 最小数值表按原版搬用或降级规则填入；含采集链 | [economy-production](../design/systems/economy-production.md) | 2026-12-28 | `#22` |
| S4 单位与物流 | 未开始 | Q-12、Q-14（运输规则与数值节奏待试玩验证） | S4a 基础单位/搬运/建筑工任务前置 S1；S4b 物流调度与拥堵深化前置 S3 | [units-movement](../design/systems/units-movement.md) | 2026-12-28 | `#22` |
| S5 人口、招募与食物 | 未开始 | Q-18（数值核验或降级） | 草案数值已确认，待试玩验证；金币链与兵源转化已定义 | [population-food](../design/systems/population-food.md) | 2026-12-28 | `#22` |
| S6 军事与战斗 | 未开始 | Q-18（军事细则核验或降级） | 兵营与兵源转化（学堂平民+装备）已定义 | [military-combat](../design/systems/military-combat.md) | 2026-12-28 | `#22` |
| 官方修改器页面 | 未开始 | Q-17b（呼出键位、锁定语义、1 tick 是否消耗材料） | 功能范围已确认 | [cheat-console](../design/systems/cheat-console.md) | 2026-12-28 | `#22` |
| P 对战模式 / 任务模式 | 未开始 | 对战地图与任务内容规格待锁定（P-5） | M6 并行、不阻塞 M7 | [ai-standard](../design/systems/ai-standard.md)、[versus-mode](../design/systems/versus-mode.md)、[mission-mode](../design/systems/mission-mode.md) | 2026-12-28 | `#22` |
| 发布形态 | 未开始 | 名称与商标初步检索（M0-03）、发布前终检 | 名称初步检索前移至 M0-03 | [首版工作包](02-first-release.md) | 2026-12-28 | `#22` |
| 后续开发 | 未开始 | 各项启动前写 Issue 与 ADR | 仅候选池 | [后续开发候选池](03-follow-up.md) | 2026-12-28 | `#22` |

## 文档目录

**计划与状态追踪**
- [01-planning-phase.md](01-planning-phase.md) — 策划阶段任务清单与退出核对
- [02-first-release.md](02-first-release.md) — 首版开发里程碑方案（M0–M8）与逐层工作包
- [03-follow-up.md](03-follow-up.md) — 后续开发候选池

**系统规格（`docs/design/systems/`，沿用[系统规格模板](../design/_template-system-spec.md)）**
- [simulation-core.md](../design/systems/simulation-core.md) · [content-registry.md](../design/systems/content-registry.md)
- [map-terrain.md](../design/systems/map-terrain.md) · [roads-logistics.md](../design/systems/roads-logistics.md)
- [construction.md](../design/systems/construction.md) · [economy-production.md](../design/systems/economy-production.md)
- [units-movement.md](../design/systems/units-movement.md) · [population-food.md](../design/systems/population-food.md)
- [military-combat.md](../design/systems/military-combat.md) · [ai-standard.md](../design/systems/ai-standard.md)
- [versus-mode.md](../design/systems/versus-mode.md) · [mission-mode.md](../design/systems/mission-mode.md) · [cheat-console.md](../design/systems/cheat-console.md)

**资产与制作执行**
- [assets-inventory.md](assets-inventory.md) — 首版资产逐件清单与状态
- [art-pipeline.md](art-pipeline.md) — 资产必经工序执行手册

**验证与开放问题**
- [verification-matrix.md](verification-matrix.md) — 逐层验收矩阵与证据状态
- [open-questions.md](open-questions.md) — 未知、待验证与待拍板清单

## 维护纪律

1. 状态枚举按表区分：本看板严格使用四态 `已落地`、`进行中`、`未开始`、`阻塞`（括号说明移到备注列）；开放问题表使用专用状态集（见 [open-questions.md](open-questions.md)）；资产表使用 [assets-inventory.md](assets-inventory.md) 的制作阶段↔`assets.json` 状态映射。每条状态变更在更新日期与关联 PR/Issue 列注明。
2. 计划条目先有 Issue 再进入实现；范围变化先改 Issue 或写 ADR，再回写本目录与 [路线图](../ROADMAP.md)。
3. 原作/KMR 事实只带来源锚点写入 [原版资料库](../reference/README.md)（`KMR-*`）；原版一手/实机记录用 `ORIG-*` 写入 `docs/reference/original/`；本目录引用条目编号，不复制 KMR 代码、数据表或素材。
4. 验收证据必须指向真实测试命令、报告或截图；未运行的检查不得标为通过；`pnpm run check:repo` 只校验格式与本地链接，不替代人工语义评审。
5. 全局 Q 编号只在 [open-questions.md](open-questions.md) 定义与改状态；系统规格只引用，不重定义。
6. 已接受的 ADR 不回写；实现细则写入系统规格或新 ADR 提案。

## 相关文档

- [计划审查意见（2026-12-28，非执行基线）](review-2026-12-28.md)
- [计划第二轮审查意见（2026-12-28，按问题拆为独立 Issue，非执行基线）](review-2026-12-28-round2.md)
- [路线图](../ROADMAP.md) · [设计文档体系](../design/00-document-system.md) · [设计文档索引](../design/README.md)
- [测试与基准基线](../TEST_AND_BENCHMARK.md) · [素材政策](../ASSET_POLICY.md) · [资产清单](../../assets/manifest/README.md)
