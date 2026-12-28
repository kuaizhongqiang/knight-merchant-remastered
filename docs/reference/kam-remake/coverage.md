# KaM Remake 系统覆盖矩阵

> 状态：框架 v0.1 · 2026-12-27
> 用途：把“要整理的原版资料”拆成系统，逐项标明 KMR 来源入口、我们侧的目标文档与状态。状态只表示**资料整理**进度，不代表设计已确认。
> 来源快照见 [snapshot.md](snapshot.md)，资料入口详见 [source-map.md](source-map.md)。

## 1. 约定

- **目标文档**是计划路径（用反引号表示尚未创建），开始整理后创建并更新本表，不放入失效链接。
- **优先级**按我们 [路线图](../../ROADMAP.md) 的阶段需要：P0 = 策划阶段与首版开发底座/核心需要先弄清；P1 = 首版开发的玩法系统与两种模式；P2 = 后续开发或仅背景参考。
- **原版继承/KMR 改动/未知**：每个系统整理时都要逐条标注；没有证据写“未知”，不得把 KMR 实现当 1998 原版。
- **完成定义**（单系统）：有资料条目（结论编号 + 来源锚点 + 可信度）→ 差异与缺口 → 对设计的候选影响；并回写对应设计文档的对照表。
- **索引对齐**：本表的“我们侧目标文档”与 [系统规格模板](../../design/_template-system-spec.md) 的路径约定一致（`docs/design/systems/<slug>.md`，小写英文 kebab-case）；交互与操作没有独立系统规格，指向 `docs/UX_CONTROLS.md`。已创建的目标文档使用相对链接；尚未创建的后续文档（第 11–13 项）用反引号表示。资料条目创建或复核完成后更新对应行的状态，并同步 [设计文档索引](../../design/README.md)；系统规格的状态按 [设计文档体系](../../design/00-document-system.md) 单独标注，不因资料整理完成而自动变为“已确认”。

## 2. 系统清单

| 序号 | 系统 | 要回答的问题 | KMR 来源入口（Wiki / Docs / src） | 我们侧目标文档（计划） | 优先级 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 经济与生产链 | 建筑与货物清单、建造成本、库存上限、配方、周期、产出、岗位与食物消耗、生产链依赖 | Wiki: Glossary、House-unlocking-order；docs: getting-started；src: `res/KM_ResWares.pas`、`res/KM_ResHouses.pas`、`houses/`、`hands/KM_HandStats.pas`、`common/KM_Defaults.pas` | [economy-production.md](../../design/systems/economy-production.md) | P0 | 未开始 |
| 2 | 建造与解锁 | 建筑占地、入口与道路、材料送达、施工进度、修复/拆除、建筑解锁依赖 | Wiki: House-unlocking-order；src: `houses/KM_Houses.pas`、`hands/KM_HandConstructions.pas`、`hands/KM_HandLocks.pas`、`units/actions`、`units/tasks` | [construction.md](../../design/systems/construction.md) | P0 | 未开始 |
| 3 | 道路与物流 | 道路铺设与连通、搬运工、货物预留/分配、运输规则与优先级、仓库与建筑库存、施工材料运送 | Wiki: Controls、Glossary；src: `hands/KM_HandLogistics.pas`、`hands/KM_WareDistribution.pas`、`pathfinding/KM_PathFindingRoad.pas`、`houses/KM_HouseStore.pas`、`forms/KM_FormLogistics.pas`（物流面板，据文件名）、`gui/pages_game`（游戏内页面） | [roads-logistics.md](../../design/systems/roads-logistics.md) | P0 | 未开始 |
| 4 | 人口、招募与食物 | 平民/工人/士兵来源、学堂招募流程与价格、队列、饱食、饿死、食堂/旅店、军队送粮、食物约束人口 | Wiki: Controls（学堂队列操作）、AI；src: `houses/KM_HouseSchool.pas`、`houses/KM_HouseInn.pas`、`units/`、`units/actions`、`units/tasks`、`game/KM_Game.pas`；线索：`Utils/Testing_GameTests/KM_Test_Recruit_*`、`KM_Test_Hungarian_*` | [population-food.md](../../design/systems/population-food.md) | P0 | 未开始 |
| 5 | 单位与移动 | 单位类型、移动速度、步行与道路关系、寻路、避让/换位、工作与搬运动作、状态机 | src: `units/`、`units/actions`、`units/tasks`、`pathfinding/`、`terrain/KM_TerrainWalkConnect.pas`；线索：`Utils/Testing_GameTests/KM_Test_Walk_*`、`KM_Test_Hungarian_*` | [units-movement.md](../../design/systems/units-movement.md) | P0/P1 | 未开始 |
| 6 | 军事与战斗 | 兵种、装备与训练、编组、阵型、士气、攻击/防御结算、投射物、剿灭/风暴攻击与战损 | Wiki: AI、Controls（战术与编组键位）；src: `units/KM_UnitWarrior.pas`、`units/KM_UnitGroup.pas`、`units/actions`、`KM_Projectiles.pas`、`navmesh/KM_NavMeshArmy*`；线索：`Utils/Testing_GameTests/KM_Test_Fight95`、`KM_Test_Melee*` | [military-combat.md](../../design/systems/military-combat.md) | P1 | 未开始 |
| 7 | 地图与地形 | 地图尺寸、tile 网格、地形类型与通行、矿藏与资源点、树木/石头、可建造判定、地图对象、镜头 | src: `terrain/`、`mission/KM_MapTypes.pas`、`mission/KM_MapInfo.pas`、`res/KM_ResTileset.pas`、`res/KM_ResMapElements.pas`、`game/KM_FogOfWar.pas` | [map-terrain.md](../../design/systems/map-terrain.md) | P1 | 未开始 |
| 8 | 任务与脚本 | 静态 `.dat` 命令（Original/Remake）、动态 PascalScript 的事件/状态/动作/工具、任务目标与胜负、战役数据与变体 | Wiki: Mission-Editing、MissionDescription、MissionScriptsStatic、MissionScriptsDynamic、Events/Actions/States/Utils/Types/Console/Tutorial/Advanced/Hints/Lookup Tables、Global Campaign Data、Dynamic Mapping Tutorial；docs: Dynamic Mapping Tutorial；src: `mission/`、`scripting/` | [mission-mode.md](../../design/systems/mission-mode.md) | P1 | 未开始 |
| 9 | AI | 经济/建军/建造/防御/进攻的目标与参数、攻击触发与编组选择、新 AI 的分层、难度与配置 | Wiki: AI；src: `ai/`、`ai/newAI/`；docs: MissionScriptsStatic 中的 AI 命令（Original/Remake 分列） | [ai-standard.md](../../design/systems/ai-standard.md) | P1（首版标准难度 AI）；多难度 AI 属后续开发 P2 | 未开始 |
| 10 | 界面与操作 | 快捷键、选择、生产批次、镜头缩放、速度档、暂停、小地图、告警/消息、物流面板 | Wiki: Controls、TextColor、Glossary；src: `gui/`、`forms/`、`controls/`、`minimap/`、`settings/KM_KeysSettings.pas` | [UX_CONTROLS.md](../../UX_CONTROLS.md)（交互基线，非系统规格） | P1 | 未开始 |
| 11 | 存档、回放与多人（对照） | 存档内容与时机、回放/同步、不同步原因分析方法、联机房间模型 | Wiki: Analyzing-desynchronizations-between-players、Setup-dedicated-server-instructions-(on-Unix)；src: `game/KM_GameSavePoints.pas`、`res/KM_Saves.pas`、`net/`；docs: technical.md（专用服务器） | `docs/design/systems/save-replay.md`（仅对照） | P2（v1 不做联机） | 未开始 |
| 12 | 模组、图形与内容管线 | 图形替换流程、地图/战役制作、脚本插件、翻译与文本、资源导出工具 | Wiki: Modding-graphics、Campaigns、Dynamic Mapping Tutorial；docs: Modding graphics/Readme.txt、ScriptingPlugins、Dynamic Mapping Tutorial；src: `res/KM_ResExporter.pas`、`res/KM_Saves.pas`、`maped/`；Utils/ 工具 | `docs/design/systems/modding-pipeline.md` | P2 | 未开始 |
| 13 | 技术架构与方法（仅经验参考） | 确定性边界、同步/回放、性能与内存、寻路/导航网格、UI 控件、日志与调试 | Wiki: ProjectCompilation、Analyzing-desynchronizations-between-players；src 布局；`.ai/rules/`；根目录 Changelog / Todo | 记录到 `docs/design/systems/tech-lessons.md`（若需要） | P2 | 未开始 |

## 3. 第一批建议（首版所需：覆盖矩阵第 1–10 项；第 11–13 项仅 P2 对照）

1. **经济与生产链**：先取建筑/货物清单、成本、库存上限与配方（`src/res` + `src/houses` + `src/common/KM_Defaults.pas`），为首版开发 S3 的“原木→木板、小麦→面粉→面包”与采集/金币链提供对照。
2. **道路与物流**：`hands/KM_HandLogistics.pas`、`KM_WareDistribution.pas` 与 `pathfinding/KM_PathFindingRoad.pas`，重点弄清搬运工分配、货物预留与道路效率；与我们的“每格 1 单位、4 向道路、道路狭窄降效”草案逐项对照。
3. **建造与解锁**：建筑占地/入口/道路连通、材料运送与施工、解锁链；注意 Wiki 的解锁顺序为 KMR 改动。
4. **人口、招募与食物**：招募流程、队列、饱食时长、饿死、食堂/旅店与军队口粮；与 [游戏规则草案](../../design/01-game-design.md) 中的草案数字对照，差异必须标注。
5. **单位与移动、军事与战斗、地图与地形、任务与脚本、标准难度 AI、界面与操作**：按本表第 5–10 项整理资料条目（第 8 项任务与脚本、第 10 项界面与操作不得跳过；有资料则逐条留锚点，无可用资料时在对应规格写明「无可用资料，属于原创设计」并附 KMR 对照，见 [策划阶段清单](../../plan/01-planning-phase.md) P-1）。

## 4. 相关文档

- [资料库索引](../README.md) · [KaM Remake 项目总览](README.md) · [来源地图](source-map.md) · [快照与复核](snapshot.md)
- [设计文档索引](../../design/README.md) · [设计文档体系](../../design/00-document-system.md) · [游戏规则草案](../../design/01-game-design.md)
- [游戏概念](../../GAME_CONCEPT.md) · [路线图](../../ROADMAP.md)
