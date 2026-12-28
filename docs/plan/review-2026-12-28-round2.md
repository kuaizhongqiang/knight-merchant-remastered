# docs/plan 计划第二轮审查意见（2026-12-28，Issue 索引版）

> 状态：审查意见（待维护者审阅与拍板，非执行基线） · 日期：2026-12-28
> 关联总索引：[Issue #23](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/23) · 第一轮审查：[review-2026-12-28.md](review-2026-12-28.md)（Issue #21） · 被审查修订：Issue #22 / 提交 `a7bd40f`
> 表达方式：**本轮共发现 25 个独立问题，已按「每个问题一个 Issue」逐条建立 GitHub Issue（#24～#48）**。完整论证、逐行证据、影响、修改建议与验收标准均写在各问题 Issue 正文里；本文给出总体结论、第一轮 R-01～R-20 的闭环复核、全部问题 Issue 索引与落地顺序建议，不替代单问题 Issue。
> 口径声明：本文与各问题 Issue 中的「修改建议」均需维护者拍板后才进入执行基线；本轮不修改任何 Accepted ADR 正文，不直接修改计划正文结论，也不关闭 #21、#22 或任何本轮新建的问题 Issue。

## 1. 审查对象、范围与分支说明

### 1.1 为什么审查对象是 `a7bd40f` 而不是 `origin/main`

第一轮审查（#21）之后，仓库已有人基于 `docs/21-plan-review` 切出 `docs/22-plan-revisions` 并提交 `a7bd40f`（`docs(plan): 按审查意见修订计划、规格与验收口径`，对应 [Issue #22](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/22)），一次性回写了 37 个文件。截至本轮审查开始，Git 实测 `origin/main` 仍停在 `97b7938`，`a7bd40f` **尚未通过 PR 合入 `main`**。

因此，第二轮「再次审查文档」针对的是**现行最新修订稿 `a7bd40f`**，既复核第一轮 R-01～R-20 是否真的修好，也排查这次大改新引入的矛盾。为保证本文引用的文件与行号与审查对象一致，本轮工作分支 `docs/23-plan-review-round2` 从 `docs/22-plan-revisions`（`a7bd40f`）切出（叠放在 #22 之上），而不是从没有修订内容的 `origin/main` 切出。

### 1.2 审查范围与交叉核对依据

- **计划层（`docs/plan/` 全部计划文件）**：[README.md](README.md)、[01-planning-phase.md](01-planning-phase.md)、[02-first-release.md](02-first-release.md)、[03-follow-up.md](03-follow-up.md)、[art-pipeline.md](art-pipeline.md)、[assets-inventory.md](assets-inventory.md)、[open-questions.md](open-questions.md)、[verification-matrix.md](verification-matrix.md)，并参考上一轮 [review-2026-12-28.md](review-2026-12-28.md)。
- **系统规格（`docs/design/systems/` 全部 13 份）**：`simulation-core`、`content-registry`、`map-terrain`、`roads-logistics`、`construction`、`economy-production`、`units-movement`、`population-food`、`military-combat`、`ai-standard`、`versus-mode`、`mission-mode`、`cheat-console`（入口见 [计划总览](README.md)），并核对模板 [_template-system-spec.md](../design/_template-system-spec.md)。
- **上位、治理与资料库文档**：[ROADMAP](../ROADMAP.md)、[GAME_CONCEPT](../GAME_CONCEPT.md)、[ARCHITECTURE](../ARCHITECTURE.md)、[ASSET_POLICY](../ASSET_POLICY.md)、[ART_DIRECTION](../ART_DIRECTION.md)、[UX_CONTROLS](../UX_CONTROLS.md)、[TEST_AND_BENCHMARK](../TEST_AND_BENCHMARK.md)、[ADR-0004](../adr/0004-simulation-and-save.md)、[ADR-0005](../adr/0005-content-namespace.md)、[设计文档体系](../design/00-document-system.md)、[设计索引](../design/README.md)、`01-game-design.md`、`03-original-reference.md`、`04-naming-i18n.md`（均在 `docs/design/`）、[资料库索引](../reference/README.md)、[资料模板](../reference/_template.md)、[覆盖矩阵](../reference/kam-remake/coverage.md)、[原版手册说明](../reference/original-manual.md)、[资产清单说明](../../assets/manifest/README.md)、[贡献指南](../../CONTRIBUTING.md)、[AGENTS](../../AGENTS.md)。
- **门禁与工具链实际文件与远端状态**：[check-repo.mjs](../../scripts/check-repo.mjs)、[check-repo-lib.mjs](../../scripts/check-repo-lib.mjs)、[reference-search.mjs](../../scripts/reference-search.mjs)、[pr-policy.mjs](../../.github/scripts/pr-policy.mjs)、[package.json](../../package.json)、[tsconfig.json](../../tsconfig.json)、`eslint.config.js`、`vitest.config.ts`、[quality.yml](../../.github/workflows/quality.yml)、`repo-check.yml`、`assets.json`、`.gitattributes`，以及 GitHub 实时规则集与已有 Issue/PR 列表。

### 1.3 审查方法与实证核查

除逐行阅读与跨文件对照外，本轮做了以下可复核实测（实测命令与结果见第 5 节）：

1. **结构化脚本扫描**：按标题切分全部 13 份规格的 `§3.1`、`§3.2`、`§12` 小节，精确统计 §3.2 含「已确认」的行数与文件、§12 以全局 `Q-*` 作行键的行数与文件，避免凭印象下结论（结果写进 [#37](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/37)）。
2. **TypeScript 编译器 API + Node 24 子进程双探针**：在临时目录中实测 `tools/*.mjs` 导入带/不带 `.ts` 扩展名的 TS 内部模块在 `tsc` 与 Node 原生执行下的结果，确认「双冲突」真实存在且排除误报（结果写进 [#41](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/41)；探针临时目录测完即删，未污染工作区）。
3. **主动排除误报**：审查中曾怀疑「`tsconfig` 未开 `allowJs` 会导致 TS 测试 import `.mjs` 报类型错误」，经编译器 API 实测确认当前 TS 6.0 能从 `.mjs` 推断导出类型（且现有 `tests/unit/check-repo.test.ts` 就是这么写的），**该猜想被证伪，未列入本轮问题**。
4. **完整门禁实测**：在未改任何文件的状态下跑 `pnpm check` 全绿，再次实证「形式门禁全绿」与「计划无矛盾」是两回事。

## 2. 总体结论

### 2.1 一句话结论

#22 的修订方向大部分是对的，也扎实解决了一批第一轮指出的结构问题；但**不建议按 `a7bd40f` 现状直接把 M0 视为接近「无阻塞退出」，也不建议在 #22 的 PR 中直接关闭各审查问题**——本轮在修订后的文本中又确认了 **25 个独立问题（P0 3 个、P1 17 个、P2 5 个）**，其中一部分是第一轮未清干净的残留，另一部分是修订补丁本身改出来的新矛盾或新工具链断点。这些全部需要通过维护者拍板后逐条（或分批按规则）修复。

### 2.2 问题分布与级别口径

- **P0（3 个，#24～#26）**：逻辑上直接死锁（开关打不开、M3 两个 Issue 无论谁先合 PR 都违反单 PR 可测硬规则）或实质推翻 Accepted ADR 契约却仍走 Proposed 提案退出口径。不解决就不能按字面计划执行。
- **P1（17 个，#27～#43）**：跨文件状态/阻塞失同步、未拍板审查建议被升格为「维护者已确认」、核心玩法链路（修路、金币链拓扑、食堂供餐、预置工人饱食）断裂、S1/S4a 层间成环、重复 ID 登记、P-1 漏项，以及 ESLint 白名单、`.mjs` 导 TS、CI LFS、资产 `planned` 过滤等工程承诺不可执行。对应里程碑动工前必须修正。
- **P2（5 个，#44～#48）**：测试基线时点与 spec 冲突、上游残留旧草案句、黄金场景哈希跨里程碑漂移治理规则缺失、资料模板未适配 ORIG、M8 发布门禁漏挂 M6。宜在本轮文档修订批次或对应里程碑启动前一并收口。

### 2.3 这批问题的五个共性根因（供维护者从流程上根治）

1. **「审查意见建议」被当成「维护者拍板结论」回写**：`open-questions.md` 的 Q-18～Q-21 以「按审查意见 R-xx 采用/默认」标「已解决」；13 份规格中有 **10 份规格的 §3.1 共 17 条**以「审查修订」或「草案待……」字样写入「已确认（维护者）」小节（例如 [construction.md](../design/systems/construction.md) 第 30–31 行、[units-movement.md](../design/systems/units-movement.md) 第 29–30 行、[simulation-core.md](../design/systems/simulation-core.md) 第 34、36 行）。审查文档本身是非执行基线，回写时必须有维护者的确认动作（或在 #22 PR 评审中明确逐条确认），否则「决策冻结」只是字面冻结。
2. **定点打补丁、缺少全引用面同步**：修订改了 A 处状态，没改引用 A 的 B、C、D 处。典型如 Q-18/Q-19 在 `open-questions.md` 改了已解决，看板 5 处、`01-planning-phase.md` 2 处、`02-first-release.md` 当前阻塞 1 处仍列阻塞；作弊开关在 `simulation-core.md` 第 36 行写了新口径，第 35 行和 `ARCHITECTURE.md` 第 73 行还留着旧口径；`M2-02` 写了「骨架」，后续 Issue 仍写「增量登记/追加」同名条目。
3. **用「拆层改名 / 声明前置」代替拓扑与状态闭环验证**：把 S4 拆成 S4a/S4b 后，`S1` 的内容/验收里仍包含由 `S4a`/`M4-04` 才实现的拥堵与窄路效率，`S4a` 却前置 `S1`，环还在；把搬运/建筑工塞进 `M3-06` 后，没有同步梳理 `M3-04` 与 `M3-06` 之间的测试产物依赖，造成 Issue 级死锁。
4. **新补的玩法链只补了「端点名词」，中间物理/状态环节没有建模**：知道缺搬运工就加了搬运工、知道缺金币来源就写了金矿链、知道缺兵源就写了兵营训练，但「修路怎么发生」「面包怎么进食堂」「金币产出后是入账还是被搬走」「开局预置工人吃不吃饭、搬运工自己饿了怎么办」这些中间状态转换没有跟着补齐，导致链的头尾看似连上、中间是断的。
5. **计划中的自动化与 CI 承诺没有先用最小样例验证可行性**：`.mjs` 直导 TS 在 Node 24 与 `tsc` bundler 下的双冲突、ESLint 内置规则不支持白名单依赖、CI checkout 默认不拉 Git LFS、M0-05 新增独立 script 不会自动进入 `pnpm check`——这四类问题只要写计划时花几分钟跑个最小样例就能提前避免。

## 3. 第一轮 R-01～R-20 逐项闭环复核

> 评级口径：
> - **已闭环**：原文指出的问题在现行文档中已消除，且未发现同主题的新冲突；
> - **基本闭环**：核心问题已改到位，仅有少量附带残留（已映射到对应 R2 编号）；
> - **部分闭环 / 改出新问题**：旧问题只改了一部分，或修复手段本身引入了同级/更严重的新矛盾（已开对应 R2 Issue）。

| 第一轮编号 | 第一轮主题（摘要） | 本轮复核结论 | 现行证据与残留对应 R2 Issue |
| --- | --- | --- | --- |
| R-01 | 把 `check:repo`/`pnpm check` 当语义验收 | 基本闭环 | [01-planning-phase.md](01-planning-phase.md) 第 66、74 行与 [README](README.md) 第 57 行已明确 `check:repo` 只查形式、改人工退出对照表；但新增的机检兜底 M0-05 有顺序/接线/误报问题 → R2-14（#37）、R2-15（#38） |
| R-02 | D-03 原版搬用与偏离草案无优先级 | 基本闭环 | `01-planning-phase.md` §2.1（第 27–33 行）已分特批偏离/数值回退/原创参数三类，`02-first-release.md` 第 28 行声明数字为快照；残留 Q-03 引用错指本文件 §2.1（R2-06，#29）、降级提前生效（R2-05，#28）、修路成本未入优先级（R2-09，#32） |
| R-03 | 原版核验无执行人、无 ORIG 编号锚点与兜底 | 基本闭环 | `01-planning-phase.md` §3.1（第 39–51 行）与 `docs/reference/README.md` §4 已补执行主体、证据形式、`ORIG-*` 编号与独立目录、降级矩阵；`reference-search.mjs` 实测支持 `.reference/manual/`，本机 PDF 抽取依赖可用；残留降级时点与状态（R2-05，#28）、Q-18 自证已解决（R2-04，#27）、资料模板未适配 ORIG（R2-24，#47） |
| R-04 | 施工依赖搬运/移动成环，建筑工无落点 | 部分闭环 / 改出新问题 | 搬运与建筑工最小任务已在 M3-06 建立（`02-first-release.md` 第 84 行），解决「建筑工无工作包」；但改出 M3-04↔M3-06 双向依赖（R2-03，#26）与 S1↔S4a 循环及窄路/拥堵错位（R2-08，#31） |
| R-05 | 缺玩家/AI 阵营 `hand` 归属模型 | 基本闭环 | `HandId` 已进入 M1-01 契约、M1-05 存档、库存/解锁/招募/作弊/AI/对战各规格；但未经维护者拍板就进 §3.1、M0-02 仍写「如确认需入契约」（R2-04，#27），开关权限与残留命令（R2-01，#24） |
| R-06 | 采集、金币来源、兵源转化缺落点，迷雾硬清零 | 部分闭环 | M4-06 采集、M4-01/06 金矿、M5-01/03 兵营训练已有工作包，迷雾不再要求原版事实清零；但金币链拓扑与货币接口矛盾（R2-10，#33）、食堂供餐链断裂且 S3 越界验收吃饭（R2-12，#35）、预置工人饱食漏洞（R2-13，#36）、迷雾降级未拍板先写 §3.1（R2-05，#28） |
| R-07 | B1 写「无决策阻塞」但 Q-17 细则待定 | 部分闭环 / 改出新问题 | B1 已改列 Q-17a，Q-17 拆分为 Q-17a/Q-17b 结构合理；但 Q-17a 新开关口径产生自举死锁与校验时机矛盾（R2-01，#24）并改写 ADR-0004 第 13 条（R2-02，#25），看板阻塞列同步失真（R2-06，#29） |
| R-08 | M6 前置漏 M4、M7 多写 M6、关键路径不含 M6、M0-03 并行矛盾 | 基本闭环 | `02-first-release.md` 第 19、20、154 行已把 M6 前置改为 M2/M3/M4、M7 前置改为 M5 并注明 M6 并行、M0-03 明确在 M1 前完成；附带 M8 前置未挂 M6（R2-25，#48） |
| R-09 | M0-02 直接增补 Accepted ADR；ADR-0005 字符集冲突 | 部分闭环 | M0-02 与 README 纪律已明确不修改 Accepted ADR 正文；Q-19 给了正则优先方向但按审查意见直接标已解决（R2-04，#27）且 M0-02 仍留「字符集冲突写新 ADR」旧句（R2-06，#29）；更严重的是开关语义以「澄清」之名改 ADR 第 13 条（R2-02，#25） |
| R-10 | `tools` 越界、ESLint 漏 React/PixiJS、`App.tsx` 无人迁移、UI 文件名违规 | 部分闭环 | M1-01 已补 `render`+PixiJS、`ui`+React 与 `app` 组合根，M2-05 已安排迁移 `src/App.tsx` 与清理硬编码，UI 文件名改为 kebab-case，`tools` 立了 Q-22；但 Q-22 未拍板且看板 B1 漏列（R2-06，#29），ESLint 白名单实现与 `core` 纯度机检缺失（R2-17，#40）、`.mjs` 导 TS 双冲突（R2-18，#41） |
| R-11 | 本地化排在 M8-04 晚于 UI、键位待定 | 基本闭环 | 最小文案表与无硬编码检查前移到 M2-05（第 70 行），初始键位与缩放初值已定并前移；残留 `04-naming-i18n` 键命名已确认/待定冲突与 `UX_CONTROLS` 旧句（R2-22，#45）、看板 B3 漏列 Q-15a（R2-06，#29） |
| R-12 | e2e 早于 Playwright 接入、CI 不跑 e2e、视觉阈值无前置 | 基本闭环 | M2-00 统一前置 Playwright 并写明 CI 安装 Chromium、接入 `pnpm check`；残留 CI checkout 未开 LFS（R2-19，#42）与 M2-04 提前建截图基线冲突 Q-15b（R2-21，#44） |
| R-13 | Electron 无编译/tsconfig、Ubuntu CI 跑不了 Windows 包、名称复核太晚 | 已闭环 | M8-05（第 149 行）已补主进程/preload 独立编译与 `tsconfig` 覆盖、拆分 Ubuntu Web `vite preview` 与 `windows-latest` Windows 包冒烟；M0-03 前移名称初步检索、M8-05 终检 |
| R-14 | 占位资产校验排 M8 太晚、状态三套枚举、纯色占位无豁免 | 基本闭环 | `validate-assets.mjs` 基础校验已前移到 M2-00（第 65 行），纯色几何占位 `source_path` 豁免分层源文件已写入 `art-pipeline.md` 第 14 行与 `assets-inventory.md` 第 37 行；残留 `planned` 映射一值三义与发布过滤无落点（R2-20，#43） |
| R-15 | 覆盖矩阵目标路径错、P-1 只做第 1–4 项 | 基本闭环 | 覆盖矩阵第 1–10 项目标链接已对齐真实规格与 `UX_CONTROLS.md`，第 11–13 项用反引号标 P2 后续；P-1 扩到第 1–7、9 项，但漏第 8 项任务与第 10 项界面，且 ROADMAP 第 145 行仍写「P0 资料条目」（R2-16，#39） |
| R-16 | Accepted ADR 条款标草案、同 Q 状态相反、上游旧草案句 | 部分闭环 / 改出新问题 | 设计索引已标 ADR-0004/0005 Accepted，部分条款归位；但又出现 `simulation-core` §3.1 与 `cheat-console` §3.2 对同一开关规则状态相反（R2-02，#25）、`population-food` §3.1 与 §3.2 重复同规则（R2-14，#37）、`03-original-reference`/`04-naming-i18n`/`UX_CONTROLS` 残留旧句未清（R2-22，#45） |
| R-17 | 验收矩阵把 `quality` 当远端必需、证据写下界 | 已闭环 | `verification-matrix.md` 第 12–14 行已区分远端必需（`repo-check`/`issue-link`）与 CI 质量门禁 `quality`；第 53–54 行实测值（100 文件/98 文本文件/1315 链接、2 测试文件/14 用例）与本轮在 `a7bd40f` 上复跑结果**完全一致** |
| R-18 | 自定四态+日期/PR，各表自由文本状态、D 表串列 | 部分闭环 | 看板已补「更新日期」「关联 PR/Issue」列且当前状态列合规用四态；但 `open-questions.md` 状态列全是自由长句、「已降级」声明后零使用（R2-05，#28），`roads-logistics.md` §3.2 状态列串入「搬运量已确认」（R2-14，#37） |
| R-19 | 规格「12 份/13 份」混用、设计索引未标 ADR 接受 | 已闭环 | 计划、路线图、看板、设计索引均统一为 13 份系统规格（目录实测恰为 13 份 `.md`），`docs/design/README.md` 与 ROADMAP 已标 ADR-0004/0005 Accepted |
| R-20 | 同一文件多里程碑新建、ID 校验拆断、缓存/预留接口重叠 | 部分闭环 | 文件级归属（地图/任务文件归 M2-02 新建）、ID 校验函数（归 M1-01）、预留共享类型（`contracts/reservations.ts`）、`connectivity.ts` 唯一权威模块都已写明唯一来源；但文件内部的建筑/配方**条目**在骨架与后续「增量登记」中重叠、兵营三次登记（R2-11，#34） |

**复核统计**：20 项中，**已闭环 3 项**（R-13、R-17、R-19），**基本闭环 9 项**（R-01、R-02、R-03、R-05、R-08、R-11、R-12、R-14、R-15），**部分闭环或改出新问题 8 项**（R-04、R-06、R-07、R-09、R-10、R-16、R-18、R-20）。没有任何证据表明 #22 是敷衍应付——文件级防重、远端门禁事实核对、Electron/CI/名称前移这些难改的地方改得很扎实；问题主要集中在**跨文档引用同步、状态确认权限边界、以及新补链路的中间状态转换**。

## 4. 本轮问题 Issue 总索引（每个问题一个 Issue）

> 以下 25 个 GitHub Issue 就是本轮审查意见的正式载体；每条 Issue 正文内含：级别与类型、问题描述、精确到文件与行号的证据（基于 `a7bd40f`）、影响、供维护者拍板的修改建议、可勾选验收标准、范围之外与关联。

### 4.1 P0 阻塞级（3 个）

| 编号 | GitHub Issue | 类型 | 一句话结论 |
| --- | --- | --- | --- |
| R2-01 | [#24](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/24) | 逻辑死锁 / 事实矛盾 | 作弊开关切换命令自身带可作弊标记，按「关闭时拒绝可作弊命令」导致开关永远打不开；校验在入队还是 tick 执行前不一致，残留队列命令被推给 M6 的 Q-17b |
| R2-02 | [#25](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/25) | 事实矛盾 / 治理冲突 | 「只有可作弊命令在开关开启时放行」删掉并改写了 ADR-0004 第 13 条「可作弊标记 或 作弊模式已启用」分支；同规则在 `simulation-core` 是 §3.1 已确认、在 `cheat-console` 是 §3.2 草案；上游留旧句，M0 退出只需 Proposed ADR |
| R2-03 | [#26](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/26) | 依赖死锁 / 治理冲突 | M3-04 依赖 M3-06 搬运/建筑工，M3-06 的 `builder-task` 施工推进测试又依赖 M3-04 施工系统；`tests/golden/construction.test.ts` 归属断档，违反单 PR 独立可测与 CI 全绿硬规则 |

### 4.2 P1 高优先级（17 个）

| 编号 | GitHub Issue | 类型 | 一句话结论 |
| --- | --- | --- | --- |
| R2-04 | [#27](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/27) | 状态越权 / 事实矛盾 | Q-18～Q-21 以「按审查意见采用/默认」直接标已解决，多份规格把自述「草案待锁定」或「审查修订」条款放进 §3.1 已确认（维护者） |
| R2-05 | [#28](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/28) | 事实矛盾 / 状态口径混乱 | 降级矩阵写「M0 截止查不到才回退」却提前生效；迷雾「首版不做」写进 §3.1 但未进 ROADMAP/GAME_CONCEPT 不做清单、拍板框未勾；「已降级」状态零使用、三套状态词表并存 |
| R2-06 | [#29](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/29) | 状态同步失效 | Q-18/Q-19 已解决仍在看板与计划 7+ 处列阻塞；B1 漏列 Q-22（阻塞 M1-06），B3 写「无」漏列 Q-15a（阻塞 M2-05）；Q-03 错引 §2.1、Q-22 链接错文件 |
| R2-07 | [#30](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/30) | 责任归属断档 | `CON-Q1`（阻塞 M3-04 测试断言）、`MOV-Q1`（阻塞 M3-06 初始人口）等局部 Q 为「待定」却无关闭工作包；P-4 对应层漏 S2/S4a 且 M0 未明确认领 P-4 |
| R2-08 | [#31](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/31) | 依赖环 / 归属错位 | S1 内容与验收含窄路降效与侧身拥堵但前置仅 B1–B3，S4a 前置 S1 又含每格 1 单位与侧身；`crowd.ts` 与窄路降效实际在 M4-04 才实现，S1 在 M3 无法关闭 |
| R2-09 | [#32](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/32) | 链路缺口 | 支柱 1 要求工人修路且有「施工中」道路资产/拼接，核心流程与 M3-02 却下一 tick 直接成路；无修路任务类型、施工状态、材料成本，核验清单也未列修路规则 |
| R2-10 | [#33](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/33) | 规则链路冲突 | 金币链拓扑同时存在「金矿→金币」与「金矿→铸币→金币」；金币放进 `goods.ts` 又是独立货币；「入金币账户→搬运工取走」逻辑不通；资产建筑清单未同步 |
| R2-11 | [#34](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/34) | 数据注册冲突 | M2-02 骨架已列仓库/学堂/食堂/兵营与多个配方，后续 M3-03/M4-01/M5-01/M5-03 又「增量登记/追加」同 ID 条目（兵营三次登记），撞重复 ID 报错规则 |
| R2-12 | [#35](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/35) | 链路缺口 / 验收错位 | 食堂无库存与补货物流模型，「缺食物停工」与「平民去食堂」断裂且 `M4-01 stall-reason` 不含缺食物；S3 规格黄金场景要求 M4 验证 M5-02 才有的「工人吃饭」 |
| R2-13 | [#36](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/36) | 规则边界缺口 | 吃饭规则字面只限「经金币招募产生后」，开局预置搬运工/建筑工是否吃饭/饿死未定义；搬运工本人低于 1/3 饱食时中断任务/货物处置状态机缺失 |
| R2-14 | [#37](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/37) | 规范与机检冲突 | 12 份规格 22 行 §12 直接用全局 Q 编号自写状态、模板带头写 `Q-01`；局部 `D-xx` 与全局 `D-01～05` 重名（D-03 三义）；§3.2 状态列含「已确认」4 处，导致 M0-05 字面规则必误报 |
| R2-15 | [#38](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/38) | 门禁链路失效 | M0-05 排在 M0-04 退出核对之后、退出标准写「如落地则通过」可选；只新建独立 script 未接入 `check:repo`/`pnpm check`/CI；「四态校验」未排除专用状态集表格 |
| R2-16 | [#39](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/39) | 范围与命名错位 | P-1 覆盖 1–7、9 漏了第 8 项任务与脚本（有 KMR 资料却不能套「无可用资料」豁免）与第 10 项界面；ROADMAP「P0 资料条目」口径不一；P-4「M1 最小数值表」撞里程碑 M1 |
| R2-17 | [#40](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/40) | 工程约束不可执行 | ESLint 白名单依赖无插件/本地规则方案（内置只有黑名单）；`core` 禁 DOM/时钟/`Math.random` 因 `lib: DOM` 与 `globals.browser` 畅通无阻；`playwright.config.ts` 拖到 M8-05 才入 `tsconfig` |
| R2-18 | [#41](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/41) | 工具链不可执行（实测） | `tools/*.mjs` 直导 TS 源码：源码写 `.ts` 后缀时 Node 能跑但 `tsc` 报 TS5097，不写后缀时 `tsc` 过但 Node 报 `ERR_MODULE_NOT_FOUND`；计划无 loader/编译产物方案（涉 M1-06、M2-01、M4-05） |
| R2-19 | [#42](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/42) | CI/LFS 链路缺口 | 所有 png/音频/字体走 LFS，但 `quality.yml` 等 `checkout@v4` 未设 `lfs: true`（默认不拉 LFS），M2-00/M8-05 改 CI 也没补，截图基线与发布包将拿到 LFS 指针文本 |
| R2-20 | [#43](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/43) | 状态与打包链路矛盾 | 资产 `计划/占位/样张` 三阶段全映射为 `planned` 且「未入库计划」与第 5 行「实际入库才登记」矛盾、与 M2-00 文件存在校验冲突；「发布只打包 `approved`」无任何脚本/构建过滤落点 |

### 4.3 P2 中优先级（5 个）

| 编号 | GitHub Issue | 类型 | 一句话结论 |
| --- | --- | --- | --- |
| R2-21 | [#44](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/44) | 测试口径矛盾 | M2-04 要求建「占位场景截图基线」，与 Q-15b 和测试基线「M8-02 才定阈值与基线管理、当前不预设阈值」冲突；`render-smoke` 与 M8-02 `visual.spec` 职责重叠 |
| R2-22 | [#45](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/45) | 旧草案残留 | `03-original-reference.md` 第 11–13 行招募/食堂/送粮仍写「待确认」；`04-naming-i18n.md` 饱食度仍「未定/草案」、键命名「已确认 snake_case（点号示例）」与 Q-15a 冲突；`UX_CONTROLS.md` 键位仍「待定」 |
| R2-23 | [#46](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/46) | 风险建议 | 黄金场景固定哈希无「系统子集隔离」约定与「预期哈希更新审批」规则，M5 加饥饿与 M7 加模式字段后前期场景恐成片变红诱发盲刷基线；M7-01 重开哈希表述歧义 |
| R2-24 | [#47](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/47) | 模板脱节 | `docs/reference/_template.md` 仍是纯 KMR 模板（`KMR-XXX-001`、KMR commit 快照、KMR A/B/C 等级），承载不了新增的 `ORIG-*` 一手/实机条目及手册版本/页码绑定信息 |
| R2-25 | [#48](https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/48) | 里程碑依赖缺口 | M6 声明「不阻塞 M7」，而 M8 前置只写 M7、关键路径不含 M6，W-REL 也不含修改器验收——官方修改器作为首版已确认功能可能在未完成时漏入发布 |

## 5. 本轮审查过程中实际运行的核查与结果

以下命令均在 `F:\Project\knight-merchant-remastered` 实际执行（不是引用文档声称）：

1. **基线与分支核对**：`git status --short --branch`（开始时工作区干净，位于 `docs/22-plan-revisions`，HEAD 为 `a7bd40f`）；`git fetch origin main` 后确认 `main` 与 `origin/main` 均为 `97b7938`。
2. **远端规则集与 Issue/PR 实时查询**：
   - `gh api repos/kuaizhongqiang/knight-merchant-remastered/rules/branches/main` 查询 `required_status_checks` → 实测仍只有 `repo-check` 与 `issue-link`（与修订后的 `verification-matrix.md`、`AGENTS.md` 一致）；
   - `gh label list` → 本仓库标签为 GitHub 默认集（含 `documentation`、`bug` 等），无自定义 `P0`/`priority` 标签，故本轮所有问题 Issue 统一挂 `documentation` 标签，级别写在标题前缀与正文首行；
   - `gh issue list --state all --limit 100` → 建单前已有最新 Issue 为 #22，#21、#22 均打开；无已存在的第二轮问题单，无重复建单。
3. **未改文件状态下在 `a7bd40f` 跑完整 `pnpm check`**（2026-12-28）：
   - `check:repo`：通过（`检查 100 个文件，其中 98 个文本文件；校验 1315 个本地链接`）；
   - `eslint .`、`prettier --check .`、`tsc --noEmit`：全部通过；
   - `vitest run`：2 个测试文件、14 个用例全部通过；
   - `tsc --noEmit && vite build`：构建通过。
   - **结论**：带着上述 25 个问题（包括 3 个 P0），`pnpm check` 依然全绿——再次印证计划把语义正确性寄托在 `pnpm check` 全绿上是无效的（M0 主口径已改正这一点，但 M0-05 自动兜底尚未真正接通，见 #38）。
4. **§3.1/§3.2/§12 小节脚本扫描**：对 `docs/design/systems/` 下 13 个 `.md` 文件按标题切分小节统计：
   - §3.2 含「已确认」的 `| D-` 行 = **4 行**（`population-food.md` 3 行、`roads-logistics.md` 1 行）；
   - §12 以 `| Q-数字` 开头的行 = **22 行，分布在 12 个文件中**（13 份里仅 `versus-mode.md` 未用全局 Q 编号作行键）。
5. **`tools/*.mjs` 导入 TS 双探针（Node v24.19.0 + TypeScript 6.0.3）**：临时目录 `.tmp-probe-round2/` 中放置 `.mjs` 入口与两级 `.ts` 文件（内层相对 import 分别带/不带 `.ts`），外层用项目 `tsconfig.json` 跑 `ts.createProgram`：
   - 内层写 `./prng.ts`：`tsc` 报 `TS5097`（`allowImportingTsExtensions` 未启用），`node` 运行 `.mjs` 成功输出 `20`；
   - 内层写 `./prng`：`tsc` 无错误通过，`node` 运行 `.mjs` 报 `ERR_MODULE_NOT_FOUND`；
   - 探针目录已删除，`git status --short` 确认工作区无残留。

## 6. 建议的处理与合并顺序（供维护者决策）

### 6.1 先处理仓库当前未合并的两个工作分支

当前本地有两个未推送、未合并到 `main` 的分支栈：`docs/21-plan-review`（`97cd10d`，对应 #21）和 `docs/22-plan-revisions`（`a7bd40f`，基于前者，对应 #22），本轮审查分支 `docs/23-plan-review-round2` 叠放在 `docs/22-plan-revisions` 之上。

- **先合 #22（以及它包含的 #21 基线）**：因为本轮 25 个问题 Issue 的行号证据全部基于 `a7bd40f`，把 #21/#22 按正常 PR + Squash 流程合入 `main`（或按维护者决定怎么处理这条栈），能让后续问题修复都在统一的新基线上进行。若 #22 暂不合并就想直接修本轮问题，需特别注意目标分支与行号基准。
- 按 `AGENTS.md` 硬规则：**未经你明确授权，我不会执行 `git push`、创建 PR、合并 PR 或 `--admin` 操作**。本轮只创建了 GitHub Issue（这是你明确要求的）并在本地工作分支提交审查文档。

### 6.2 「每个问题一个 Issue」与 PR 门禁的协调

本仓库的 `pr-policy.mjs` 与规则集有几个会直接影响这 25 个 Issue 落地方式的硬约束（我已读过脚本原文）：

1. **每个 PR 必须含关闭关键字且关联真实打开的 Issue**：`Closes #N` / `Fixes #N` / `Resolves #N`；只写 `Refs #N` 或纯链接不合格。`pr-policy.mjs` 允许一个 PR 含多个关闭关键字，但**上限是 10 个 Issue**（超过直接失败）。
2. **关单误伤风险**：如果用「审查文档汇总 PR」去关闭问题，PR 正文里写 `Closes #24` 等会把还没修的问题自动关掉！因此：
   - 承载本文档的 PR 正文**只写 `Closes #23`**（#23 是审查与索引跟踪单，它随审查文档合入而关闭是合理的）；
   - #24～#48 这 25 个问题 Issue **必须保持打开**，直到各自的问题真正被修复；在 PR 正文和评论里引用它们时，用纯 `#24` 或 `Refs #24`，**不要写 `Closes #24`**（`pr-policy.mjs` 会扫描全文的 `close/fix/resolve` 词根，不区分你是否只想引用）。
3. **强烈不建议一口气开 25 个并行 PR 各修一个 Issue**：这 25 个问题绝大多数修改的是**同一小撮文件**（`docs/plan/README.md`、`01-planning-phase.md`、`02-first-release.md`、`open-questions.md` 和几份系统规格）。而本仓库规则集强制「分支最新（strict up-to-date）+ Squash 合并 + 线性历史」，25 个并行 PR 会陷入反复 `update-branch`、重跑 CI、互相冲突破解的合并地狱。

**推荐的落地节奏**（维护者拍板一个问题的方案后，把已拍板的问题成批串行落地，但每个 Issue 独立验收）：

- **第 0 步（前置拍板，不写代码）**：维护者先对 P0 三项（#24、#25、#26）和「拍板来源」争议项（#27 中 Q-18～Q-21 及 HandId 契约、#28 中迷雾不做取舍）给出明确裁决（直接在对应 Issue 评论里回复决定即可，这也正好补齐了 #27 所要求的「维护者拍板链接」证据！）。
- **第 1 批（一次文档修订 PR，关闭对应已拍板问题）**：集中处理「作弊开关语义与 ADR-0004 对齐」（#24、#25）+「状态来源与降级同步」（#27、#28）+「看板与局部阻塞同步」（#29、#30）。这几条高度交织、共同决定 M0 能否退出，建议由维护者拍板后在 **1～2 个连续串行 PR** 中一起改完（PR 正文用 `Closes #...` 关联本批实际修完的 Issue，单 PR 关闭数控制在 ≤10）。若要严格保持「一个 Issue 一个 PR」，那就**串行逐个提 PR**，前一个合入并同步最新 `main` 后再提下一个。
- **第 2 批（依赖与玩法链路口径）**：处理 #26（M3 内部串行拓扑）、#31（S1/S4a）、#32（修路）、#33（金币链）、#34（重复登记）、#35/#36（食物与预置工人）与 #39（P-1/P-4）——全部只改计划与规格文本，不依赖代码实现，同样适合在拍板后集中 1～2 个串行 PR 修完。
- **第 3 批（机检与工具链口径）**：处理 #37（编号与状态列格式）、#38（M0-05 顺序与接线）、#40（ESLint 方案）、#41（`tools/` TS 执行方案）。注意：#40、#41 涉及将来代码里程碑 `package.json`/ESLint 配置方案的选择，在 M0 阶段先改计划写清选型即可，真正改配置代码按各里程碑 Issue 执行。
- **第 4 批（P2 收口）**：#42（CI LFS 计划补写，或随 M2-00 计划修订一并改）、#43（资产 `planned` 与过滤机制，宜在 M2-00 前定）、#44～#48 一并收口。其中 #43、#42 影响 M2-00，建议在 M2 启动前完成。

## 7. 值得保留和肯定的做法（修订中做得好的部分）

为了不让后续修改把已经改对的东西又改回去，明确记录以下应保留的做法：

1. **明确区分形式门禁与语义评审**（`README.md` 第 57 行、`01-planning-phase.md` 第 66 行、M0 各工作包）：写清了 `check:repo` 的能力边界，不再拿链接检查冒充语义正确。
2. **D-03 三分类优先级框架**（`01-planning-phase.md` §2.1）：特批偏离（4 向阶梯路）/ 数值类原版核验优先 / 原创设计参数的分类骨架非常清楚，只需把修路成本、采集参数等遗漏项归位，不必推翻框架。
3. **`ORIG-*` 与 `KMR-*` 物理隔离与证据版权边界**：`docs/reference/original/` 独立目录、原创文字与自绘记录表入库而不入游戏截图、手册只本地缓存，版权红线守得住；`reference-search.mjs` 本来就支持检索 `.reference/manual/`。
4. **文件级与契约级唯一归属声明**：地图/任务文件唯一新建归 M2-02、ID 校验函数唯一归 M1-01、预留类型放 `contracts/reservations.ts`、`connectivity.ts` 作为唯一权威模块——这套「唯一新建归属」写法很好，只需推广到文件内部的条目 ID 粒度（解决 #34）。
5. **Playwright 前移 M2-00 并同步 CI 与 `pnpm check` 顺序**：接入位置与验收思路清楚（只需补上 LFS 配置与统一截图基线时点）。
6. **远端必需检查表述准确、实测记录真实**：`verification-matrix.md` 准确区分了 `repo-check`/`issue-link` 与 `quality`，§5 实测数字经本轮复跑验证准确无误；Electron 编译、`windows-latest` 冒烟分离与名称商标初检前移（R-13）也做得很完整。

## 相关文档

- [第一轮审查意见（2026-12-28）](review-2026-12-28.md) · [计划总览](README.md) · [策划阶段清单](01-planning-phase.md) · [首版工作包](02-first-release.md)
- [开放问题清单](open-questions.md) · [验收矩阵](verification-matrix.md) · [路线图](../ROADMAP.md) · [设计文档体系](../design/00-document-system.md)
