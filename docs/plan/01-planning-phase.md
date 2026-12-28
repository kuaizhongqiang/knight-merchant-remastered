# 策划阶段任务清单与退出核对

> 状态：实时跟踪 · 版本：v0.1 · 更新：2026-12-28
> 关联：Issue `#19` · 阶段：策划阶段（当前） · 权威依据：[路线图](../ROADMAP.md)、[设计文档体系](../design/00-document-system.md)
> 退出口径：决策冻结 + 规格齐全，使首版开发 B0/B1 开工无阻塞。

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
| D-01 | [ADR-0004](../adr/0004-simulation-and-save.md) 确定性与存档 | 已解决（2026-12-28 接受全部提案内容，含第 13 条「可作弊」；实现细节在 B1 实现前细化） | 无决策阻塞；序列化/哈希/迁移与可作弊细则待实现前定稿 | ADR、[simulation-core](../design/systems/simulation-core.md)、[cheat-console](../design/systems/cheat-console.md) |
| D-02 | [ADR-0005](../adr/0005-content-namespace.md) 内容命名空间 | 已解决（2026-12-28 接受；细则待 B2 实现前细化） | 无（旧 `snake_case` 实现前统一补 `base:`） | ADR-0005、[content-registry](../design/systems/content-registry.md) |
| D-03 | 照搬原作还是修改玩法规则与数值 | 已解决（2026-12-28：首版开发采用原版搬用；合法核验、不复制专有数据文件） | S1–S6 数值按原版核验后填表 | [游戏规则草案](../design/01-game-design.md) §1、[素材政策](../ASSET_POLICY.md) §6 |
| D-04 | 核心草案数值（招募、饱食、进食地点、道路效率、仓库/库存上限、拥堵） | 已解决（2026-12-28 确认；道路仅横竖 4 向、斜向阶梯式；仍待原型与试玩验证） | [economy-production](../design/systems/economy-production.md)、[population-food](../design/systems/population-food.md)、[roads-logistics](../design/systems/roads-logistics.md) | [游戏规则草案](../design/01-game-design.md) §3 |
| D-05 | 官方修改器页面与可作弊命令（仓库增减/锁定、1 tick 完成生产与建造） | 已解决（2026-12-28 确认功能范围；界面与确定性细则待定） | B1/B3/S2/S3 的实现与验收 | [cheat-console](../design/systems/cheat-console.md)、[UX_CONTROLS](../UX_CONTROLS.md) |

## 3. 资料查证与规格产出

按 [设计文档体系](../design/00-document-system.md) 六步流程推进：资料条目（带 `KMR-*` 编号与来源锚点）→ 对照表 → 维护者拍板 → 系统规格 → 同步索引与覆盖矩阵。

| 序号 | 产出 | 对应覆盖矩阵 | 状态 | 入口 |
| --- | --- | --- | --- | --- |
| P-1 | P0 资料条目：经济与生产链、建造与解锁、道路与物流、人口/招募/食物 | 第 1–4 项（P0） | 未开始 | [覆盖矩阵](../reference/kam-remake/coverage.md) |
| P-2 | 四份首版开发设计注记（并入系统规格，不另建文件） | 对应系统规格 | 未开始 | [simulation-core](../design/systems/simulation-core.md)、[roads-logistics](../design/systems/roads-logistics.md)、[construction](../design/systems/construction.md)、[content-registry](../design/systems/content-registry.md) |
| P-3 | 13 份系统规格（状态按逐节标注） | 对应 S1–S6、P 与官方修改器 | 骨架已建，内容待查证 | [系统规格目录](README.md) |
| P-4 | M1 最小数值表与职业/兵种数据（标来源与验证状态） | S3、S6 | 未开始 | [economy-production](../design/systems/economy-production.md)、[military-combat](../design/systems/military-combat.md) |
| P-5 | 首版内容规格：1 张对战地图 + 标准难度 AI、1 个任务、教学（补入学堂招募） | P 层 | 未开始 | [versus-mode](../design/systems/versus-mode.md)、[mission-mode](../design/systems/mission-mode.md) |
| P-6 | 美术资产分族逐件清单与必经工序确认 | 美术分族 | 清单骨架已建，逐件待定 | [assets-inventory](assets-inventory.md)、[art-pipeline](art-pipeline.md) |

## 4. 退出标准核对

- [x] D-01 ~ D-05 已全部由维护者拍板并回写（2026-12-28）：ADR-0004 接受（含可作弊）、ADR-0005 接受、原版搬用、道路 4 向阶梯式、草案数值确认、官方修改器页面。
- [ ] ADR-0004/0005 的实现细节（序列化格式、哈希算法、迁移清单、可作弊存档/哈希记录）在 B1/B2 实现前细化并记录。
- [ ] P-1 ~ P-6 完成，每条规则有状态、依据与验收方式；未验证数值不写成平衡结论；按原版搬用原则完成合法实机/一手资料核验。
- [ ] 原版未查证规则标“未知”，第三方原文仅留在被 gitignore 的本地缓存。
- [ ] `pnpm check` 全绿；资产与许可登记无缺口。
- [ ] 核对完成后，在 [README](README.md) 将策划阶段标为 `已落地` 并启动 [02-first-release](02-first-release.md) 的 M1/M2。

## 5. 下一步动作

1. 合法实机对照或一手资料核验，修正 [游戏概念](../GAME_CONCEPT.md) 中的待验证假设，并按原版搬用原则锁定数值。
2. 细化 ADR-0004/0005 的实现细节（序列化格式、哈希算法、迁移清单、可作弊细则），回写系统规格。
3. 按 P-1 建立首批 P0 资料条目，逐步填充 13 份系统规格。

## 相关文档

- [ROADMAP](../ROADMAP.md) · [设计文档索引](../design/README.md) · [首版里程碑方案](02-first-release.md) · [开放问题清单](open-questions.md)
