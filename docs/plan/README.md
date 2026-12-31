# 实时开发计划总览

> 状态：实时跟踪 · 版本：v0.7 · 更新：2026-12-31
> 关联：Issue `#19`、Issue `#22`、Issue `#49`、Issue `#51`、Issue `#161` · 权威依据：[路线图](../ROADMAP.md)、[游戏概念](../GAME_CONCEPT.md)、[架构](../ARCHITECTURE.md)
> 更新规则：每个相关 PR 同步状态、证据与阻塞；仅记录已核实事实，未查证写“未知/待验证”，不预填未实测数值。

本目录是三阶段路线的**执行与状态层**，与静态基线文档分工：[ROADMAP](../ROADMAP.md) 定方向与退出标准，本目录与 [系统规格](../design/systems/) 记录工作包、规则状态、资产状态、验收证据和开放问题。

## 阶段与层状态看板

| 阶段 / 层 | 当前状态 | 阻塞或待拍板 | 备注 | 责任入口 | 更新日期 | 关联 PR/Issue |
| --- | --- | --- | --- | --- | --- | --- |
| 策划阶段 | 进行中 | P-4 数值与 CON-Q1/MOV-Q1/POP-Q1/MIL-Q1/ECO-Q1 局部待定 | 前置基线已完成；D-01~D-05 决策已拍板；Q-06～Q-10、Q-15a/b、Q-17a/Q-17b、Q-18～Q-26 已由 Issue `#51` 拍板，ADR-0006/0007/0008 已于 2026-12-28 Accepted；Q-20a=A 金币两步链已定；Q-11～Q-14 待验证 | [策划阶段清单](01-planning-phase.md) | 2026-12-28 | `#19`、`#22`、`#49`、`#51` |
| B0 工程与规范底座 | 已落地 | 无 | 随 PR 增量维护 | [首版工作包](02-first-release.md) | 2026-12-28 | `#15`、`#22` |
| B1 权威模拟底座 | 未开始 | 无 | 仅 20 Hz 时钟常量与单测；ADR-0004 已接受；[ADR-0006](../adr/0006-cheat-command-mode.md)（作弊开关，Q-17a）与 [ADR-0008](../adr/0008-hand-faction-contract.md)（HandId，Q-26）已于 2026-12-28 Accepted 并生效；[ADR-0007](../adr/0007-tools-dependency.md)（Q-22，M1-06 基准脚本）已 Accepted | [simulation-core](../design/systems/simulation-core.md) | 2026-12-28 | `#22`、`#49`、`#51` |
| B2 内容与扩展预留 | 未开始 | Q-19 剩余细则待 M0-02 定稿（长度上限、其他保留字、命名空间所有权/冲突登记） | 仅 `assets/manifest` 实体；ADR-0005 已接受，Q-19=A 明确合法字符严格 `[a-z][a-z0-9_]*`，按 `base:` 规则实现 | [content-registry](../design/systems/content-registry.md) | 2026-12-28 | `#22`、`#49`、`#51` |
| B3 世界与表现底座 | 未开始 | 无 | 默认键位与缩放初值已定（[UX_CONTROLS](../UX_CONTROLS.md)，Q-09=A，待试玩微调）；Q-15a=A 本地化结构已定；Q-15b=A 分项按 M8-01/M8-02/M8-03 时点锁定；M2-04 仅渲染冒烟 | [UX_CONTROLS](../UX_CONTROLS.md) | 2026-12-28 | `#22`、`#49`、`#51` |
| S1 地形与路网 | 未开始 | 修路成本/耗时原版核验（Q-23=A；查不到按 Q-07/Q-18 降级） | 道路仅横竖 4 向、斜向阶梯式已确认；Q-23=A 工人施工：规划→施工中→完工，建筑工/修路任务现场推进，完工后才并入可通行道路图与连通分量；窄路降效归 S4a（M3-06），每格 1 单位与侧身拥堵归 S4b（M4-04） | [map-terrain](../design/systems/map-terrain.md)、[roads-logistics](../design/systems/roads-logistics.md) | 2026-12-28 | `#22`、`#49`、`#51` |
| S2 建筑与施工 | 未开始 | CON-Q1（M3-04 断言，P-4 初值） | 解锁顺序按 Q-08=B 暂用 KMR 房屋解锁顺序占位并标『KMR 事实，非原版』，待一手核验替换；Q-23=A 道路施工归属 M3-02/M3-06；基础单位/搬运/建筑工最小任务与窄路降效归 S4a（M3-06 先行）；M3 串行顺序见首版工作包 | [construction](../design/systems/construction.md) | 2026-12-28 | `#22`、`#49`、`#51` |
| S3 货物与生产链 | 未开始 | ECO-Q1（采集数值，P-4） | 金币按 Q-20=C 为普通货物写入 `goods.ts`，占仓库 500 容量、逐件搬运、招募从所属仓库扣金币货物，不设阵营金币账户；Q-20a=A 两步链已定：金矿资源点→金矿（采集产出中间产物货物）→铸币厂→金币货物，中间产物与金币均登记进 `goods.ts`/`recipes.ts` 并逐件搬运入库；Q-07=A 未确认数值由 P-4 原创补齐并标来源；Q-18=A 降级矩阵已生效；采集链与生产链按 M4-01/M4-06 分工 | [economy-production](../design/systems/economy-production.md) | 2026-12-28 | `#22`、`#49`、`#51` |
| S4 单位与物流 | 未开始 | Q-12、Q-14（运输规则与数值节奏待试玩验证）、MOV-Q1（M3-06 初始人口，P-4） | S4a 前置 B1–B3/M2（不前置 S1 全层），窄路降效在 M3-06 最小实现；Q-24=A 所有受控人形单位需进食（阈值 1/4），达阈值完成当前原子取放后离岗；S4b 前置 S3、S4a，含每格 1 单位/侧身拥堵（M4-04） | [units-movement](../design/systems/units-movement.md) | 2026-12-28 | `#22`、`#49`、`#51` |
| S5 人口、招募与食物 | 未开始 | Q-12、Q-14（供餐节奏待试玩验证）、POP-Q1（初始人数，P-4） | Q-21=A 兵营消耗新兵+装备训练士兵（装备训练完成时绑定单位）；Q-24=A 阈值 1/4、饱食上限 20 分钟、归零死亡；Q-25=A 食堂库存与补货、军队送粮、有限等待返岗与停工子原因；金币按 Q-20=C 普通货物，来源链按 Q-20a=A 两步链（金矿→中间产物→铸币厂→金币） | [population-food](../design/systems/population-food.md) | 2026-12-28 | `#22`、`#49`、`#51` |
| S6 军事与战斗 | 未开始 | MIL-Q1（装备/训练比例与成本周期，P-4）、原版军事细则合法核验 | Q-10 已关闭：兵种/军事数据照搬原版（合法核验，不复制专有数据文件），AI 研究原代码提炼规则后重写、不照搬代码/数值；Q-21=A 兵营已进首版，M5-03 首次登记 `buildings.ts` | [military-combat](../design/systems/military-combat.md) | 2026-12-28 | `#22`、`#49`、`#51` |
| 官方修改器页面 | 已落地 | 无 | Q-17b=A：F10 呼出（可重绑定）、右侧独立可关闭面板、锁定=下限、1 tick 完成仍结算材料与成本、各本地模式默认关闭且开关入存档；Q-17a=A 双条件放行按 [ADR-0006](../adr/0006-cheat-command-mode.md)（Accepted）实现；M6-01～M6-04 完成 | [cheat-console](../design/systems/cheat-console.md) | 2026-12-31 | `#95`–`#98` |
| P 对战模式 / 任务模式 | 已落地 | 具体对局平衡与数值待试玩验证 | M7-01～M7-05 完成：模式/胜负/重开、AI 经济建军与攻击（仅用可见信息）、对战地图、教学任务与目标面板；对战胜负条件与地图开局配置为原创近似（待 P-5 试玩核验）；M6 已完成（M8-05 发布验收前置） | [ai-standard](../design/systems/ai-standard.md)、[versus-mode](../design/systems/versus-mode.md)、[mission-mode](../design/systems/mission-mode.md) | 2026-12-31 | `#99`–`#103` |
| 发布形态 | 未开始 | M6 全部验收通过（M8-05 前置）、名称与商标初步检索（M0-03）、发布前终检 | 名称初步检索前移至 M0-03；M8-05 前需完成 M6 | [首版工作包](02-first-release.md) | 2026-12-28 | `#22`、`#49` |
| 后续开发 | 未开始 | 各项启动前写 Issue 与 ADR | 仅候选池 | [后续开发候选池](03-follow-up.md) | 2026-12-28 | `#22` |

## 文档目录

**计划与状态追踪**
- [01-planning-phase.md](01-planning-phase.md) — 策划阶段任务清单与退出核对
- [02-first-release.md](02-first-release.md) — 首版开发里程碑方案（M0–M8）与逐层工作包
- [03-follow-up.md](03-follow-up.md) — 后续开发候选池
- [04-github-milestone-plan.md](04-github-milestone-plan.md) — M1–M8 GitHub 里程碑与 Issue 落地方案

**系统规格（`docs/design/systems/`，沿用[系统规格模板](../design/_template-system-spec.md)）**
- [simulation-core.md](../design/systems/simulation-core.md) · [content-registry.md](../design/systems/content-registry.md)
- [map-terrain.md](../design/systems/map-terrain.md) · [roads-logistics.md](../design/systems/roads-logistics.md)
- [construction.md](../design/systems/construction.md) · [economy-production.md](../design/systems/economy-production.md)
- [units-movement.md](../design/systems/units-movement.md) · [population-food.md](../design/systems/population-food.md)
- [military-combat.md](../design/systems/military-combat.md) · [ai-standard.md](../design/systems/ai-standard.md)
- [versus-mode.md](../design/systems/versus-mode.md) · [mission-mode.md](../design/systems/mission-mode.md) · [cheat-console.md](../design/systems/cheat-console.md)

**资产与制作执行**
- [asset-plan.json](asset-plan.json) — 首版美术资产机器可读计划表（世界/界面两级结构、维度字典、帧数/图集/显存估算的单一真源）
- [assets-inventory.md](assets-inventory.md) — 由 `asset-plan.json` 生成的首版资产逐件清单与计划视图（P0 明细、全量骨架、对账规则与发现清单）
- [art-pipeline.md](art-pipeline.md) — 资产必经工序执行手册

**验证与开放问题**
- [verification-matrix.md](verification-matrix.md) — 逐层验收矩阵与证据状态
- [open-questions.md](open-questions.md) — 待验证问题清单（当前无待拍板项）

## 维护纪律

1. 状态枚举按表区分：本看板严格使用四态 `已落地`、`进行中`、`未开始`、`阻塞`（括号说明移到备注列）；开放问题表使用专用状态集（见 [open-questions.md](open-questions.md)）；资产表使用 [assets-inventory.md](assets-inventory.md) 的制作阶段↔`assets.json` 状态映射。每条状态变更在更新日期与关联 PR/Issue 列注明。
2. 计划条目先有 Issue 再进入实现；范围变化先改 Issue 或写 ADR，再回写本目录与 [路线图](../ROADMAP.md)。
3. 原作/KMR 事实只带来源锚点写入 [原版资料库](../reference/README.md)（`KMR-*`）；原版一手/实机记录用 `ORIG-*` 写入 `docs/reference/original/`；本目录引用条目编号，不复制 KMR 代码、数据表或素材。
4. 验收证据必须指向真实测试命令、报告或截图；未运行的检查不得标为通过；`pnpm run check:repo` 只校验格式与本地链接，不替代人工语义评审。
5. 全局 Q 编号在 [open-questions.md](open-questions.md) 定义与改状态；已拍板项从该文件移出并在 Issue 决策记录与对应系统规格/计划/ADR 中记录结论；系统规格只引用，不重定义。
6. 已接受的 ADR 不回写；实现细则写入系统规格或新 ADR 提案。
7. 看板阻塞列必须与 [open-questions.md](open-questions.md) 中未解决且阻塞该层的项一致；已解决项不得出现在阻塞列。系统规格 §12 只使用带系统前缀的局部编号，不重定义全局 Q 状态。

## 相关文档

- [计划审查意见（2026-12-28，非执行基线）](review-2026-12-28.md)
- [计划第二轮审查意见（2026-12-28，按问题拆为独立 Issue，非执行基线）](review-2026-12-28-round2.md)
- [路线图](../ROADMAP.md) · [设计文档体系](../design/00-document-system.md) · [设计文档索引](../design/README.md)
- [测试与基准基线](../TEST_AND_BENCHMARK.md) · [素材政策](../ASSET_POLICY.md) · [资产清单](../../assets/manifest/README.md)
