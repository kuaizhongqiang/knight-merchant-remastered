# KaM Remake 资料来源地图

> 状态：框架 v0.1 · 2026-12-27 · 快照见 [snapshot.md](snapshot.md)。
> 用途：为每个待整理主题给出明确的来源入口；不代表这些内容已经全部整理或逐条核验。

## 1. 仓库文档（`KMR-DOC`，master@5a192b5）

| 路径 | 内容 | 整理价值 | 状态 |
| --- | --- | --- | --- |
| [README.md](https://github.com/reyandme/kam_remake/blob/5a192b5209f3181124339f1975215dc79fb28948/README.md) | 项目介绍、功能自述、下载与社区入口 | 项目总览 | 已浏览 |
| [Docs/Readme/getting-started_eng.md](https://github.com/reyandme/kam_remake/blob/5a192b5209f3181124339f1975215dc79fb28948/Docs/Readme/getting-started_eng.md)（及 ger / pol / rus） | 玩家入门、安装、功能说明 | 玩家侧功能与操作认知 | 仅登记，待读 |
| [Docs/Readme/technical.md](https://github.com/reyandme/kam_remake/blob/5a192b5209f3181124339f1975215dc79fb28948/Docs/Readme/technical.md) | 技术栈、对原版资源的依赖、贡献入口、专用服务器说明 | 项目技术概览与合规提醒 | 已浏览 |
| Docs/Readme/how-to-generate-readme-as-HTML.md、Readme_{eng,ger,pol,rus}.html、readme.css、Readme/Readme/metadata_*.yml | README 的 HTML 生成说明与产物 | 文档流水线 | 低价值（仅登记） |
| [Docs/Dynamic Mapping Tutorial/](https://github.com/reyandme/kam_remake/tree/5a192b5209f3181124339f1975215dc79fb28948/Docs/Dynamic%20Mapping%20Tutorial) | instruction.pdf（3 页）/ instruction.docx、mapper.script、maputils.script、样例地图与脚本 | KMR 动态地图/变体任务的脚本用法 | instruction.pdf 文本已浏览（3 页）并纳入本地缓存；样例地图/脚本只作抽象理解 |
| [Docs/ScriptingPlugins/](https://github.com/reyandme/kam_remake/tree/5a192b5209f3181124339f1975215dc79fb28948/Docs/ScriptingPlugins) | Notepad++ 语法定义、VS Code 片段、ScriptsLib/consts.script | 脚本编辑辅助与常量 | 仅登记，待读 |
| [Docs/Misc/](https://github.com/reyandme/kam_remake/tree/5a192b5209f3181124339f1975215dc79fb28948/Docs/Misc) | Interpolater 图形制作流程说明、构建流程图（graphml + png） | 资产与构建背景 | 仅登记 |
| 根目录 `Changelog.txt`、`Changelog (r6720-r8999, needs pruning).txt` | 版本变更记录 | 判断“KMR 改动 / 原版继承”的一手线索 | 仅登记，待查 |
| `Modding graphics/Readme.txt` | 图形模组目录说明 | 图形管线参考 | 仅登记，待读 |
| `Todo/Trash/*`（含 Balance Issues、AI issues、Dynamic Scripting、Features、Proposals 等） | 归档的待办与讨论草稿 | 历史线索，**不是权威规则** | 仅登记，慎用 |
| `.ai/rules/*.md`（如 project-layout.md） | 仓库布局、编码/项目规则说明 | 快速理解源码结构 | project-layout 已浏览 |

## 2. Wiki 页面（`KMR-WIKI`，快照 b6302ab；38 页）

### 2.1 导航与项目元信息（7 页）

| 页面 | 主题 | 归入主题 | 状态 |
| --- | --- | --- | --- |
| [Home](https://github.com/reyandme/kam_remake/wiki/Home) | Wiki 首页与导航；说明为 Kromster80 原 Wiki 的副本 | 导航 | 已浏览 |
| `_Sidebar.md` | 侧栏导航（非 GitHub 页面） | 导航 | 已浏览 |
| [Glossary](https://github.com/reyandme/kam_remake/wiki/Glossary) | 实体、术语与缩写（Hand、Ware、Unit、Terrain、Peacetime 等） | 术语表 | 已浏览 |
| [Contributions](https://github.com/reyandme/kam_remake/wiki/Contributions) | 贡献方式 | 开发流程 | 仅登记 |
| [Changelog](https://github.com/reyandme/kam_remake/wiki/Changelog) | 变更日志（Wiki 版） | 变更历史 | 仅登记 |
| [New-release-tasks-checklist](https://github.com/reyandme/kam_remake/wiki/New-release-tasks-checklist) | 发布检查清单 | 发布流程 | 仅登记 |
| [TextColor](https://github.com/reyandme/kam_remake/wiki/TextColor) | 文本颜色标记 | UI/文本 | 仅登记 |

### 2.2 通用游戏知识（7 页）

| 页面 | 主题 | 归入主题 | 状态 |
| --- | --- | --- | --- |
| [AI](https://github.com/reyandme/kam_remake/wiki/AI) | AI 攻击参数与触发条件、可用编组选择、军队装备类型（铁/皮/混合）与装备速率 | 军事、AI | 已浏览 |
| [Campaigns](https://github.com/reyandme/kam_remake/wiki/Campaigns) | 战役制作基础步骤、文本、音频与目录结构 | 战役/内容 | 已浏览 |
| [Campaigns (rus)](https://github.com/reyandme/kam_remake/wiki/Campaigns-(rus)) | 战役制作俄语版 | 战役/内容 | 俄语副本 |
| [Controls](https://github.com/reyandme/kam_remake/wiki/Controls) | 默认键鼠操作、镜头缩放、速度档、编组/阵型/学堂队列操作、地图编辑器快捷键 | 操作与界面 | 已浏览 |
| [House-unlocking-order](https://github.com/reyandme/kam_remake/wiki/House-unlocking-order) | 建筑解锁顺序图，并注明 KMR 有改动 | 建造依赖 | 已浏览（图片） |
| [Modding-graphics](https://github.com/reyandme/kam_remake/wiki/Modding-graphics) | 图形模组替换流程与文件命名；HD 动画无公开文档 | 模组/资产 | 已浏览 |
| [Setup-dedicated-server-instructions-(on-Unix)](https://github.com/reyandme/kam_remake/wiki/Setup-dedicated-server-instructions-(on-Unix)) | Unix 专用服务器搭建 | 联机（非我们 v1 范围） | 仅登记 |

### 2.3 安装、构建与开发（6 页）

| 页面 | 主题 | 归入主题 | 状态 |
| --- | --- | --- | --- |
| [Game-installation](https://github.com/reyandme/kam_remake/wiki/Game-installation)、[Game-installation-on-Linux](https://github.com/reyandme/kam_remake/wiki/Game-installation-on-Linux)、[Game-installation-on-Mac](https://github.com/reyandme/kam_remake/wiki/Game-installation-on-Mac) | 各平台安装 | 发行/环境 | 仅登记 |
| [ProjectCompilation](https://github.com/reyandme/kam_remake/wiki/ProjectCompilation)、[Building-the-project](https://github.com/reyandme/kam_remake/wiki/Building-the-project) | 源码编译与构建 | 开发流程 | 仅登记 |
| [Analyzing-desynchronizations-between-players](https://github.com/reyandme/kam_remake/wiki/Analyzing-desynchronizations-between-players) | 多人不同步分析 | 确定性/联机 | 仅登记（与我们的确定性测试有方法参考价值） |

### 2.4 地图、战役与任务脚本（18 页）

| 页面 | 主题 | 归入主题 | 状态 |
| --- | --- | --- | --- |
| [Mission-Editing](https://github.com/reyandme/kam_remake/wiki/Mission-Editing) | 任务脚本入口索引 | 任务脚本 | 已浏览 |
| [MissionDescription](https://github.com/reyandme/kam_remake/wiki/MissionDescription) | 任务描述字段 | 任务脚本 | 仅登记 |
| [MissionScriptsDynamic](https://github.com/reyandme/kam_remake/wiki/MissionScriptsDynamic) | 动态任务脚本概览：PascalScript、Events/States/Actions/Utils、加载校验、tick 每秒 10 次 | 任务脚本 | 已浏览 |
| [MissionScriptsStatic](https://github.com/reyandme/kam_remake/wiki/MissionScriptsStatic) | 静态 `.dat` 任务脚本命令表，分 Original / Remake 列 | 任务脚本、原版/KMR 差异 | 已浏览 |
| [Dynamic-Mapping-Tutorial](https://github.com/reyandme/kam_remake/wiki/Dynamic-Mapping-Tutorial) | 动态地图/变体任务教程索引 | 任务脚本 | 已浏览（开头） |
| [Events (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/Events-(Mission-Script-Dynamic))、[Events rus](https://github.com/reyandme/kam_remake/wiki/Events-(Mission-Script-Dynamic)-%5Brus%5D) | 事件 API 参考与俄语版 | 任务脚本 | 仅登记 |
| [Actions (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/Actions-(Mission-Script-Dynamic)) | 动作 API 参考 | 任务脚本 | 仅登记 |
| [States (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/States-(Mission-Script-Dynamic)) | 状态查询 API 参考 | 任务脚本 | 仅登记 |
| [Utils (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/Utils-(Mission-Script-Dynamic))、[Types (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/Types-(Mission-Script-Dynamic)) | 工具函数与类型参考 | 任务脚本 | 仅登记 |
| [Custom-Console-Commands (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/Custom-Console-Commands-(Mission-Script-Dynamic)) | 自定义控制台命令 | 任务脚本/调试 | 仅登记 |
| [Tutorial (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/Tutorial-(Mission-Script-Dynamic))、[Advanced-Features (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/Advanced-Features-(Mission-Script-Dynamic))、[Hints (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/Hints-(Mission-Script-Dynamic)) | 教程、进阶特性与提示 | 任务脚本 | 仅登记 |
| [Lookup-Tables (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/Lookup-Tables-(Mission-Script-Dynamic))、[Lookup-Tables rus](https://github.com/reyandme/kam_remake/wiki/Lookup-Tables-(Mission-Script-Dynamic)-%5Brus%5D) | 查表参考资料（建筑/单位/货物等 ID 映射可能在此） | 任务脚本、数据 ID | 仅登记，**优先查看** |
| [Global-Campaign-Data-Script (Mission Script Dynamic)](https://github.com/reyandme/kam_remake/wiki/Global-Campaign-Data-Script-(Mission-Script-Dynamic)) | 跨任务战役数据脚本 | 战役/任务 | 仅登记 |

## 3. 源码目录地图（`KMR-SRC`，master@5a192b5）

根目录 `src/` 另有 `KM_GameApp.pas`（应用控制器）、`KM_Main.pas`（主循环/窗口）、`KM_Projectiles.pas`（投射物）、`KM_System.pas`、`KM_Console.pas`、`KM_Log.pas`、`KM_Crashreport.pas`、`KM_Exceptions.pas`。以下按目录列出已确认的文件名与初步用途（职责主要据文件名与 `.ai/rules/project-layout.md` 推断，具体语义待逐条核对源码）：

| 目录 | 已确认的代表文件（目录列表） | 可对照的设计主题 | 备注 |
| --- | --- | --- | --- |
| `src/game/` | `KM_Game.pas`（会话管理）、`KM_GameClasses/Types/Options/Params/SavePoints`、`KM_FogOfWar.pas`，子目录 `gip`、`misc`、`notifications` | 游戏循环、存档点、战争迷雾、通知 | 实现参考 |
| `src/houses/` | `KM_Houses.pas`、`KM_HouseCollection.pas`、`KM_HouseStore/Woodcutters/School/Inn/Barracks/ArmorWorkshop/Market/SwineStable/TownHall` | 建筑行为、库存、生产、招募 | 数值与规则优先在此与 `src/res` 对照 |
| `src/units/` | `KM_Units.pas`、`KM_UnitWarrior.pas`、`KM_UnitGroup.pas`、`KM_UnitWorkPlan.pas`、`KM_UnitVisual.pas`，子目录 `actions`、`tasks` | 单位、兵种/编组、工作与任务状态机 | 与 `src/units/actions`、`tasks` 联合阅读 |
| `src/hands/` | `KM_Hand.pas`、`KM_HandLogistics.pas`、`KM_WareDistribution.pas`、`KM_HandConstructions.pas`、`KM_HandLocks.pas`、`KM_HandStats.pas`、`KM_HandSpectator.pas` | 玩家资产、物流与运输分配、建造、解锁、统计 | 物流/运输规则的核心入口 |
| `src/ai/`、`src/ai/newAI/` | 旧 AI：`KM_AI.pas`、`KM_AIAttacks.pas`、`KM_AICityPlanner.pas`、`KM_AIDefensePos.pas`、`KM_AIFields.pas`、`KM_AIGoals.pas`、`KM_AIMayor.pas`、`KM_AIArmyEvaluation.pas` 等；新 AI：`KM_ArmyAttack/Defence/Management`、`KM_CityBuilder/Management/Planner/Predictor`、`KM_Eye.pas`、`KM_Supervisor.pas`、`KM_AIParameters.pas` | AI 分层、攻击波次、城市建造、防御、经济与军队管理 | 与 Wiki `AI` 对照 |
| `src/mission/` | `KM_Maps.pas`、`KM_Campaigns.pas`、`KM_MissionScript.pas`、`KM_MissionScript_Standard.pas`、`KM_MissionScript_Info/Preview`、`KM_MapInfo/MapTypes/MapUtils/MapsScanner`、`KM_Campaign*` | 地图、战役、静态任务脚本 | 任务框架参考 |
| `src/scripting/` | `KM_Scripting.pas`、`KM_ScriptingEvents/Actions/States/Types/Utils/ConsoleCommands`、`KM_ScriptPreProcessor.pas`、`KM_ScriptValidatorResult.pas`、`KM_ScriptingIdCache.pas` | 动态脚本 API、校验与预处理 | 与 Wiki Mission Script Dynamic 系列对照 |
| `src/terrain/` | `KM_Terrain.pas`、`KM_TerrainDeposits/Finder/Painter/Selection/Types/Utils/WalkConnect`、`KM_RandomMapGenerator.pas`、`KM_RMGUtils.pas`、`KM_TestMapGenerator.pas` | 地形、矿藏、通行连接、随机地图 | 地图/地形规格参考 |
| `src/pathfinding/` | `KM_PathFinding.pas`、`KM_PathFindingRoad.pas`、`KM_PathFindingAStarOld/New`、`KM_PathFindingJPS.pas` | 寻路、道路寻路、A* 与 JPS 变体 | 与我们的寻路/道路设计对照 |
| `src/navmesh/` | `KM_NavMesh.pas`、`KM_NavMeshGenerator/PathFinding/Defences/Influences/ArmyPositioning/ArmyVectorField/FloodFill` 等 | AI 导航网格、防御布局与军队定位 | Wiki AI 提到 NavMesh 用于防御规划 |
| `src/res/` | `KM_Resource.pas`、`KM_ResHouses/Units/Wares/Tileset/Texts/Fonts/Sound/Sprites/MapElements`、`KM_Saves.pas`、`KM_ResInterpolation.pas` | 内容定义（建筑/单位/货物/地形等）与存档资源 | 数据 ID、内容表的关键来源 |
| `src/gui/`、`src/forms/`、`src/controls/` | `KM_InterfaceGame.pas`、`KM_InterfaceGamePlay.pas`、`KM_InterfaceMapEditor.pas`、`KM_InterfaceMainMenu.pas`、`KM_Viewport.pas`、`pages_*`；`KM_FormMain.pas`、`KM_FormLogistics.pas`；自绘控件库 | 界面、物流面板、输入与控件 | 只作交互对照，不移植实现 |
| `src/maped/` | `KM_MapEditor.pas`、`KM_MapEditorHistory.pas`、`KM_MapEdTypes.pas` | 地图编辑器 | 我们后续开发地图编辑器草案的对照（首版不实现） |
| `src/minimap/` | `KM_Minimap.pas`、`KM_MinimapGame.pas`、`KM_MinimapMission.pas` | 小地图 | 界面参考 |
| `src/render/` | `KM_Render.pas`、`KM_RenderPool.pas`、`KM_RenderTerrain.pas`、`KM_RenderUI.pas`、`KM_RenderDebug.pas`、`KM_RenderQuery.pas` 等 | 渲染与地形绘制 | 不移植，仅了解 |
| `src/media/` | `KM_Audio.pas`、`KM_Sound.pas`、`KM_Music.pas`、`KM_ScriptSound.pas`、`KM_Video.pas`、`KM_VLC.pas` | 音频、音乐、视频 | 非规则，低优先级 |
| `src/net/` | `KM_NetClient.pas`、`KM_NetServer.pas`、`KM_NetRoom.pas`、`KM_NetGameInfo.pas`、`KM_NetFileTransfer.pas`、`KM_NetUDP.pas`、Overbyte/LNet 适配、`KM_NetworkUtils.pas` 等 | 联机、大厅、文件传输 | 我们 v1 不做联机，仅作背景 |
| `src/settings/` | `KM_GameAppSettings.pas`、`KM_GameSettings.pas`、`KM_KeysSettings.pas`、`KM_ServerSettings.pas`、`KM_SettingsXML.pas`、`KM_MainSettings.pas` | 设置、键位、XML 配置 | 键位/选项参考 |
| `src/common/` | `KM_Defaults.pas`、`KM_CommonTypes.pas`、`KM_CommonGameTypes.pas`、`KM_Entity.pas`、`KM_Lists.pas`、`KM_Points.pas`、`KM_CommonClasses.pas`、`KM_WorkerThread.pas` | 默认常量、公共类型、实体与容器 | 数值常量优先查 `KM_Defaults.pas` |
| `src/utils/`、`src/perflog/`、`src/unused/` | `KM_Utils.pas`、`KM_CommonUtils.pas`、`KM_ConsoleTimer.pas`、`KM_DevPerfLog*.pas`；`unused/` 为归档文件 | 工具函数、性能日志 | 低优先级；`unused` 不作依据 |
| `src/ext/` | 第三方库（如 BGRABitmap 等） | 第三方实现 | 不参考、不引入 |
| `Utils/`（仓库根） | `Campaign builder`、`MapUtil`、`ScriptValidator`、`Testing_GameTests`、`TileEditor`、`TranslationManager`、`RXXPacker`、`DedicatedServer` 等 | 工具链、测试场景命名、资源处理 | 只作了解；测试场景名可提示待验证行为 |

> 说明：上表的“可对照的设计主题”是整理方向，不代表已经读完对应源码；具体事实必须进入资料条目并标注来源锚点、原版继承/KMR 改动/未知。

## 4. 相关文档

- [KaM Remake 项目总览](README.md) · [快照与复核](snapshot.md) · [系统覆盖矩阵](coverage.md)
- [资料库索引](../README.md) · [资料条目模板](../_template.md)
