# 复刻设计文档体系与写作规范

> 状态：框架 v0.1 · 2026-12-27
> 上位约束：[游戏概念](../GAME_CONCEPT.md)、[路线图](../ROADMAP.md)、[架构](../ARCHITECTURE.md)、[素材政策](../ASSET_POLICY.md)、[贡献指南](../../CONTRIBUTING.md)、[仓库治理](../GOVERNANCE.md)、[AI 代理规则](../../AGENTS.md)。
> 本文定义**我们自己的文档怎么写、放哪里、如何从资料走到决定**；不替代 ADR，不修改已确认结论，也不把任何未确认机制写成定案。

## 1. 两层文档：资料事实与我们的设计

```text
docs/reference/     原版资料库（以 KaM Remake 为主）——别人的事实：是什么、出处、可信度、差异与缺口
        │  引用（条目编号 / 来源锚点）
        ▼
docs/design/        我们的设计——我们决定什么：规则、数值、边界、取舍、验收
        │  落地
        ▼
src/ + tests/ + docs/adr/   实现、测试与已接受的 ADR
```

- 资料库只写“资料怎么说”，见 [原版资料库](../reference/README.md)；设计文档只写“我们怎么做”。
- 设计文档引用资料必须带回条目编号或来源锚点；不把第三方代码、Wiki 原文、数据表或素材复制进来。
- 维护者确认后，状态从“草案提议”改为“已确认（维护者）”，并同步索引、路线图（如涉及）与 CHANGELOG。

## 2. 文档分层与职责

| 层 | 位置 | 回答的问题 | 变更方式 |
| --- | --- | --- | --- |
| 产品约束 | [GAME_CONCEPT.md](../GAME_CONCEPT.md)、[ROADMAP.md](../ROADMAP.md) | 做什么、不做什么、三阶段与退出标准 | 维护者确认；同步 ADR / 设计索引 |
| 架构决策 | [docs/adr/](../adr/0002-tech-baseline.md) | 长期技术、架构、存档、公共契约、素材等决策 | 新 ADR 提案与评审；已接受的不回写 |
| 设计索引与交接 | [README.md](README.md)、[01-game-design.md](01-game-design.md)、[02-modding.md](02-modding.md)、[03-original-reference.md](03-original-reference.md)、[04-naming-i18n.md](04-naming-i18n.md) | 当前规则、命名/本地化、草案与缺口总览 | 随设计确认回写 |
| 文档体系与模板 | 本文、[_template-system-spec.md](_template-system-spec.md) | 文档怎么写、怎么追溯 | 维护者同意；框架变更写 CHANGELOG |
| 系统规格（下一批） | `docs/design/systems/<slug>.md` | 每个系统的完整规则、数据、流程、UI、验收 | 先草案，维护者确认后标“已确认” |
| 原版资料库 | [docs/reference/](../reference/README.md) | 原版/社区重制的资料事实、来源、差异与缺口 | 带来源锚点与快照；每条标原版继承/KMR 改动/未知 |
| 工程与其他规范 | [ARCHITECTURE.md](../ARCHITECTURE.md)、[ART_DIRECTION.md](../ART_DIRECTION.md)、[UX_CONTROLS.md](../UX_CONTROLS.md)、[AUDIO_DIRECTION.md](../AUDIO_DIRECTION.md)、[TEST_AND_BENCHMARK.md](../TEST_AND_BENCHMARK.md)、[ASSET_POLICY.md](../ASSET_POLICY.md)、[GOVERNANCE.md](../GOVERNANCE.md) | 工程边界、美术、交互、音频、测试、素材、流程 | 各自约定；改变技术路线/架构边界/存档/公共契约先写 ADR |
| 变更与讨论 | Issue、PR、[CHANGELOG.md](../../CHANGELOG.md) | 为什么改、改了什么、如何验收 | 每个 PR 关联打开的 Issue |

## 3. 状态标记（统一口径）

| 标记 | 含义 | 可用于 | 变更条件 |
| --- | --- | --- | --- |
| **已确认（维护者）** | 维护者明确同意的原则或规则，必须遵守 | 产品、设计 | 改动需维护者同意并记 CHANGELOG |
| **草案提议（未确认）** | 讨论中的具体机制/数值/分期；不得当作定案实施 | 设计 | 维护者确认后改为已确认，或撤回并说明 |
| **原作查证（KMR 资料）** | 从 KaM Remake 仓库/Wiki 摘要的事实，带快照与来源锚点 | 资料库 | 复核后更新锚点；每条标原版继承/KMR 改动/未知 |
| **待验证** | 缺少依据，需要实机、原型、算术核对或试玩验证 | 两者 | 验证后写结论与证据 |
| **待定** | 需要维护者拍板的开放问题 | 两者 | 决策后回写 |
| **已过期 / 被取代** | 与新版冲突或不再适用 | 资料库、ADR | 保留历史并链接替代 |

- 现有 [设计文档索引](README.md) 的状态约定继续有效；本文补充“资料库事实”与“原版继承/KMR 改动”的标注要求。开放问题清单使用其专用状态集（已解决/待拍板/待验证/未知/已降级），不与设计状态混用；系统规格 §3.2 状态列只出现 `草案提议`，§12 只用带系统前缀的局部编号，全局 Q 只在开放问题清单定义与改状态。
- **“KMR 源码如此实现”不等于“1998 原版如此”**，也不等于“我们照做”。三种判断分开写。
- 数值一律带“来源（资料锚点 / 原创设计）+ 验证状态（未验证 / 算术核对 / 实机 / 试玩）”，未核验的不得写成已确认平衡值。

## 4. 从资料到设计的流程（六步）

1. **先 Issue 后分支**：在 Issue 写清系统、问题、范围与验收标准（见 [贡献指南](../../CONTRIBUTING.md) 第 3 节）；从最新 `main` 创建工作分支，不直接改 `main`。
2. **整理资料条目**：在 [覆盖矩阵](../reference/kam-remake/coverage.md) 找到或新增该系统条目；用通用 [资料条目模板](../reference/_template.md) 写 `docs/reference/kam-remake/<领域>-<主题>.md`（`KMR-*`）或 `docs/reference/original/<领域>-<主题>.md`（`ORIG-*` 原版一手/实机记录，与 KMR 物理隔离）；每条结论带编号、来源锚点、可信度与“原版继承/KMR 改动/未知”（ORIG 一手条目可写“原版一手记录（待交叉核对）”）；缺口单列。原版手册条目须记录语言/版次/补丁号、本地文件 sha256 与页码，实机条目须记录游戏版本/语言/补丁号、观测日期与场次 ID，见 [资料库索引](../reference/README.md) §4。
   - 查阅原文可先用本地缓存：`pnpm run reference:sync` 拉取文档文本与 Wiki 到被忽略的 `.reference/kam-remake/`，再用 `pnpm run reference:search -- <关键词>` 离线检索（见 [本地资料缓存与离线检索](../reference/kam-remake/local-search.md)）。引用进文档时只写摘要与来源锚点，不复制原文。
3. **写对照表**：在系统规格中逐项列出“KMR/原版做法 → 证据锚点 → 我们保留/修改/不做 → 理由 → 影响支柱与阶段/层 → 状态”。这一步只列选项与证据，不替维护者决定。
4. **维护者拍板**：确认的写成“已确认（维护者）”，未定的保留“待定”；影响架构、存档、公共契约、技术路线或素材红线的，先按 [AGENTS.md](../../AGENTS.md) 写 ADR 并等待决定。
5. **写系统规格**：用 [_template-system-spec.md](_template-system-spec.md) 写 `docs/design/systems/<slug>.md`；实现前把规则映射到测试场景/黄金场景，并标明哪些是原型验证项。
6. **同步与收尾**：更新 [设计文档索引](README.md)、覆盖矩阵状态（如资料已整理完）、路线图/素材政策/CHANGELOG（如涉及）；PR 正文写 `Closes #N`；运行 `pnpm check` 后再提交。

### 系统文档的完成定义（建议）

- 有资料条目（结论可回溯）或明确写“无可用资料，属于原创设计”。
- 每条规则都有状态（已确认/草案/待定）与测试或验收方式。
- 数值有口径、来源与验证状态；待验证项在“待验证”中列出。
- 未决问题有编号、需要谁决定、阻塞什么。
- 文档内链接有效；索引与覆盖矩阵同步。

## 5. 系统规格必须包含的内容

1. 范围与非目标；2. 术语；3. 规则（已确认 / 草案 / 待定分区）；4. 数据表；5. 流程与状态机；6. 命令、事件与接口（如适用）；7. 界面与可读性；8. 边界与异常；9. 性能、确定性与上限（如适用）；10. 验收与测试场景；11. 原版/KMR 对照与设计去向；12. 开放问题；13. 变更记录。

**禁止写法**：

- “据原作”而没有出处或条目编号；
- 把 KMR 的实现或数值写成“原版就是”；
- 把草案写成已确认，或把“待定”藏在正文里不列出来；
- 直接增补或改写已接受 ADR 的正文（实现细则写入系统规格或新 ADR 提案）；
- 在系统规格 §12 重定义全局 Q 编号状态或把全局 Q 编号作为表格行键（全局 Q 编号只在 [开放问题清单](../plan/open-questions.md) 定义与改状态，§12 局部问题用带系统前缀的编号）；
- 复制 KaM Remake 的代码、Wiki 原文、数据表、脚本样例或任何素材；
- 把未验证数字写成平衡结论。

## 6. 追溯与引用

- **资料条目编号**：KMR 资料为 `KMR-<领域缩写>-<序号>`（如 `KMR-LOG-001`）；原版一手资料/实机记录为 `ORIG-<领域缩写>-<序号>`，存放 `docs/reference/original/`（与 `docs/reference/kam-remake/` 物理分开，规则见 [资料库索引](../reference/README.md) §4）。设计文档的对照表引用编号并链接到条目。
- **来源锚点**：`KMR-SRC:<path>@<commit7>`、`KMR-DOC:<path>@<commit7>`、`KMR-WIKI:<Page>@<commit7>`；原版手册 `ORIG-MANUAL:<页码>@<日期>`、实机记录 `ORIG-PLAY:<日期>/<场次>`；完整 commit 与复现方式见 [快照与复核](../reference/kam-remake/snapshot.md)。
- **追踪链**：Issue → 资料条目（0..n）→ 对照表/决策（系统规格）→ 实现（`src/`）+ 测试（`tests/`）+ ADR（如涉及架构）→ CHANGELOG / PR。
- **链接**：仓库内用相对链接；外部链接优先固定到 commit 或 Wiki 页面（Wiki 无逐页版本，用条目头部的快照 commit 标注）。
- **提交前**：`pnpm check` 会校验必需文件、格式与本地链接；远端必需检查为 `repo-check` 与 `issue-link`，`quality` 也必须全绿（见 [仓库治理](../GOVERNANCE.md)）。

## 7. 规划目录结构

```text
docs/
  reference/                     # 原版资料库（来源事实）
    README.md                    # 资料库索引、可信度与引用规范
    _template.md                 # 资料条目模板
    kam-remake/
      README.md                  # KaM Remake 项目总览
      source-map.md              # Docs / Wiki / 源码目录地图
      snapshot.md                # 快照 commit、复现命令与已核实事实
      coverage.md                # 系统覆盖矩阵
      <领域>-<主题>.md            # 后续 KMR 资料条目（待建）
    original/
      <领域>-<主题>.md            # 原版一手/实机记录（ORIG-*，与 KMR 物理隔离，随首批条目创建）
  design/
    README.md                    # 索引与状态约定
    00-document-system.md        # 本文
    01-game-design.md ...        # 交接整理（已有）
    _template-system-spec.md     # 系统规格模板
    systems/                     # 13 份系统规格（B1/B2、S1–S6、P 层与官方修改器页面，实时更新）
  plan/                          # 实时执行与状态文档（总览、阶段清单、工作包、资产、验收、开放问题）
  GAME_CONCEPT.md / ROADMAP.md / ARCHITECTURE.md / ART_DIRECTION.md / UX_CONTROLS.md
  AUDIO_DIRECTION.md / TEST_AND_BENCHMARK.md / ASSET_POLICY.md / GOVERNANCE.md / adr/
```

- 不搬移现有顶层文档；本框架只新增 `docs/reference/` 与 `docs/design/` 下的体系文件与后续系统文档。
- 不用空目录占位：`systems/` 已在首版系统规格建立时创建；原版资料条目仍在本地查证后按批次创建，并同步 [设计文档索引](README.md) 与 [覆盖矩阵](../reference/kam-remake/coverage.md)。
- 命名：目录与文件名用小写英文 kebab-case（`systems/economy-production.md`）；标题、正文与状态默认简体中文；交叉链接使用相对路径。

## 8. 写作约定

- 文档默认简体中文；代码、标识符与提交 type 用英文（见 [贡献指南](../../CONTRIBUTING.md) 第 4 节）。
- 术语首次出现给英文/来源名；时间用 `YYYY-MM-DD`；数值带单位、口径与来源。
- 一句一条事实或规则；表格列名不省略状态列；引用资料时写清“KMR”而不是“原版”，除非已标注原版继承且带证据。
- **合规红线**：不复制 KaM Remake 的 AGPL-3.0 代码、Wiki 原文或数据，不引入原版素材；详见 [素材政策](../ASSET_POLICY.md)、[贡献指南](../../CONTRIBUTING.md) 第 7 节与 [资料库索引](../reference/README.md)。
- 本框架与现有文档冲突时，以已接受的 ADR、产品约束与维护者确认的结论为准，并应提出修正本文的 Issue。

## 9. 相关文档

- [设计文档索引](README.md) · [系统规格模板](_template-system-spec.md)
- [原版资料库](../reference/README.md) · [资料条目模板](../reference/_template.md) · [覆盖矩阵](../reference/kam-remake/coverage.md) · [快照](../reference/kam-remake/snapshot.md)
- [游戏规则与机制设计（交接整理）](01-game-design.md) · [模组与编辑器](02-modding.md) · [原作参考与查证](03-original-reference.md)
- [ADR-0002 技术基线](../adr/0002-tech-baseline.md) · [ADR-0003 运行时与 AI](../adr/0003-runtime-memory-and-ai.md) · [ADR-0004（Accepted）](../adr/0004-simulation-and-save.md) · [ADR-0005（Accepted）](../adr/0005-content-namespace.md)
