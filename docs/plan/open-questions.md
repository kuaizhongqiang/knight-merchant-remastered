# 未知、待验证与待拍板清单

> 状态：实时跟踪 · 版本：v0.4 · 更新：2026-12-28
> 关联：Issue `#19`、Issue `#22` · 权威依据：[路线图](../ROADMAP.md)、[设计文档体系](../design/00-document-system.md)、[资料库快照与复核](../reference/kam-remake/snapshot.md)
> 规则：每项写明类型、依据、阻塞与验证方式；解决后勾销并记录结论与日期，不把猜测写成事实。
> 状态口径（2026-12-28 按审查意见 R-18）：本文件使用「已解决 / 未知 / 待验证 / 待定 / 已降级」专用状态集，不套用看板四态。

## 1. 待拍板决策（维护者）

| 编号 | 问题 | 阻塞 | 记录入口 | 状态 |
| --- | --- | --- | --- | --- |
| Q-01 | [ADR-0004](../adr/0004-simulation-and-save.md) 整体是否接受；序列化格式、哈希算法、命令日志。维护者已增补并确认第 13 条「可作弊」：非法命令若可作弊则放过执行 | B1 实现细节（序列化/哈希/迁移与可作弊细则） | ADR、[simulation-core](../design/systems/simulation-core.md)、[cheat-console](../design/systems/cheat-console.md) | 已解决（2026-12-28 接受全部提案内容；实现细节在 M0-02 写入规格或新 ADR 提案） |
| Q-02 | [ADR-0005](../adr/0005-content-namespace.md) 是否接受；合法字符集、`base:` 迁移 | B2 内容注册表与 ID | ADR、[content-registry](../design/systems/content-registry.md) | 已解决（2026-12-28 接受；细则在 M0-02 定稿） |
| Q-03 | 玩法规则与数值照搬原作还是修改 | S1–S6 数值口径 | [游戏规则草案](../design/01-game-design.md) §1、[素材政策](../ASSET_POLICY.md) §6、[策划阶段清单](01-planning-phase.md) §2.1 | 已解决（2026-12-28：首版开发采用原版搬用；须合法核验、不复制专有数据文件；适用范围与优先级见 §2.1） |
| Q-04 | 道路连接方向 | S1 道路系统 | [roads-logistics](../design/systems/roads-logistics.md) | 已解决（2026-12-28：仅横竖 4 向，斜向以阶梯式实现；属偏离原版的特批规则） |
| Q-05 | 招募（学堂、1 金币/人、队列 5）、饱食（20 分钟上限与低于 1/3 去食堂、归零死亡）、进食地点（平民食堂、军队送粮）、搬运（每次 1 件、仓库 500）、拥堵（每格 1 单位、迎面多花 10 tick、可改道） | S3–S5 实现与数值表 | [游戏规则草案](../design/01-game-design.md) §3 | 已解决（2026-12-28 维护者确认；数值待原型与试玩验证） |
| Q-18 | 原版核验执行规则、`ORIG-*` 来源编号与查不到时的降级矩阵 | M0-01 原版核验 | [策划阶段清单](01-planning-phase.md) §3.1、[资料库索引](../reference/README.md) §4 | 已解决（2026-12-28 按审查意见 R-03 采用：执行与证据形式、独立 `ORIG-*` 编号与 `docs/reference/original/` 目录、Q-06~Q-10 降级矩阵见 §2） |
| Q-19 | ADR-0005 命名空间字符集冲突：第 2 条已接受正则 `[a-z][a-z0-9_]*` 与第 3 条「反向域名」建议（含点号）矛盾 | B2 工具链与命名空间细则 | [ADR-0005](../adr/0005-content-namespace.md)、[content-registry](../design/systems/content-registry.md) | 已解决（2026-12-28 按审查意见 R-09 默认：以已接受正则为准，反向域名/作者前缀改写为合法 snake_case；如需点号或连字符须新 ADR 提案，不修改 Accepted ADR） |
| Q-20 | 金币模型与来源：金币是独立货币还是占仓库容量的货物；首版金币来源 | M4-01/M4-06/M5-01/M7-02 | [economy-production](../design/systems/economy-production.md)、[population-food](../design/systems/population-food.md) | 已解决（2026-12-28 按审查意见 R-06：金币为独立货币数值，不占仓库容量；首版来源为「金矿资源点→金矿/铸币建筑→金币」链，需补登记建筑/配方/图标与工作包） |
| Q-21 | 兵源转化与训练建筑：兵营是否进首版、兵源从哪来、装备如何绑定单位 | M5-01/M5-03 | [military-combat](../design/systems/military-combat.md)、[population-food](../design/systems/population-food.md) | 已解决（2026-12-28 按审查意见 R-06：学堂招募产出平民；兵营消耗平民与装备训练为士兵；装备绑定具体单位；兵营登记进 `buildings.ts`） |
| Q-22 | `tools/` 基准脚本依赖边界：架构白名单只允许 `contracts`/`content`，但 `bench-tick.mjs`/`bench-sim.mjs` 需驱动 `core` | M1-06、M4-05 | [架构](../ARCHITECTURE.md)、[策划阶段清单](01-planning-phase.md) M0-02、[首版里程碑方案](02-first-release.md) M1-06 | 待拍板（M0-02 提交新 ADR 提案：修订 `tools/` 允许依赖为 `contracts`/`content`/`core` 公开入口，或由 `core` 导出基准入口；不修改架构表前不越界） |

## 2. 原版查证缺口（未知，不得推定）

| 编号 | 缺口 | 当前证据 | 验证方式 | 事实状态 | 首版决策与降级（2026-12-28，见 [策划阶段清单](01-planning-phase.md) §3.1） |
| --- | --- | --- | --- | --- | --- |
| Q-06 | 1998 原版迷雾规则 | [03-original-reference](../design/03-original-reference.md) 记为未查到 | 合法实机对照或一手资料 | 未知 | 首版不做战争迷雾（原创范围决定）；原版规则保持未知，不阻塞首版 |
| Q-07 | 1998 原版精确生产周期与建筑/兵种数值 | 同上；本地快照只覆盖 KMR 事实 | 合法实机对照、资料条目逐系统查证 | 未知 | 保留已确认草案值并标「修改：原创近似（待核验）」；其余未确认数值由 P-4 以原创设计补齐并标来源 |
| Q-08 | 1998 原版房屋解锁顺序 | `KMR-WIKI:House-unlocking-order@b6302ab` 明示 KMR 有改动，未给原版顺序 | 一手资料核验 | 未知 | 按最小建筑集原创定义解锁链，不照搬 KMR 顺序（标「修改：原创近似」） |
| Q-09 | 1998 原版操作键位与术语 | 本地仅确认 KMR 操作与术语（`KMR-WIKI:Controls/Glossary@b6302ab`） | 合法实机对照 | 未知 | 采用 [UX_CONTROLS](../UX_CONTROLS.md) 原创默认键位初值与 [命名基线](../design/04-naming-i18n.md) 术语表（标「原创设计」） |
| Q-10 | 1998 原版军事细则与 AI 参数 | 本地仅 KMR 资料（`KMR-WIKI:AI@b6302ab`），含社区改动 | 资料条目逐系统查证并标“原版继承/KMR 改动/未知” | 未知 | 战斗公式与标准难度 AI 参数原创并验证，不照搬 KMR 数值（标「原创设计」） |

## 3. 草案与工程待验证项

| 编号 | 问题 | 验证方式 | 状态 |
| --- | --- | --- | --- |
| Q-11 | 逐个搬运工模拟在目标规模下是否可扩展 | B3/S4 基准、分配采样与长稳测试 | 待验证 |
| Q-12 | 默认运输规则是否足够聪明、告警是否看得懂 | 原型 + 试玩与可用性检查 | 待验证 |
| Q-13 | 战斗粒度（小队/阵型/士气/地形）是否有足够战术决策量 | 原型战斗回放与试玩 | 待验证 |
| Q-14 | 数值节奏是否让瓶颈可观察、单局不因等待失趣 | 黄金场景 + 试玩 | 待验证 |
| Q-15a | 本地化文案表格式、加载方式与键命名（目录 `src/content/i18n/zh-CN.ts`） | M1 末至 M2-05 前由 Issue 定稿；阻塞 M2-05 | 待定 |
| Q-15b | 音频格式/响度、图集尺寸、视觉回归阈值与基线管理方式 | 音频/图集随首个资产落地；视觉回归阈值在 M8-02 正式样张评审通过时确定并关闭 | 待定 |
| Q-16 | 教学步骤补入学堂招募 | 招募机制已于 2026-12-28 在 Q-05 确认；已同步 [01-game-design](../design/01-game-design.md) 与 [mission-mode](../design/systems/mission-mode.md) | 已解决（2026-12-28） |
| Q-17a | 可作弊 B1 前置项：可作弊命令标记方式、总开关语义（仅可作弊命令在开关开启时放行，普通非法命令始终拒绝）、总开关归属 `core` 权威状态并纳入存档/状态哈希/回放、默认关闭与审计策略 | M0-02 定稿并写入 [simulation-core](../design/systems/simulation-core.md) 与 [cheat-console](../design/systems/cheat-console.md)；阻塞 M1-02/M1-03/M1-05 | 待定 |
| Q-17b | 官方修改器页面 M6 前项：呼出键位、面板布局、锁定语义、1 tick 完成生产/建造是否消耗材料、是否仅限单人 | 见 [cheat-console](../design/systems/cheat-console.md)；M6 开始前由维护者确认；阻塞 M6 | 待定 |

## 4. 处理流程

1. 待拍板项由维护者通过 Issue/ADR 决策后，回写本表状态为 `已解决` 并附结论、日期与链接。
2. 查证缺口按 [设计文档体系](../design/00-document-system.md) 先写资料条目（`KMR-<领域>-<序号>` 或 `ORIG-<领域>-<序号>` + 来源锚点 + 可信度），再进入系统规格对照表；无法核验时采用 [策划阶段清单](01-planning-phase.md) §3.1 降级结论。
3. 草案与工程待验证项通过原型、黄金场景或试玩验证后，标注证据并更新对应系统规格状态。
4. 全局 Q 编号只在本文件定义与改状态；各系统规格 §12 引用全局编号并只写对本系统的局部影响/局部子问题，局部问题编号带系统前缀（如 `CON-Q1`），不得重定义全局状态。

## 相关文档

- [设计文档索引](../design/README.md) · [设计文档体系](../design/00-document-system.md) · [资料库快照与复核](../reference/kam-remake/snapshot.md)
- [策划阶段清单](01-planning-phase.md) · [计划总览](README.md) · [路线图](../ROADMAP.md)
- [计划审查意见（2026-12-28）](review-2026-12-28.md)
