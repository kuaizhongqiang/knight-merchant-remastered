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
| D-01 | [ADR-0004](../adr/0004-simulation-and-save.md) 确定性与存档 | 待拍板 | B1 存档格式、黄金场景哈希算法 | 开放问题见 ADR §3，结论写 ADR 状态与本表 |
| D-02 | [ADR-0005](../adr/0005-content-namespace.md) 内容命名空间 | 待拍板 | B2 命名空间 ID 与旧 `snake_case` 迁移 | 开放问题见 ADR §3 |
| D-03 | 照搬原作还是修改玩法规则与数值 | 待拍板 | S1–S6 数值口径；涉及 [素材政策](../ASSET_POLICY.md) 第 6 节红线 | 结论须维护者书面确认并修订政策（若照搬数值） |
| D-04 | 核心草案数值（招募、饱食、道路效率、仓库/库存上限） | 待拍板 | [economy-production](../design/systems/economy-production.md)、[population-food](../design/systems/population-food.md)、[roads-logistics](../design/systems/roads-logistics.md) | [游戏规则草案](../design/01-game-design.md) §3；详见 [open-questions](open-questions.md) |

## 3. 资料查证与规格产出

按 [设计文档体系](../design/00-document-system.md) 六步流程推进：资料条目（带 `KMR-*` 编号与来源锚点）→ 对照表 → 维护者拍板 → 系统规格 → 同步索引与覆盖矩阵。

| 序号 | 产出 | 对应覆盖矩阵 | 状态 | 入口 |
| --- | --- | --- | --- | --- |
| P-1 | P0 资料条目：经济与生产链、建造与解锁、道路与物流、人口/招募/食物 | 第 1–4 项（P0） | 未开始 | [覆盖矩阵](../reference/kam-remake/coverage.md) |
| P-2 | 四份首版开发设计注记（并入系统规格，不另建文件） | 对应系统规格 | 未开始 | [simulation-core](../design/systems/simulation-core.md)、[roads-logistics](../design/systems/roads-logistics.md)、[construction](../design/systems/construction.md)、[content-registry](../design/systems/content-registry.md) |
| P-3 | 12 份系统规格（状态按逐节标注） | 对应 S1–S6 与 P | 骨架已建，内容待查证 | [系统规格目录](README.md) |
| P-4 | M1 最小数值表与职业/兵种数据（标来源与验证状态） | S3、S6 | 未开始 | [economy-production](../design/systems/economy-production.md)、[military-combat](../design/systems/military-combat.md) |
| P-5 | 首版内容规格：1 张对战地图 + 标准难度 AI、1 个任务、教学（补入学堂招募） | P 层 | 未开始 | [versus-mode](../design/systems/versus-mode.md)、[mission-mode](../design/systems/mission-mode.md) |
| P-6 | 美术资产分族逐件清单与必经工序确认 | 美术分族 | 清单骨架已建，逐件待定 | [assets-inventory](assets-inventory.md)、[art-pipeline](art-pipeline.md) |

## 4. 退出标准核对

- [ ] D-01 ~ D-04 已由维护者拍板，状态与依据回写 ADR、设计索引与 [open-questions](open-questions.md)。
- [ ] P-1 ~ P-6 完成，每条规则有状态、依据与验收方式；未验证数值不写成平衡结论。
- [ ] 原版未查证规则标“未知”，第三方原文仅留在被 gitignore 的本地缓存。
- [ ] `pnpm check` 全绿；资产与许可登记无缺口。
- [ ] 核对完成后，在 [README](README.md) 将策划阶段标为 `已落地` 并启动 [02-first-release](02-first-release.md) 的 B0/B1。

## 5. 下一步动作

1. 合法实机对照或一手资料核验，修正 [游戏概念](../GAME_CONCEPT.md) 中的待验证假设。
2. 评审 ADR-0004/0005 与 D-03/D-04，形成书面结论。
3. 按 P-1 建立首批 P0 资料条目，逐步填充 12 份系统规格。

## 相关文档

- [ROADMAP](../ROADMAP.md) · [设计文档索引](../design/README.md) · [首版工作包](02-first-release.md) · [开放问题清单](open-questions.md)
