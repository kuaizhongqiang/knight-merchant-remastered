# 原版资料库（KaM Remake）

> 状态：框架 v0.4 · 2026-12-28
> 关联：Issue `#51`（2026-12-28 维护者裁决记录）
> 来源快照：KaM Remake 仓库 `master@5a192b5`、Wiki `b6302ab`（2026-12-27 访问，详见 [快照与复核](kam-remake/snapshot.md)）。
> 上位约束：[素材政策](../ASSET_POLICY.md)、[贡献指南](../../CONTRIBUTING.md) 第 6、7 节、[设计文档索引](../design/README.md)。

本目录整理社区重制项目 **KaM Remake（KMR）** 的开源仓库与 Wiki 中的规则、流程、数据与工具资料，供我们的设计对照使用。这里只记录**资料事实**与来源锚点；我们自己的决定、取舍与规格写在 [设计文档](../design/README.md)，两者不混写。

> [!IMPORTANT]
> KaM Remake **不是** 1998 年原版《骑士与商人》。它是社区从零重写的 Delphi 重制版，带有自己的新增与调整（Wiki 的静态脚本命令表按 Original / Remake 分列；房屋解锁顺序已注明在 KaM Remake 中改动）。资料条目必须逐条标注“原版继承 / KMR 改动 / 未知”，不得把 KMR 的实现直接当作 1998 原版规则，更不得直接当作我们的设计定案。Q-08=B（2026-12-28，Issue #51）：首版房屋解锁顺序暂以 KMR 顺序作临时占位并标「KMR 事实，非原版」，原版顺序保持未知，后续一手核验后替换。

## 1. 用途与边界

- **用途**：为设计讨论提供可核验的出处（Wiki 页面、仓库 Docs、源码文件与提交）；把“原作查证”从口头结论变成可追溯条目。
- **只记录事实**：摘要 + 来源链接/文件路径/行号；不复制 KMR 的代码、Wiki 原文、数据表、文本、美术或音频（Q-10 已关闭，2026-12-28：研究原有代码只用于提炼规则；兵种/军事数据照搬原版须合法核验，AI 研究原有代码找到规则后重写我们的 AI 行为，不照搬代码/数值）。
- **设计决定不改变事实口径（2026-12-28，Issue #51 第二批裁决）**：[ADR-0006](../adr/0006-cheat-command-mode.md)（可作弊命令通道与总开关）、[ADR-0007](../adr/0007-tools-dependency.md)（tools/ 依赖边界）、[ADR-0008](../adr/0008-hand-faction-contract.md)（hand 阵营模型）已接受（Accepted）并生效；金币来源链定为两步链（Q-20a=A：金矿资源点→金矿→铸币厂→金币货物）。这些属我们的设计决定，资料库仍只记录 KMR/原版事实，并逐条标「原版继承 / KMR 改动 / 未知」。
- **不搬运素材**：KMR 仍依赖玩家自有的原版游戏资源文件；本文档不记录、不引入任何原版素材或资源文件内容。
- **事实与决定分开**：资料里的做法不等于我们的设计；我们的取舍写在设计文档，并按 [设计文档体系](../design/00-document-system.md) 的状态标记区分。
- **不是法律意见**：许可证与合规问题以 [素材政策](../ASSET_POLICY.md)、[贡献指南](../../CONTRIBUTING.md) 第 7 节与维护者复核为准。

## 2. 来源与可信度

| 等级 | 来源 | 含义 | 记录要求 |
| --- | --- | --- | --- |
| A | KaM Remake 源码（固定 commit） | KMR 的实现事实，最可核验；不等于 1998 原版 | 文件路径 + 符号/行号 + commit |
| B | KaM Remake Wiki、仓库 Docs | 维护者/社区维护的说明、教程、脚本 API 与差异表 | 页面或文件路径 + 快照 commit |
| C | 线索或社区说法（未核验） | 尚未在 A/B 中找到依据 | 标为待核验，不进入设计决定 |

- Wiki 与代码可能滞后或不一致；冲突时以源码为准，并同时记录差异与快照日期。
- 只有当来源明确说明（例如静态脚本命令表的 Original / Remake 列、Changelog 条目）或有其他一手资料佐证时，才写“原版继承”；否则写“未知”。
- 资料只覆盖 KMR 快照内可见的内容；未实机验证，未核验 1998 原版的一手规则。

## 3. 资料地图与状态

| 文档 | 内容 | 状态 |
| --- | --- | --- |
| [kam-remake/README.md](kam-remake/README.md) | KMR 项目总览、许可、自述范围与“KMR 相对原版”的已知提示 | 框架完成 |
| [kam-remake/source-map.md](kam-remake/source-map.md) | 仓库 Docs、Wiki 页面与关键源码目录/文件的地图 | 框架完成 |
| [kam-remake/snapshot.md](kam-remake/snapshot.md) | 快照 commit、访问日期、复现命令与已核实事实 | 快照完成 |
| [kam-remake/coverage.md](kam-remake/coverage.md) | 按系统列出整理状态、来源入口与目标文档 | 框架完成 |
| [kam-remake/local-search.md](kam-remake/local-search.md) | 本地文档缓存（`.reference/`，含 PDF/DOCX 抽取文本）同步与离线检索命令、许可边界与快照更新 | 工具说明 |
| [original-manual.md](original-manual.md) | 原版游戏手册的官方/正版渠道调研、本地导入（`reference:manual`）与版权边界；手册原文不入库 | 工具说明 + 调研 |
| 各系统资料条目（待建） | 经济、建造、物流、人口/食物、军事、地图、脚本、AI 等 | 待整理，见覆盖矩阵 |
| [_template.md](_template.md) | KMR/ORIG 通用资料条目模板（含来源绑定条件字段） | 模板 |

## 4. 条目规范

- **文件名**：`<领域>-<主题>.md`（如 `economy-buildings.md`），KMR 条目放在 `docs/reference/kam-remake/`；文首写状态、来源等级与快照。
- **结论编号**：KMR 资料条目的每条事实给编号 `KMR-<领域缩写>-<序号>`（例如 `KMR-LOG-001`），设计文档引用编号并链接到条目。
- **原版一手资料与实机记录（2026-12-28 增补；Q-18=A 已拍板，执行规则与降级矩阵整体生效，Issue #51）**：
  - 独立编号 `ORIG-<领域缩写>-<序号>`，存放 `docs/reference/original/`（与 `docs/reference/kam-remake/` 物理分开；目录随首批条目创建）；与 KMR 条目字段关联但物理隔离。
  - 执行与证据形式（Q-18=A）：由维护者或经其指定的人在合法持有的 1998 原版上做计时或对照（记录版本号、语言版本、补丁号、观测条件与观测者）；可入库证据为原创文字与自绘记录表（版本号、语言版本、补丁号、日期、观测条件、计时读数、观测者），必要时附自绘示意图；不将游戏截图入库。
  - 两类条目统一使用通用模板 [_template.md](_template.md)：KMR 条目填快照 commit 与 A/B/C 等级；ORIG 条目填手册语言/版次/补丁号、本地文件 sha256、页码，或实机版本/语言/补丁号、观测日期与场次 ID，不硬套 KMR 固定字段。
  - 锚点格式：原版手册 `ORIG-MANUAL:<页码>@<日期>`；实机记录 `ORIG-PLAY:<日期>/<场次>`。
  - 无法合法核验时按 [策划阶段清单](../plan/01-planning-phase.md) §3.1 降级矩阵（Q-18=A 已拍板，整体生效）给出降级结论：Q-07=A 原版核验值优先，未核验保留已确认草案值并标「修改：原创近似（待核验）」，其余未确认数值由 P-4 原创设计补齐并标来源；不把猜测写成原版事实。
- **来源锚点**（KMR）：
  - 源码：`KMR-SRC:src/houses/KM_Houses.pas@5a192b5`，链接用固定提交的 GitHub blob 地址，必要时带行号；
  - 仓库文档：`KMR-DOC:Docs/Readme/technical.md@5a192b5`；
  - Wiki：`KMR-WIKI:Controls@b6302ab`（Wiki 没有逐页版本链接，快照 commit 统一记在 [snapshot.md](kam-remake/snapshot.md)）。
- **事实表列**：结论 | 来源锚点 | 原版继承 / KMR 改动 / 未知 | 可信度 | 备注。每条结论一行。
- **数字与公式**必须能回溯到具体文件、行或页面；不能回溯的只写“线索”，不得作为平衡依据。
- **更新快照**时先在 snapshot.md 记录新 commit 与日期，再更新条目锚点；未复核的旧条目保留旧快照标注。

## 5. 本地全文与检索

- 原始文件（KaM Remake 仓库 Docs 下的文本/PDF/DOCX 等与 Wiki Markdown）在许可与素材边界上不允许提交进本仓库；需要离线查阅时，用 `pnpm run reference:sync` 拉取到被 `.gitignore` 忽略的 `.reference/kam-remake/`（PDF/DOCX 另抽取纯文本到 `extracted/`），再用 `pnpm run reference:search -- <关键词>` 检索。
- 同步范围、命令、快照更新与常见问题见 [本地资料缓存与离线检索](kam-remake/local-search.md)。从缓存提炼进文档时仍只写摘要、结论编号与来源锚点，不复制原文。
- 原版游戏手册不进入本仓库；从正版渠道取得后可用 `pnpm run reference:manual -- --file <路径>` 导入 `.reference/manual/` 并离线检索，来源调研与边界见 [原版手册（仅本地）](original-manual.md)。

## 6. 相关文档

- [设计文档体系与写作规范](../design/00-document-system.md)
- [设计文档索引](../design/README.md)
- [资料条目模板](_template.md) · [覆盖矩阵](kam-remake/coverage.md)
- [游戏概念](../GAME_CONCEPT.md) · [路线图](../ROADMAP.md) · [素材政策](../ASSET_POLICY.md)
