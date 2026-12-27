# 来源快照与复核

> 状态：快照 v0.1 · 访问日期：2026-12-27（Asia/Shanghai）
> 本页记录本次整理实际读取的 KaM Remake 快照、已核实的事实编号与复现方式。资料只用于对照，不进入我们的实现。

## 1. 锁定快照

| 来源 | 地址 | 快照 | 说明 |
| --- | --- | --- | --- |
| 仓库 | [reyandme/kam_remake](https://github.com/reyandme/kam_remake) | 默认分支 `master`，提交 `5a192b5209f3181124339f1975215dc79fb28948` | 2026-12-27 用 `git ls-remote` 与浅克隆取得；对应 GitHub 元数据 |
| Wiki | [kam_remake.wiki](https://github.com/reyandme/kam_remake/wiki) | 独立仓库提交 `b6302ab3ecdd0d885145442c2c90acdad364be96`（2026-12-26 14:56:04 +0100，提交说明 `Build instructions updated`） | 2026-12-27 浅克隆取得；共 38 个 Markdown 页面（含 `_Sidebar.md` 与俄语副本） |
| 许可 | 仓库 `LICENSE.txt` | GNU AGPL-3.0 | GitHub 元数据同样标注 AGPL-3.0；Wiki 页面单独许可未见声明，按保守方式只做摘要与链接 |

## 2. 已核实事实（项目级）

| 编号 | 事实 | 来源锚点 | 原版继承 / KMR 改动 / 未知 | 可信度 |
| --- | --- | --- | --- | --- |
| `KMR-OVR-001` | GitHub 仓库描述为“KaM Remake is an RTS game remake written in Delphi from scratch”，主页为 kamremake.com | GitHub API 元数据；[README.md@5a192b5](https://github.com/reyandme/kam_remake/blob/5a192b5209f3181124339f1975215dc79fb28948/README.md) | 未知 | A |
| `KMR-OVR-002` | 仓库代码许可为 GNU AGPL-3.0 | [LICENSE.txt@5a192b5](https://github.com/reyandme/kam_remake/blob/5a192b5209f3181124339f1975215dc79fb28948/LICENSE.txt)；GitHub `license` 元数据 | 未知 | A |
| `KMR-OVR-003` | KMR 使用 Delphi（XE2–Yukon 12）、Lazarus、OpenGL、OpenAL 等构建，且仍依赖玩家自有的原版游戏资源文件 | [Docs/Readme/technical.md@5a192b5](https://github.com/reyandme/kam_remake/blob/5a192b5209f3181124339f1975215dc79fb28948/Docs/Readme/technical.md) | 未知 | B |
| `KMR-OVR-004` | README 自述功能含：最多 12 人多人、观战、大厅地图/存档传输、随机地图生成、现代分辨率与缩放、社区地图/战役、重写的 AI、special maps 脚本定制 | [README.md@5a192b5](https://github.com/reyandme/kam_remake/blob/5a192b5209f3181124339f1975215dc79fb28948/README.md) | 未知（现代化功能多为 KMR 扩展，未逐项核实） | B |
| `KMR-OVR-005` | Wiki 首页说明本 Wiki 是 Kromster80 原 KaM Remake Wiki 的副本，脚本函数相关有改动 | [Wiki Home@b6302ab](https://github.com/reyandme/kam_remake/wiki/Home) | 未知 | B |
| `KMR-OVR-006` | Wiki 快照共 38 个 Markdown 页面 | 本地浅克隆统计（快照提交 `b6302ab`） | 未知 | A（可复现） |
| `KMR-OVR-007` | 静态任务脚本 Wiki 的命令表分 `Original` 与 `Remake` 两列，用于区分原版与重制版支持情况 | [Wiki MissionScriptsStatic@b6302ab](https://github.com/reyandme/kam_remake/wiki/MissionScriptsStatic) | Wiki 自述的区分方式 | B |
| `KMR-OVR-008` | Wiki 写明房屋解锁顺序在 KaM Remake 中“changed a bit … to allow faster town building” | [Wiki House-unlocking-order@b6302ab](https://github.com/reyandme/kam_remake/wiki/House-unlocking-order) | KMR 改动（Wiki 明示） | B |
| `KMR-OVR-009` | 动态任务脚本写在 `Maps\<map>\<map>.script`，为 PascalScript；通过 Events / States / Actions / Utils 与游戏交互；任务加载时校验；tick 事件每秒 10 次 | [Wiki MissionScriptsDynamic@b6302ab](https://github.com/reyandme/kam_remake/wiki/MissionScriptsDynamic) | 未知（KMR 的脚本系统，未核实 1998 原版是否有同等能力） | B |
| `KMR-OVR-010` | 图形模组通过修改 `Modding graphics` 目录下的 PNG、偏移与掩码文件替换图形；HD 动画暂无公开文档 | [Wiki Modding-graphics@b6302ab](https://github.com/reyandme/kam_remake/wiki/Modding-graphics) | 未知 | B |
| `KMR-OVR-011` | 源码按领域分目录（`src/` 下含 `ai`、`game`、`hands`、`houses`、`units`、`mission`、`scripting`、`terrain`、`pathfinding`、`net`、`res`、`gui`、`maped`、`render`、`settings` 等）；仓库 `.ai/rules/project-layout.md` 说明游戏会话、全局实例与源码布局 | 仓库目录列表@5a192b5；[.ai/rules/project-layout.md@5a192b5](https://github.com/reyandme/kam_remake/blob/5a192b5209f3181124339f1975215dc79fb28948/.ai/rules/project-layout.md) | 未知 | A |
| `KMR-OVR-012` | KaM Remake 仓库（`master@5a192b5`）里的 PDF/Office 文档只有 `Docs/Dynamic Mapping Tutorial/instruction.pdf`（3 页）与同目录的 `instruction.docx`；没有 1998 原版游戏手册 PDF | 仓库目录列表@5a192b5；PDF 文本抽取（本地 `.reference/kam-remake/extracted/Docs/Dynamic Mapping Tutorial/instruction.pdf.txt`） | 未知（教程属社区内容） | A |
| `KMR-OVR-013` | `instruction.pdf` 是 Grayter 的动态地图/变体任务教程：用 CampaignData 记录跨任务选择、用 mapper.script 解析地图日志、以 MapTilesArraySetS 合并地图、处理过场与 OnTick 坐标，并用 `{$I maputils.script}` 复用代码；部分代码以嵌入图片/截图呈现 | PDF 文本抽取（3 页，本地缓存；截图未做 OCR） | 未知 | B |

## 3. 本次明确未核实（不得当作事实）

- 1998 年原版的系统规则、数值、科技/兵种清单：本次没有原版一手资料，也未实机验证；资料库中只有 KMR 的事实。
- KMR 的完整系统规则与数值：目前只做了项目级浏览，逐系统资料条目尚未建立（见 [覆盖矩阵](coverage.md)）。
- Wiki 与源码是否完全一致：只核对了页面的主题与结构，未逐函数对照。
- Wiki 内容的单独许可：未见声明，按保守方式仅摘要与链接。
- 任何“照搬还是修改”的设计结论：留给维护者拍板，不在资料库决定。

## 4. 复现命令

研究材料放在仓库外的临时目录，不提交第三方源码或 Wiki 副本到本仓库：

```powershell
git ls-remote https://github.com/reyandme/kam_remake.git refs/heads/master
git clone --depth 1 https://github.com/reyandme/kam_remake.wiki.git <临时目录>/kam_remake.wiki
git -C <临时目录>/kam_remake.wiki rev-parse HEAD
git clone --depth 1 --filter=blob:none --sparse https://github.com/reyandme/kam_remake.git <临时目录>/kam_remake
git -C <临时目录>/kam_remake sparse-checkout set src Docs
git -C <临时目录>/kam_remake rev-parse HEAD
```

- 2026-12-27 拉取时 `sparse-checkout set src Docs` 因源码与文档数量多、网络较慢耗时较长；也可以按需用 GitHub 网页按文件读取。
- 拉取后只把结论、文件路径与链接写进仓库；不把第三方源码、Wiki 文本、地图或素材复制进仓库，`.gitignore` 不作依赖。
- 也可以使用本地缓存脚本：`pnpm run reference:sync` 会把 `Docs/` 下全部文档（含 PDF/DOCX/ZIP/MAP/DAT/PNG 等）与 Wiki Markdown 同步到 `.reference/kam-remake/`（已被 gitignore），并将 PDF/DOCX 抽取为 `extracted/` 下的纯文本；`pnpm run reference:search -- <关键词>` 可离线检索。详见 [本地资料缓存与离线检索](local-search.md)。原始文件与抽取文本都不入库，也不随包分发。

## 5. 引用锚点模板

- 源码/仓库文件（固定提交）：`https://github.com/reyandme/kam_remake/blob/5a192b5209f3181124339f1975215dc79fb28948/<path>`，短锚点 `KMR-SRC:<path>@5a192b5`。
- 仓库文档：同上 blob 地址，短锚点 `KMR-DOC:<path>@5a192b5`。
- Wiki 页面：`https://github.com/reyandme/kam_remake/wiki/<Page>`（页面名含括号时保留）；短锚点 `KMR-WIKI:<Page>@b6302ab`，快照统一以本页为准。
- 每条结论一行，带 `原版继承 / KMR 改动 / 未知` 与可信度（A/B/C，见 [资料库索引](../README.md)）。

## 6. 复核记录

| 日期 | 事项 | 结果 |
| --- | --- | --- |
| 2026-12-27 | 拉取仓库与 Wiki 快照；核对 README、`Docs/Readme/technical.md`、`LICENSE.txt`、Wiki Home / Controls / AI / Glossary / Campaigns / MissionScriptsStatic / MissionScriptsDynamic / Mission-Editing / Modding-graphics / House-unlocking-order / Dynamic-Mapping-Tutorial；查询 `src/` 主要目录文件列表 | 记录于本页事实表；未实机验证，未逐系统整理 |
| 2026-12-27 | 新增本地资料缓存与离线检索工具并实际同步：仓库文档文本 33 个、Wiki 38 页，跳过 12 个二进制/非文本文档；重复同步 0 个变化 | 缓存位于 `.reference/kam-remake/`（不进版本库），哈希与来源记录在其 `manifest.json`；未改变本页事实结论 |
| 2026-12-27 | 扩展本地缓存：仓库 `Docs/` 下全部文件（仓库文档共 50 个：33 文本 + 17 其他，含 PDF/DOCX/ZIP/MAP/DAT/PNG/HTML/CSS）与 Wiki 38 页；PDF/DOCX 抽取文本 2 个；带 `GITHUB_TOKEN` 重跑增量同步 | 0 个文件变化、2 个抽取文本复用；缓存位于 `.reference/kam-remake/`（不进版本库），新增 `KMR-OVR-012`、`KMR-OVR-013` |

## 7. 相关文档

- [KaM Remake 项目总览](README.md) · [来源地图](source-map.md) · [系统覆盖矩阵](coverage.md)
- [资料库索引](../README.md) · [资料条目模板](../_template.md)
