# 策划阶段任务清单与退出核对

> 状态：实时跟踪 · 版本：v0.2 · 更新：2026-12-28
> 关联：Issue `#19`、Issue `#22` · 阶段：策划阶段（当前） · 权威依据：[路线图](../ROADMAP.md)、[设计文档体系](../design/00-document-system.md)
> 退出口径：决策冻结 + 规格齐全，使首版开发 M1（B1）开工无阻塞；B0 已在策划阶段落地并持续维护。

## 1. 已落地的前置基线

| 项 | 状态 | 证据 |
| --- | --- | --- |
| 仓库纪律、治理与门禁 | 已落地 | `AGENTS.md`、`CONTRIBUTING.md`、[仓库治理](../GOVERNANCE.md)、必需检查 `repo-check` / `issue-link` |
| 技术基线与依赖锁 | 已落地 | ADR-0002/0003、`package.json`、`pnpm-lock.yaml`、20 Hz 时钟与单测 |
| 工程契约与验收基线 | 已落地 | [架构](../ARCHITECTURE.md)、[交互基线](../UX_CONTROLS.md)、[音频方向](../AUDIO_DIRECTION.md)、[测试与基准基线](../TEST_AND_BENCHMARK.md)、[命名与本地化基线](../design/04-naming-i18n.md) |
| 资产登记实体与版权红线 | 已落地 | [素材政策](../ASSET_POLICY.md)、[资产清单](../../assets/manifest/README.md)`assets.json`（空清单） |
| 原版资料库框架与本地检索 | 已落地 | [资料库](../reference/README.md)、[覆盖矩阵](../reference/kam-remake/coverage.md)、`reference:sync` / `reference:search` |

## 2. 待冻结决策

| 编号 | 决策项 | 状态 | 阻塞 | 依据与记录入口 |
| --- | --- | --- | --- | --- |
| D-01 | [ADR-0004](../adr/0004-simulation-and-save.md) 确定性与存档 | 已解决（2026-12-28 接受全部提案内容，含第 13 条「可作弊」；实现细节在 M0-02 写入系统规格或新 ADR 提案） | Q-17a（B1 前置细则） | ADR、[simulation-core](../design/systems/simulation-core.md)、[cheat-console](../design/systems/cheat-console.md)、[开放问题](open-questions.md) |
| D-02 | [ADR-0005](../adr/0005-content-namespace.md) 内容命名空间 | 已解决（2026-12-28 接受；ID 细则在 M0-02 定稿） | Q-19（命名空间字符集冲突） | ADR-0005、[content-registry](../design/systems/content-registry.md)、[开放问题](open-questions.md) |
| D-03 | 照搬原作还是修改玩法规则与数值 | 已解决（2026-12-28：首版开发采用原版搬用；合法核验、不复制专有数据文件；适用范围与优先级见 §2.1） | Q-18（原版核验与降级） | [游戏规则草案](../design/01-game-design.md) §1、[素材政策](../ASSET_POLICY.md) §6、本文件 §2.1 |
| D-04 | 核心草案数值（招募、饱食、进食地点、道路效率、仓库/库存上限、拥堵） | 已解决（2026-12-28 确认；道路仅横竖 4 向、斜向阶梯式；仍待原型与试玩验证） | 无 | [economy-production](../design/systems/economy-production.md)、[population-food](../design/systems/population-food.md)、[roads-logistics](../design/systems/roads-logistics.md)、[游戏规则草案](../design/01-game-design.md) §3 |
| D-05 | 官方修改器页面与可作弊命令（仓库增减/锁定、1 tick 完成生产与建造） | 已解决（2026-12-28 确认功能范围；界面与确定性细则见 Q-17a/Q-17b） | 无 | [cheat-console](../design/systems/cheat-console.md)、[UX_CONTROLS](../UX_CONTROLS.md)、[开放问题](open-questions.md) |

### 2.1 D-03 原版搬用适用范围与数值优先级（2026-12-28 按审查意见 R-02 写入）

| 类别 | 范围 | 优先级与处理 |
| --- | --- | --- |
| ① 维护者特批偏离原版 | 道路仅横竖 4 向连接、斜向阶梯式（不采用原作查证中的斜向直接连接） | 明确标「修改：偏离原版」，从「原版搬用」字面范围排除；不因原版核验而回退 |
| ② 数值类参数 | 招募价、队列上限、饱食上限与阈值、仓库容量、单次搬运量、迎面侧身代价、生产周期与配方数值、建造成本、解锁顺序 | 原版合法核验值优先；M0 截止前查不到时按 §3.1 降级矩阵回退到已确认草案值，并标「修改：原创近似（待核验）」；[首版里程碑方案](02-first-release.md) 工作包正文中的数字只是当前草案快照，M0-01 锁定后必须在同一 PR 同步回写 |
| ③ 原创设计参数 | 标准难度 AI 攻击参数与数值、战斗公式、内容 ID 与注册表结构、UI 键位初值（非原版复刻） | 属原创设计，不属于「原版搬用」；按原型、对局测试与试玩验证并标来源 |

## 3. 资料查证与规格产出

按 [设计文档体系](../design/00-document-system.md) 六步流程推进：资料条目（带 `KMR-*` 或 `ORIG-*` 编号与来源锚点）→ 对照表 → 维护者拍板 → 系统规格 → 同步索引与覆盖矩阵。

### 3.1 原版核验执行规则与降级矩阵（2026-12-28 按审查意见 R-03 写入，Q-18 按审查意见采用）

1. **执行与证据形式**：由维护者或经其指定的人在合法持有的 1998 原版（记录版本号、语言版本、补丁号）上做计时或对照；可入库证据为原创文字与自绘记录表（版本、日期、观测条件、计时读数、观测者），必要时附自绘示意图，不将游戏截图入库，保证其他评审者可审查原始读数。
2. **独立来源编号与锚点**：原版一手资料/实机记录使用 `ORIG-<领域缩写>-<序号>` 编号，存放 `docs/reference/original/`（与 `docs/reference/kam-remake/` 物理分开）；锚点格式 `ORIG-MANUAL:<页码>@<日期>`、`ORIG-PLAY:<日期>/<场次>`；KMR 快照继续用 `KMR-*`，两者字段关联但目录与编号隔离。详见 [资料库索引](../reference/README.md) §4。
3. **查不到的降级矩阵**（若 M0 截止前仍无法合法核验）：

| 编号 | 未知事实 | 降级结论（首版） | 状态标记 |
| --- | --- | --- | --- |
| Q-06 | 1998 原版迷雾规则 | 首版不做战争迷雾；原版规则保持未知 | 原创范围决定 |
| Q-07 | 1998 原版精确生产周期与建筑/兵种数值 | 保留已确认草案值（仓库 500、搬运 1 件、招募 1 金币/队列 5、饱食 20 分钟与 1/3 阈值、侧身 10 tick 等）并标「修改：原创近似（待核验）」；其余未确认数值由 P-4 以原创设计补齐并标来源 | 修改：原创近似 |
| Q-08 | 1998 原版房屋解锁顺序 | 按最小建筑集原创定义解锁链，不照搬 KMR 顺序 | 修改：原创近似 |
| Q-09 | 1998 原版操作键位与术语 | 采用 [UX_CONTROLS](../UX_CONTROLS.md) 原创默认键位初值与 [命名基线](../design/04-naming-i18n.md) 术语表 | 原创设计 |
| Q-10 | 1998 原版军事细则与 AI 参数 | 战斗公式与标准难度 AI 参数原创并验证，不照搬 KMR 数值 | 原创设计 |

### 3.2 规格产出清单

| 序号 | 产出 | 对应覆盖矩阵 | 状态 | 备注 | 入口 |
| --- | --- | --- | --- | --- | --- |
| P-1 | 首版全部系统规格所需资料条目清单：覆盖矩阵第 1–7 项与第 9 项标准难度 AI；其余系统如无可用资料，须在规格中明确写「无可用资料，属于原创设计」并附 KMR 对照 | 覆盖矩阵第 1–7、9 项 | 未开始 | 不再只做第 1–4 项 | [覆盖矩阵](../reference/kam-remake/coverage.md) |
| P-2 | 四份首版开发设计注记（并入系统规格，不另建文件）：模拟 tick/命令/事件与确定性（含 hand 阵营模型与作弊开关语义）、道路/入口与货物预留（含库存扣减/在途/预留不变量）、施工/生产任务状态机（含建筑工任务与预留接口）、存档结构与数据 ID 规则 | 对应系统规格 | 未开始 | 写入规格，不修改 Accepted ADR | [simulation-core](../design/systems/simulation-core.md)、[roads-logistics](../design/systems/roads-logistics.md)、[construction](../design/systems/construction.md)、[content-registry](../design/systems/content-registry.md) |
| P-3 | 13 份系统规格（状态按逐节标注；状态清扫：Accepted ADR 条款只进 §3.1、§3.2 只放未确认提案、全局 Q 编号只在 [开放问题](open-questions.md) 定义与改状态） | 对应 S1–S6、P 与官方修改器 | 进行中 | 骨架已建，内容待查证 | [系统规格目录](README.md) |
| P-4 | M1 最小数值表与职业/兵种数据（标来源与验证状态；含采集链、金币链与兵源转化数值） | S3、S5、S6 | 未开始 | 含伐木/采石/农田/矿藏采集与金币来源 | [economy-production](../design/systems/economy-production.md)、[population-food](../design/systems/population-food.md)、[military-combat](../design/systems/military-combat.md) |
| P-5 | 首版内容规格：1 张对战地图 + 标准难度 AI、1 个任务、教学（含学堂招募） | P 层 | 未开始 | 含采集、金币与兵源转化 | [versus-mode](../design/systems/versus-mode.md)、[mission-mode](../design/systems/mission-mode.md) |
| P-6 | 美术资产分族逐件清单与必经工序确认（含占位与 `assets.json` 状态映射） | 美术分族 | 进行中 | 清单骨架已建，逐件待定 | [assets-inventory](assets-inventory.md)、[art-pipeline](art-pipeline.md) |

## 4. 退出标准核对

> 验收口径（按审查意见 R-01）：`pnpm run check:repo` 只校验状态行、二级标题、占位符正则与本地链接存在性，不校验语义；本节以人工评审清单与退出对照表为准，每项由维护者记录评审人、日期、验收对象与结果。

- [x] D-01 ~ D-05 已全部由维护者拍板并回写（2026-12-28）：ADR-0004 接受（含可作弊）、ADR-0005 接受、原版搬用、道路 4 向阶梯式、草案数值确认、官方修改器页面。
- [ ] ADR-0004/0005 的实现细节（序列化格式、哈希算法、迁移清单、可作弊记录规则）写入系统规格设计注记或新 ADR 提案（不修改 Accepted ADR 正文），并完成人工评审记录；Q-17a 关闭。
- [ ] P-1 ~ P-6 完成；每条规则有状态、依据与验收方式；未验证数值不写成平衡结论；按 §3.1 完成原版合法核验或逐项采用降级结论并标注。
- [ ] 原版未查证规则标「未知」，第三方原文仅留在被 gitignore 的本地缓存；原版一手/实机记录使用 `ORIG-*` 编号与 `docs/reference/original/` 目录。
- [ ] 覆盖矩阵目标路径与真实文件一致；13 份系统规格 §3.2 无「已确认」条目、全局 Q 编号无跨文件冲突；Q-16 已闭环。
- [ ] 首版内容规格（含采集链、金币来源、兵源转化、迷雾首版取舍、名称与商标初步检索）已由维护者确认并回写。
- [ ] 人工退出对照表完成（评审人、日期、验收对象与结果）；`pnpm check` 全绿（仅证明格式、链接与门禁，不替代语义评审）；如 M0-05 文档一致性脚本落地则通过。
- [ ] 核对完成后，在 [README](README.md) 将策划阶段标为 `已落地` 并启动 [02-first-release](02-first-release.md) 的 M1（B1）；B0 已在策划阶段落地并持续维护。

## 5. 下一步动作

1. 合法实机对照或一手资料核验，修正 [游戏概念](../GAME_CONCEPT.md) 中的待验证假设，并按 §2.1 原版搬用原则锁定数值或采用 §3.1 降级结论。
2. 按 M0-02 细化 ADR-0004/0005 的实现细节并写入系统规格（不修改 Accepted ADR 正文），关闭 Q-17a 与 Q-19。
3. 按 P-1 建立首批资料条目（含第 1–7、9 项），逐步填充 13 份系统规格并完成状态清扫。
4. 按 M0-03 锁定首版内容、经济链（采集/金币/兵源）、初始键位与美术范围，并完成名称与商标初步检索。

## 相关文档

- [ROADMAP](../ROADMAP.md) · [设计文档索引](../design/README.md) · [首版里程碑方案](02-first-release.md) · [开放问题清单](open-questions.md)
- [计划审查意见（2026-12-28）](review-2026-12-28.md)
