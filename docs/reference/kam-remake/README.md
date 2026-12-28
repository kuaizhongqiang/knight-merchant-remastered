# KaM Remake 项目总览

> 状态：框架 v0.1 · 2026-12-27
> 快照：仓库 `master@5a192b5`（访问于 2026-12-27）、Wiki `b6302ab`（访问于 2026-12-27）；复现方式见 [快照与复核](snapshot.md)。
> 阅读约定：本页是资料摘要，不是我们的设计决定；所有结论编号见 [快照与复核](snapshot.md) 与后续资料条目。

## 1. 是什么

- **项目**：KaM Remake（KMR），社区制作的《Knights and Merchants: The Shattered Kingdom》重制与扩展；GitHub 仓库 `reyandme/kam_remake`（默认分支 `master`），主页 `kamremake.com`。
- **技术形态**：GitHub 元数据描述为“用 Delphi 从零重写的 RTS 重制版”；仓库 `Docs/Readme/technical.md` 说明使用 Delphi（XE2–Yukon 12）、Lazarus、OpenGL、OpenAL 等，并**仍依赖玩家自有的原版游戏资源文件**。
- **许可**：仓库 `LICENSE.txt` 为 GNU **AGPL-3.0**；README 的 technical 文档称可执行文件为 freeware。Wiki 页面在本次快照中未看到单独的许可声明，整理时只做摘要与链接。
- **对我们的定位**：仅作为规则与实现资料的对照来源。AGPL-3.0 与原版素材依赖意味着不能复制其代码、资源或数据；我们的技术路线仍以 [ADR-0002](../../adr/0002-tech-baseline.md) 与 [ADR-0003](../../adr/0003-runtime-memory-and-ai.md) 为准。

## 2. README 自述的功能范围

| 领域 | KaM Remake README 自述 | 对我们的含义（非决定） |
| --- | --- | --- |
| 多人 | 最多 12 人多人、观战、大厅地图/存档传输、随机地图生成等 | 我们 v1.0 明确不做联机（见 [游戏概念](../../GAME_CONCEPT.md)）；只作对照 |
| 显示 | 现代屏幕分辨率与缩放 | 我们同样把现代显示体验列为改造方向 |
| 内容 | 大量社区地图与战役（含自定义合作地图与战役） | 内容制作与分发方式可参考，不搬运其内容 |
| AI | 场景与遭遇战 AI 从零重写 | 我们首版开发的标准难度 AI 与后续开发的多难度 AI 可对照其分层与参数 |
| 脚本 | 对 special maps 的深度定制脚本 | 我们首版开发不实现通用脚本语言；后续任务系统是否引入另行 ADR |

来源：仓库 `README.md@5a192b5`（结论 `KMR-OVR-004`）。

## 3. 资料形态

- **Wiki**：本次快照 38 个 Markdown 页面（含导航与俄语副本）。首页说明其为 Kromster80 原 Wiki 的副本，并主要改动脚本函数。内容分为安装/贡献、通用知识（AI、Campaigns、Controls、Glossary、House unlocking order、Modding graphics、TextColor、专用服务器）、地图与任务脚本（Mission Editing、MissionScriptsDynamic、Events、Actions、States、Utils、Types、Custom Console Commands、Tutorial、Advanced Features、Hints、Lookup Tables、Global Campaign Data Script、MissionScriptsStatic、Dynamic Mapping Tutorial）与开发者资料（ProjectCompilation、Building the project、不同步分析、发布清单）。逐页地图见 [来源地图](source-map.md)。
- **仓库 Docs/**：`Docs/Readme`（多语言 getting-started、technical、文档生成说明）、`Docs/Dynamic Mapping Tutorial`（教程 PDF/DOCX、脚本样例与地图）、`Docs/ScriptingPlugins`（编辑器插件与脚本常量）、`Docs/Misc`（图形插值与构建流程图）。
- **源码**：`src/` 下按领域分目录：`ai`（含 `newAI`）、`common`、`controls`、`ext`、`forms`、`game`、`gui`、`hands`、`houses`、`maped`、`media`、`minimap`、`mission`、`navmesh`、`net`、`pathfinding`、`perflog`、`render`、`res`、`scripting`、`settings`、`terrain`、`units`、`unused`、`utils`。
- **变化记录**：根目录 `Changelog.txt` 等；可用作判断“原版继承 / KMR 改动”的线索，但需逐条核对。
- **辅助工具**：`Utils/` 下有地图、战役、脚本校验、翻译、测试与打包工具；只作了解，不移植。

## 4. “KMR 相对 1998 原版”的已知提示

| 主题 | 已见证据 | 整理时的处理 |
| --- | --- | --- |
| 静态任务脚本命令 | Wiki `MissionScriptsStatic` 的命令表分 **Original** 与 **Remake** 两列 | 逐条保留列信息；Remake-only 命令不得写成原版规则 |
| 房屋解锁顺序 | Wiki `House-unlocking-order` 写明在 KaM Remake 中有所改动（为了更快建城） | 标为 KMR 改动；1998 原版顺序需另证 |
| 动态任务脚本 | Wiki `MissionScriptsDynamic`：任务脚本为 PascalScript，通过 Events / States / Actions / Utils 与游戏交互，任务加载时校验；tick 事件为每秒 10 次 | 作为 KMR 脚本能力参考；不当作 1998 原版规则 |
| 操作与现代化 | Wiki `Controls` 列出速度档 x1/x3/x6/x10、缩放、编组与阵型热键等 | 逐项标注是否 KMR 新增；我们的操作方案另行确认 |
| 图形模组 | Wiki `Modding-graphics` 通过替换 `Modding graphics` 下的 PNG、偏移与掩码文件工作；HD 动画暂无公开文档 | 只了解其管线形态，不复制文件格式或样例 |

这些都是桌面资料结论，**未实机验证**；逐系统整理时要补充条目与证据，缺少证据的写“未知”。

## 5. 使用红线（摘要）

- 不复制 KaM Remake 的代码（AGPL-3.0）、Wiki 原文、数据表、脚本样例、地图文件、美术或音频；只做事实摘要并附链接。
- 不把 KMR 的实现或数值当作我们的平衡值，也不当作 1998 原版数值。
- 任何涉及原版资源的路径、文件名或数据格式细节，只做抽象描述，不搬运内容。
- 详见 [资料库索引](../README.md)、[素材政策](../../ASSET_POLICY.md) 与 [贡献指南](../../../CONTRIBUTING.md) 第 7 节。

## 6. 相关文档

- [来源地图](source-map.md) · [快照与复核](snapshot.md) · [系统覆盖矩阵](coverage.md)
- [设计文档体系与写作规范](../../design/00-document-system.md) · [设计文档索引](../../design/README.md)
- [游戏概念](../../GAME_CONCEPT.md) · [路线图](../../ROADMAP.md)
