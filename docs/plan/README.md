# 实时开发计划总览

> 状态：实时跟踪 · 版本：v0.1 · 更新：2026-12-28
> 关联：Issue `#19` · 权威依据：[路线图](../ROADMAP.md)、[游戏概念](../GAME_CONCEPT.md)、[架构](../ARCHITECTURE.md)
> 更新规则：每个相关 PR 同步状态、证据与阻塞；仅记录已核实事实，未查证写“未知/待验证”，不预填未实测数值。

本目录是三阶段路线的**执行与状态层**，与静态基线文档分工：[ROADMAP](../ROADMAP.md) 定方向与退出标准，本目录与 [系统规格](../design/systems/) 记录工作包、规则状态、资产状态、验收证据和开放问题。

## 阶段与层状态看板

| 阶段 / 层 | 当前状态 | 阻塞或待拍板 | 责任入口 |
| --- | --- | --- | --- |
| 策划阶段 | 进行中（前置基线已完成；D-01~D-05 决策已全部拍板） | ADR-0004/0005 实现细节、P-1/P-3/P-4 文档与数值核验 | [策划阶段清单](01-planning-phase.md) |
| B0 工程与规范底座 | 已落地（随 PR 增量维护） | 无 | [首版工作包](02-first-release.md) |
| B1 权威模拟底座 | 未开始（仅 20 Hz 时钟常量与单测） | 无决策阻塞（ADR-0004 已接受；序列化/哈希实现细节待细化） | [simulation-core](../design/systems/simulation-core.md) |
| B2 内容与扩展预留 | 未开始（仅 `assets/manifest` 实体） | 无阻塞；ADR-0005 已接受，按 `base:` 规则实现 | [content-registry](../design/systems/content-registry.md) |
| B3 世界与表现底座 | 未开始 | 键位与缩放值待定 | [UX_CONTROLS](../UX_CONTROLS.md) |
| S1 地形与路网 | 未开始 | 无阻塞；道路仅横竖 4 向、斜向阶梯式已确认 | [map-terrain](../design/systems/map-terrain.md)、[roads-logistics](../design/systems/roads-logistics.md) |
| S2 建筑与施工 | 未开始 | 解锁链与原版数值待实机核对 | [construction](../design/systems/construction.md) |
| S3 货物与生产链 | 未开始 | 最小数值表按原版搬用原则待实机核对 | [economy-production](../design/systems/economy-production.md) |
| S4 单位与物流 | 未开始 | 拥堵与队列细则待实现前细化 | [units-movement](../design/systems/units-movement.md) |
| S5 人口、招募与食物 | 未开始 | 草案数值已确认，待试玩验证 | [population-food](../design/systems/population-food.md) |
| S6 军事与战斗 | 未开始 | 兵种与装备链数值待原版核对 | [military-combat](../design/systems/military-combat.md) |
| 官方修改器页面 | 未开始（功能范围已确认） | 呼出键位、锁定语义与存档/哈希记录待定 | [cheat-console](../design/systems/cheat-console.md) |
| P 对战模式 / 任务模式 | 未开始 | 对战地图与任务内容规格待锁定 | [ai-standard](../design/systems/ai-standard.md)、[versus-mode](../design/systems/versus-mode.md)、[mission-mode](../design/systems/mission-mode.md) |
| 发布形态 | 未开始 | 名称与素材合规复核待发布前完成 | [首版工作包](02-first-release.md) |
| 后续开发 | 未启动（仅候选池） | 各项启动前写 Issue 与 ADR | [后续开发候选池](03-follow-up.md) |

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

1. 状态只允许四种：`已落地`、`进行中`、`未开始`、`阻塞`；每条状态变更注明日期与关联 PR/Issue。
2. 计划条目先有 Issue 再进入实现；范围变化先改 Issue 或写 ADR，再回写本目录与 [路线图](../ROADMAP.md)。
3. 原作/KMR 事实只带来源锚点写入 [原版资料库](../reference/README.md)，本目录引用条目编号；不复制 KMR 代码、数据表或素材。
4. 验收证据必须指向真实测试命令、报告或截图；未运行的检查不得标为通过。

## 相关文档

- [计划审查意见（2026-12-28，非执行基线）](review-2026-12-28.md)
- [路线图](../ROADMAP.md) · [设计文档体系](../design/00-document-system.md) · [设计文档索引](../design/README.md)
- [测试与基准基线](../TEST_AND_BENCHMARK.md) · [素材政策](../ASSET_POLICY.md) · [资产清单](../../assets/manifest/README.md)
