# 首版开发里程碑方案与逐层工作包

> 状态：实时跟踪 · 版本：v0.4 · 更新：2026-12-28
> 关联：Issue `#19`、Issue `#22`、Issue `#49` · 阶段：首版开发 · 权威依据：[路线图](../ROADMAP.md)、[架构](../ARCHITECTURE.md)、[计划总览](README.md)
> 说明：本文把首版开发拆为 **M0–M8 九个里程碑**，每个里程碑列出 Issue 级方案（要完成的脚本/函数、测试、达成目的）。远端 GitHub Milestone 与 Issue 按本表创建后再回填真实编号；本文只定义方案，不创建远端对象。
> 更新规则：每个 Issue 完成或阻塞时同步状态、关联 Issue/PR 与证据；脚本路径与函数名是计划命名，实现时如调整须在同一 PR 同步本表。
> 修订记录（2026-12-28，第二轮审查 `#23` / 跟踪 Issue `#49`）：本轮按维护者确认的工程/范围口径修订工作包与验收（M3 单向顺序、S1/S4a/S4b 归属、M2-02 最小内容集、M2-04 仅冒烟、资产状态与发布过滤、M0-05 顺序与接线、M8 发布前置 M6 等）；**作弊开关、战争迷雾、修路模型、金币链、饱食适用对象与食堂供餐等规则类问题统一记入 [开放问题](open-questions.md) 待后续拍板，本文不把它们写成已确认结论**。

## 0. 里程碑总览与约定

| 里程碑 | 对应层 | 目标 | 完成标志 | 前置 |
| --- | --- | --- | --- | --- |
| M0 策划收口 | 策划阶段 | 数值核验与降级、规格与美术清单定稿 | 策划退出标准全部满足（人工退出对照表） | — |
| M1 工程与权威模拟底座 | B0/B1 | 可确定性运行的模拟核心与存档 | 同输入同哈希；存读档继续一致 | M0 |
| M2 内容与表现底座 | B2/B3 | 内容注册表、地图与等距渲染/HUD | 内容经注册表校验；1080p 可操作 | M1 |
| M3 地形、道路与建造 | S1/S2（含 S4a 基础） | 路网连通、建筑入口、基础单位/搬运/建筑工与施工状态机 | 断路可辨、施工守恒、原因可读 | M2 |
| M4 生产与物流 | S3/S4b | 采集、生产链、搬运工、拥堵与运输（金币链按 Q-20 拍板） | 无瞬移/负库存；性能达标 | M3 |
| M5 人口与军事 | S5/S6 | 招募、饱食、军备与战斗（兵源转化按 Q-21 拍板） | 缺食饿死可测；战斗固定种子可回放 | M4 |
| M6 官方修改器页面 | 横向：B1/B3/S2/S3 | 可作弊通道与修改器页面 | 仓库增减/锁定、1 tick 完成生产建造 | M2、M3、M4（M6-03 依赖 M4-01） |
| M7 对战与任务模式 | P | 标准 AI 对战与 1 个任务 | AI 有胜机；任务可通关无软锁 | M5（M6 并行，不阻塞 M7） |
| M8 美术量产与发布 | W-ART/W-REL | 正式资产、设置、打包与发布验收 | Web 与 Windows 跑通两种形式，且 M6 官方修改器页面全部验收通过 | M5、M7（M8-05 发布验收另要求 M6 全部验收通过；M8-01～M8-04 可与 M6 收尾并行） |

约定：

- 脚本路径遵循 [架构](../ARCHITECTURE.md) 的模块边界（`contracts` / `core` / `content` / `render` / `ui` / `app` / `tools`）；禁止跨层反向依赖。`tools/` 基准脚本若需直接驱动 `core`，先按 M1-06 完成 Q-22 的 ADR 修订，不直接越界。
- **工具链 TS 执行方案（2026-12-28 维护者确认，Issue `#49`）**：`tsconfig.json` 开启 `allowImportingTsExtensions` 与 `erasableSyntaxOnly`（项目已 `noEmit: true`）；`src/` 内相对导入与 `tools/*.mjs` 引用 TS 源码统一写 `.ts` 后缀，禁用 `enum`、参数属性等不可擦除语法；Node 24 原生类型擦除直接执行 `tools/*.mjs`，不引入额外 TS 运行器。该方案不改变 `tools` 的依赖方向，依赖边界仍按 Q-22 拍板。
- 文件产出约定：每个文件只在一个 Issue 首次新建；后续里程碑只做「增量修改/补全既有条目」，不得重复登记同 ID 条目。
- **内容条目首次登记归属**（2026-12-28 维护者确认，Issue `#49`）：M2-02 只建最小基础集（`goods.ts`/`recipes.ts`/`units.ts` 空注册表骨架；`buildings.ts` 只登记地图初始仓库 `base:warehouse`；`terrain.ts` 最小地形族；地图/任务纯数据骨架）。M3-03 只补全 `base:warehouse` 的占地/入口/解锁字段，不新增建筑条目；M3-06 首次登记预置角色单位 `base:carrier`/`base:builder`；M4-01 首次登记非金币生产链货物与配方及加工建筑（如 `base:sawmill`/`base:mill`/`base:bakery`，具体 ID 由 P-4 锁定），并定义采集链所需原料货物 ID 但不重复登记采集建筑；M4-06 只首次登记采集建筑与资源点映射，不新增 `goods.ts`/`recipes.ts` 中 M4-01 已登记的 ID（金币/铸币链条目待 Q-20 拍板后再分配唯一首次登记归属，未拍板前不登记）；M5-01 首次登记 `base:school`/`base:canteen` 与 `base:civilian`；M5-03 首次登记 `base:barracks`、军备货物/配方与基础兵种。兵营只在 M5-03 登记一次，学堂/食堂只在 M5-01 登记一次。
- 测试分四类：单元（`tests/unit/`）、黄金场景（`tests/golden/`）、浏览器（`tests/e2e/`）、不变量与基准（随单元或 `tools/` 报告）；每完成一个 Issue 即在 [验收矩阵](verification-matrix.md) 登记证据。黄金场景按 [测试与基准基线](../TEST_AND_BENCHMARK.md) §2 显式声明启用的系统子集与内容快照；预期哈希变更须附首个偏离 tick/原因与评审确认。
- 所有数值以系统规格与 [游戏规则草案](../design/01-game-design.md) 的“已确认（待实机/试玩验证）”口径为准，不在实现中另造数值；工作包正文中的数字是当前草案快照，不是独立事实源，M0-01 数值锁定后必须在同一 PR 同步回写本表相关行（见 [策划阶段清单](01-planning-phase.md) §2.1 D-03 适用范围与优先级）。
- 未拍板的规则类问题一律先写入 [开放问题](open-questions.md)（Q-17a/Q-17b、Q-18～Q-26）；在维护者拍板并满足 ADR 接受条件前，不在本表或系统规格 §3.1 写成已确认要求；相关工作包保持阻塞或只实现不依赖拍板的骨架。

## M0 策划收口

> 目标：把首版开工所需的规则、数值核验或降级结论、接口细节与美术清单全部落成可核验文档。
> 前置：无。完成即进入 [策划阶段退出核对](01-planning-phase.md)。
> 验收口径：`pnpm run check:repo` 只校验状态行、二级标题、占位符正则与本地链接存在性，不校验语义；M0 的语义验收以人工评审清单与退出对照表为准（见 [策划阶段清单](01-planning-phase.md) §4）。M0-05 文档一致性脚本是本轮确认的自动化兜底，前置为 M0-01～M0-03，被 M0-04 依赖。

| Issue | 主题 | 脚本 / 文件与功能 | 测试与验收 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M0-01 | 原版资料条目、数值核验与降级 | 按 [策划阶段清单](01-planning-phase.md) §2.1 执行规则，用 `scripts/reference-search.mjs` 检索本地 KMR 快照与本地手册缓存（`.reference/manual/`，若已合法导入）；P-1 覆盖覆盖矩阵第 1–10 项（第 11–13 项仅 P2 对照）；产出 `docs/reference/kam-remake/` 的 `KMR-*` 条目与 `docs/reference/original/` 的 `ORIG-*` 原版一手/实机记录（原创文字与自绘记录表，不入库游戏截图；目录随首批条目创建）；回写数值表并同步回写本表数字；交付 **P-4 首版最小数值表**（含岗位与兵种清单、开局预置搬运工/建筑工数量、转岗与训练比例、建造成本与取消返还比例初值、采集/配方/修路成本参数等；未核验的平衡数字只能作为可试玩初值与数据快照，不得写成平衡结论；测试断言采用不变量 + 数据参数快照）；对 CON-Q1/MOV-Q1/POP-Q1/MIL-Q1/ECO-Q1 等局部阻塞项给出初始断言值或明确保持待拍板并记录责任；不新增运行时脚本 | 人工评审清单（维护者）：① 覆盖矩阵第 1–10 项每条目有资料条目或明确「无可用资料，属于原创设计」；② 每条数值有来源列与验证状态列；③ 每个未知项有候选降级结论（[开放问题](open-questions.md) §2；降级规则 Q-18 未拍板前只记录候选，不自动生效）；④ P-4 数值表与岗位/兵种数据齐备，局部阻塞项有取值来源；`pnpm run check:repo` 仅作格式与本地链接校验 | S1–S6 的规则与数值有据可查或明确待拍板，避免凭空数值与无来源断言 | 未开始 |
| M0-02 | ADR-0004/0005 实现细节定稿 | 将序列化格式、哈希算法、迁移清单、可作弊记录规则写入 `docs/design/systems/simulation-core.md`、`content-registry.md` 的设计注记；将 ID 合法字符、保留字与 `base:` 迁移清单写入 `content-registry.md`（字符集冲突按 Q-19 拍板结果）；涉及补充或澄清已接受 ADR 结论的（可作弊开关语义、命名空间字符集冲突）只提出新 ADR 提案，**不修改 Accepted ADR 正文**；定稿 Q-17a（B1 前置项）须等对应新 ADR 被维护者接受；提出 `tools/` 依赖边界 ADR 提案（Q-22）与 hand 阵营模型公共契约 ADR 提案（Q-26，不再写「如确认」）；不改运行时代码 | 人工评审记录（维护者签字或 Issue 评论链接）；任何改写 Accepted ADR 第 13 条的新 ADR 必须达到 Accepted 后才能关闭 Q-17a；Q-19/Q-22/Q-26 逐项记录拍板结论与链接；`pnpm run check:repo` 仅校验文档格式与本地链接（不代替语义评审） | B1/B2 编码前无“实现前再定”的阻塞；Q-17a/Q-19/Q-22/Q-26 有维护者拍板结论 | 未开始 |
| M0-03 | 首版内容与美术规格锁定 | 补全 `ai-standard.md`、`versus-mode.md`、`mission-mode.md` 的目标/胜负/教学步骤（含学堂招募）；在系统规格与内容清单落定采集链（树木/农田/矿藏→岗位工人）；金币链的拓扑/数据模型按 Q-20 拍板结果锁定（未拍板前只留接口与开放问题，不写死「金矿→金币」或「金矿/铸币→金币」）；兵源转化按 Q-21 拍板结果锁定；修路模型、成本/耗时与施工中道路资产按 Q-23 拍板结果锁定；饱食适用对象、食堂供餐链与停工原因扩展按 Q-24/Q-25 拍板结果锁定；锁定初始默认键位与缩放范围（[UX_CONTROLS](../UX_CONTROLS.md)）；在 `docs/plan/assets-inventory.md` 与 `art-pipeline.md` 锁定分族逐件范围与工序；完成名称与商标初步检索并记录结论（品牌标题进 UI 前） | 人工评审清单（维护者）：内容规格、美术清单与名称检索记录齐备；Q-20/Q-21/Q-23/Q-24/Q-25 的拍板结论均有记录；`pnpm run check:repo` 仅作结构校验 | 首版 AI、任务、地图、经济链与美术范围可估算，不做边做边改 | 未开始 |
| M0-05 | 文档一致性检查脚本（自动化兜底） | 新增 `scripts/check-doc-consistency.mjs` 与测试；**接入 `scripts/check-repo.mjs`**（由 `check:repo` 调用，使远端必需检查 `repo-check` 与本地 pre-commit 同时执行真实仓库文档扫描），不另建孤立 script；校验范围写到具体表与列：① `docs/plan/README.md` 看板「当前状态」列 ∈ {`已落地`,`进行中`,`未开始`,`阻塞`}；② `open-questions.md` §1/§2/§3 状态列 ∈ 该表声明的专用状态集（§1/§3 为 `已解决`/`待拍板`/`待验证`，§2 事实状态 `未知`/`已查证`、决策状态 `待拍板`/`已解决`/`已降级`）；③ 系统规格 §3.2 表格「状态」列值严格为 `草案提议`（只扫状态列，不扫正文/依据列自然语言）；④ 系统规格 §12 表格行编号匹配 `^[A-Z]+-(Q|D)\d+$`，全局 `Q-*` 只在 `open-questions.md` 定义且编号唯一，规格正文引用的全局 `Q-xx` 必须存在于 `open-questions.md`；⑤ 覆盖矩阵目标路径与真实文件一致；⑥ 附加反向检查：§3.1 条目的来源为维护者确认/ADR 接受/既有基线，不得来自未确认草案（对可判定标记做检查，语义仍需人工评审）。M0-01～M0-03 修改后立即运行，真实仓库失败即阻断 `check:repo` | `tests/unit/check-doc-consistency.test.ts`（合成样例通过/失败路径）；`scripts/check-repo.mjs` 调用真实文档全量扫描；`pnpm run check:repo` 与 `pnpm check` 全绿 | 把可机检的文档一致性固定下来，不靠人工抽查兜底；M0 退出前必须在 M0-05 之后复核 | 未开始 |
| M0-04 | 策划退出核对（前置：M0-05 通过） | 更新 `docs/plan/README.md` 看板与 `docs/plan/01-planning-phase.md` 退出核对表；逐条填写人工评审结论（评审人、日期、验收对象与结果） | 人工退出对照表：阻塞 M1/M2 的开放问题全部关闭或有维护者签字的降级结论（若涉及修订 Accepted ADR 的新 ADR，须达到 Accepted 才可关闭对应 Q，如 Q-17a）；13 份规格 §3.2 状态列仅 `草案提议`、§12 只用局部前缀且全局 Q 无跨文件重定义；覆盖矩阵目标路径与真实文件一致；`pnpm check` 全绿（仅证明格式与门禁，不替代语义评审）；M0-05 文档一致性检查已通过 | 正式启动 M1（B1），不带着未决问题写代码；B0 已在策划阶段落地并持续维护 | 未开始 |

## M1 工程与权威模拟底座（B0/B1）

> 目标：纯 TypeScript 权威核心可脱离浏览器运行——固定步长、命令队列、确定性 PRNG、状态哈希、存读档一致、阵营归属与模块依赖边界。
> 完成标志：同一初始状态、种子与命令序列产生相同哈希；任意 tick 存读档继续与不中断一致。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M1-01 | 共享契约与依赖边界门禁 | `src/contracts/ids.ts`（`NamespaceId`、`ContentId` 类型、解析与 `isValidContentId`、`assertBaseNamespace` 完整校验，含保留命名空间 `base`）、`commands.ts`（命令与拒绝事件类型）、`events.ts`、`snapshot.ts`、`world.ts`（阵营表与 `HandId` 归属字段按 Q-26 拍板结果实现）、`reservations.ts`（货物/材料预留共享类型：预留 ID、货物、数量、`HandId`、来源/目标与状态）；`eslint.config.js` 按 [架构](../ARCHITECTURE.md) 分层表配置依赖边界：**采用本地轻量 ESLint 插件规则**（`tools/eslint-rules/`，AST 检查 `ImportDeclaration` 实现白名单：`contracts` 无运行时依赖，`core` 仅 `contracts`，`content` 仅 `contracts` 且禁 `core`/加载副作用，`render` 允许 `contracts`+PixiJS，`ui` 允许 `contracts`+React，`app` 为唯一组合根，`tools` 仅 `contracts`/`content`/Node API），并用 `no-restricted-globals`/`no-restricted-properties` 或等价本地规则覆盖 `src/core/**` 禁 `window`/`document`/`localStorage`/`Date.now`/`performance.now`/`Math.random`；`tsconfig.json` 开启 `allowImportingTsExtensions` 与 `erasableSyntaxOnly`，约定 TS 内部相对导入写 `.ts` 后缀；`src/App.tsx` 过渡期归 `app` 组合根，直到 M2-05 迁移；`playwright.config.ts` 在 M2-00 创建时同步加入 `tsconfig.json` include | `tests/unit/contracts.test.ts`（ID 解析、非法字符与保留字、命令/事件类型、`HandId` 归属校验按 Q-26 拍板）；`tests/unit/eslint-boundaries.test.ts`（用 ESLint `RuleTester`/fixture 验证越界导入被拒绝：`core` import `content`/`node:fs`/`pixi.js`、`core` 调用 `Date.now()`/`Math.random()`/`window`、`ui` import `core` 内部模块或 `pixi.js`）；`pnpm lint` 全绿 | 稳定契约单一来源，依赖白名单与 core 纯度可机检，防止后续层反向依赖 | 未开始 |
| M1-02 | 固定步长时钟与命令队列 | `src/core/clock.ts` 保留 `SIMULATION_HZ`/`TICK_MS`/`ticksToMilliseconds`，新增 `createClock`、`advanceTicks`；`src/core/command-queue.ts` 实现 `enqueue`、`validateAndDrain`、`reject`，命令下一 tick 执行、非法命令只产生拒绝事件；可作弊标记、总开关语义、校验时机与残留命令行为一律按 Q-17a 最终拍板结果实现（Q-17a 未关闭前不得写死审查建议口径；当前仅按 ADR-0004 第 13 条既有条款保留接口） | `tests/unit/clock.test.ts`（既有测试扩展暂停/调速）；`tests/unit/command-queue.test.ts`（入队顺序、非法命令不改变状态、拒绝事件；Q-17a 关闭后补开关切换与队列残留用例） | 输入只走命令队列，单 tick 规则不被速度档改变 | 未开始 |
| M1-03 | 种子 PRNG、定点与状态哈希 | `src/core/prng.ts`（`createPrng`、`nextUint32`、`getState`/`setState`）；`src/core/fixed.ts`（整数/定点结算工具）；`src/core/state-hash.ts`（`serializeCanonical`、`hashWorld`，只覆盖权威状态；阵营表按 Q-26，作弊开关状态是否纳入按 Q-17a 拍板结果） | `tests/unit/prng.test.ts`（同种子同序列、状态复原）；`tests/unit/state-hash.test.ts`（键序无关、RNG/实体变化触发哈希变化、不接受 `Math.random`）；按 Q-17a 拍板结果补充开关状态/回放用例 | 消除平台与隐藏随机，哈希可用于黄金场景与存读档比较 | 未开始 |
| M1-04 | tick 编排与只读快照 | `src/core/simulation.ts`（`createSimulation`、`step`，固定顺序**槽位注册表**：命令校验→道路/施工→生产→物流→移动→战斗→胜负，各系统向槽位注册、未注册槽位跳过）；`src/core/systems/` 系统注册；`src/core/snapshot.ts`（`buildSnapshot`，按稳定 ID 排序输出只读视图）；黄金场景文件显式声明启用的槽位/系统子集与内容快照版本 | `tests/unit/simulation.test.ts`（槽位顺序固定、未注册槽位跳过、实体排序不依赖插入顺序、快照不可变）；`tests/golden/bootstrap.test.ts`（空地图固定 tick 哈希，显式声明启用系统子集） | 同一 tick 内行为顺序确定、后续系统只注册槽位而不改写顺序常量、外部只见只读快照 | 未开始 |
| M1-05 | 存档序列化、迁移与一致性 | `src/core/save.ts`（`serialize`、`deserialize`、`validateSave`）、`src/core/migrate.ts`（`migrateSave` 与迁移注册表）；存档含 schema 版本、内容版本、地图 ID、种子、tick、RNG 状态、阵营表与各阵营库存（字段按 Q-26）、作弊开关状态（是否纳入按 Q-17a 拍板）、完整模拟状态与设置；序列化内容 ID 按 ADR-0005 校验；读档不信任输入 | `tests/unit/save.test.ts`（往返一致、版本/范围错误可恢复）；`tests/golden/save-load.test.ts`（任意 tick 存读档后继续哈希一致）；`tests/fixtures/saves/` 迁移样本 | 存读档不改变进行中的规则结果，为后续迁移留接口 | 未开始 |
| M1-06 | B1 基准与工程门禁 | `tools/bench-tick.mjs`（生成基准场景、测单 tick p95 与内存、输出报告；按工具链 TS 执行方案 A 直接 import TS 源码的 `.ts` 路径）；若需直接 import `core`，先完成 Q-22 的 ADR 修订（不直接越界）；`scripts/check-repo.mjs` 同步必需文件；`package.json` 增加基准命令 | `pnpm run check:repo`、`pnpm check`；基准报告写入 `docs/plan/verification-matrix.md` 证据；Node 24 运行 `.mjs` 与 `tsc --noEmit` 同时通过 | 20 Hz 核心性能可度量，避免后期才发现架构瓶颈 | 未开始 |

## M2 内容与表现底座（B2/B3）

> 目标：内容数据全部经命名空间注册表加载校验；等距渲染、相机、拾取、HUD 输入与存储跑通，能显示占位世界。
> 完成标志：本体内容与地图数据加载通过；1080p 可平移缩放、拾取准确、HUD 按节流更新；浏览器测试与资产校验入口已就绪。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M2-00 | 浏览器测试与占位资产校验前置 | `playwright.config.ts`（`webServer` 使用 `vite` 开发服务器或构建后 `vite preview`，在配置中固化到文件；**创建时同步加入 `tsconfig.json` include**）、`package.json` 增加 `@playwright/test` 依赖与 `test:e2e` 脚本、`tests/e2e/` 公共夹具；`.github/workflows/quality.yml` 增加 Chromium 安装并运行 e2e、`actions/checkout@v4` 设置 `with: { lfs: true }`；`pnpm check` 顺序调整为在 `build` 之后执行 e2e；`repo-check.yml` 只跑文本/路径检查可保持 `lfs: false`（刻意取舍，计划写明）；同步 `THIRD_PARTY_NOTICES.md` 与 `pnpm-lock.yaml`。新增 `tools/validate-assets.mjs` 基础校验：`assets.json` 全部必填字段、ID 唯一与 kebab-case、来源/运行路径文件存在、许可证证据路径存在、`status` 枚举合法；**只允许登记文件已存在于仓库的条目**；`status: planned` 条目必须带 `stage: placeholder` 或 `sample`；含占位登记入口与 `package.json` 脚本 | 最小 e2e 冒烟在本地与 CI 可运行（CI 已拉取 LFS 真实二进制）；`tests/unit/validate-assets.test.ts`（缺字段/路径/许可证/非法 `status`/planned 缺 stage 的失败路径；真实文件存在通过路径）；`pnpm run check:repo` 全绿 | M2 起所有 e2e 用例有真实运行环境与 CI 入口；首个占位入库前资产登记校验已生效 | 未开始 |
| M2-01 | 命名空间 ID 与内容注册表 | `src/content/registry.ts`（`createRegistry`、`register`、`get`、`listByFamily`、`freeze`；重复 ID 立即抛错）；`src/content/validate.ts`（`validateContentPack`、`validateReferences`）；`tools/validate-content.mjs`（方案 A：import TS 源码的 `.ts` 路径）输出加载诊断；ID 校验复用 M1-01 的 `isValidContentId` 与 `assertBaseNamespace`（不重复新建） | `tests/unit/content-registry.test.ts`（重复 ID、未知引用、非法命名空间、`base` 保留命名空间禁止模组占用、确定性注册顺序） | 内容从零按 `命名空间:名称` 管理，后续模组与编辑器无需改核心契约 | 未开始 |
| M2-02 | 本体最小内容包与地图/任务纯数据格式 | **最小基础集**：`src/content/goods.ts`/`recipes.ts`/`units.ts` 只建类型与空注册表骨架；`buildings.ts` 只登记地图初始仓库 `base:warehouse`；`terrain.ts` 最小地形族；`src/content/maps/versus-01.ts` 与 `src/content/missions/tutorial-01.ts` 纯数据骨架（本 Issue 是两文件唯一新建归属；后续 M7-04/M7-05 只填充既有骨架）；不引入脚本语言；不登记伐木/磨坊/面包/金矿/铸币/学堂/食堂/兵营等后续条目（各自归属见 §0 内容条目首次登记归属表） | `tests/unit/content-pack.test.ts`（本体最小内容全部过 schema、地图与任务引用完整、排序稳定；重复 ID 失败路径） | 地图/任务与运行时共用可编辑的数据格式，为后续编辑器留余量；内容条目职责清晰不重复 | 未开始 |
| M2-03 | 等距网格、相机与拾取 | `src/render/iso.ts`（`tileToScreen`、`screenToTile`）、`camera.ts`（`pan`、`zoomAt`、`visibleBounds`，缩放范围使用 [UX_CONTROLS](../UX_CONTROLS.md) 已定初值 0.75×–2×）、`picker.ts`（`pickTile`、`pickEntity`）、`scene.ts`（占位图层） | `tests/unit/iso.test.ts`、`tests/unit/camera.test.ts`（往返精度、缩放边界）；`tests/e2e/iso-pick.spec.ts`（1080p 平移缩放与点选） | 等距世界可读、点击命中准确，不把逻辑坐标写进渲染层 | 未开始 |
| M2-04 | PixiJS 渲染管线与资产接入 | `src/render/renderer.ts`（`createRenderer`、`resize`、`renderFrame`）、`atlas.ts`（`loadAtlas`、`getTexture`）、`sprite-pool.ts`、`depth.ts`（稳定深度排序）；占位资产按 M2-00 的 `validate-assets.mjs` 登记 `assets.json`（`status: planned`、`stage: placeholder`）；新增 `tools/select-runtime-assets.mjs`（按 `assets.json` 生成运行时资产清单，正式构建只选 `status: approved` 条目，开发服务器可加载占位资产），`vite.config.ts` 接入该清单，发布构建不打包占位/样张；`tests/unit/select-runtime-assets.test.ts` 覆盖过滤 | `tests/unit/depth.test.ts`、`tests/unit/sprite-pool.test.ts`（重置与复用）；`tests/e2e/render-smoke.spec.ts`（**只做功能与渲染冒烟断言**：画布非空、关键精灵/场景已挂载、无控制台错误；可留存截图作为 CI artifact，**不做像素基线比对**） | 渲染可替换且池化；M2 只建立冒烟，不提前建立视觉回归基线 | 未开始 |
| M2-05 | React HUD、输入、告警、本地化与存储适配 | `src/ui/hud.tsx`、`src/ui/alerts.tsx`、`src/ui/throttle.ts`（快照按 5–10 Hz 或脏标记更新）；`src/content/i18n/zh-CN.ts`（最小文案表，界面不硬编码字符串；格式与键命名按 Q-15a 拍板定稿）；`src/app/input.ts`（键鼠到命令映射，使用 [UX_CONTROLS](../UX_CONTROLS.md) 初始默认键位）、`storage.ts`（存档适配）、`audio.ts`（占位静音适配）、`bootstrap.ts`（组合根）；**迁移现有 `src/App.tsx`**：把根级硬编码页面迁入 `src/app`/`src/ui` 组合根、更新 `src/main.tsx` 入口并清理旧硬编码文案（`src/styles.css` 同步） | `tests/unit/throttle.test.ts`、`tests/unit/input.test.ts`（选择/取消/暂停映射与初始键位断言、拒绝事件可见）、`tests/unit/i18n.test.ts`（键完整、无硬编码字符串检查）；`tests/e2e/hud-smoke.spec.ts`（HUD 更新与告警可读） | UI 只消费只读快照与命令，不承载规则；告警不只靠颜色；本地化结构从第一行界面代码留好 | 未开始 |

## M3 地形、道路与建造（S1/S2，含 S4a 基础）

> 目标：地块、资源点、道路 4 向连通与入口判定、建筑解锁与施工状态机闭环；基础单位移动、搬运工与建筑工最小任务先行，材料逐件送达、取消返还、停工原因可读。
> 完成标志：断路可辨；施工材料守恒；缺料/断路/满仓均有可读原因；基础单位/窄路效率最小实现可验证。修路模型按 Q-23 拍板后补全对应施工/资产要求。
> **M3 串行顺序（单向依赖，2026-12-28 维护者确认，Issue `#49`）**：`M3-01 → M3-02 → M3-03 → M3-05 → M3-04 → M3-06`。M3-04 不依赖 M3-06（以直接写入工地待料库存/模拟送达事件验证状态机）；M3-06 复用 M3-04/M3-05 真实实现；`tests/golden/construction.test.ts` 与 `tests/golden/construction-delivery.test.ts` 首次新建唯一归属 M3-06。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M3-01 | 地图、地块与通行查询 | `src/core/map/tile-map.ts`（地块与占位读入）、`terrain-query.ts`（`isPassable`、`isBuildable`）、`resource-node.ts`（树木/石料/矿藏含金矿等资源点）；`src/content/terrain.ts` 增量定义地形家族 | `tests/unit/map-terrain.test.ts`（边界、不可通行、资源点确定性遍历）；`tests/fixtures/maps/` 最小地图 | 地图数据与查询稳定，为道路/建筑/寻路提供统一事实 | 未开始 |
| M3-02 | 道路图、4 向自动拼接与连通缓存 | `src/core/roads/road-graph.ts`（邻接与路段缓存）、`connectivity.ts`（连通分量与脏区域增量更新，唯一权威模块；M4-05 不再新建 `connectivity-cache.ts`）、`autotile.ts`（横竖 4 向掩码，斜向走阶梯式）、`road-system.ts`（处理 `placeRoad`/`removeRoad` 命令；铺路流程按 Q-23 拍板结果实现：候选工人施工时登记道路规划/施工状态、完工后才并入可通行连通分量；候选即时铺路时直接更新道路图；Q-23 未拍板前不写死最终流程）；`src/contracts/commands.ts` 增量增道路命令；若 Q-23 拍板工人施工，预留道路施工进度/成本字段并在 M3-06 接入修路任务 | `tests/unit/roads.test.ts`（仅 4 向连接、拆路触发连通变化、缓存失效；道路图/连通测试以直接完成的道路输入验证，不依赖未完成施工）；`tests/unit/connectivity.test.ts`（多连通分量、断路不可达）；黄金场景 `tests/golden/roads.test.ts`（Q-23 拍板后补施工中/完工连通断言） | 道路网络与自动拼接正确，窄路/断路可被系统识别；修路流程等待 Q-23 拍板 | 未开始 |
| M3-03 | 建筑占地、入口与解锁链 | `src/core/buildings/placement.ts`（占地与重叠校验）、`entrance.ts`（入口点与道路邻接判定）、`unlock.ts`（解锁依赖与可用建筑列表，按阵营归属契约 Q-26 实现）、`building-system.ts`；`src/content/buildings.ts` 只补全 M2-02 已有 `base:warehouse` 的占地/入口/解锁字段，不新增其他建筑条目（其他建筑由 M4-01/M4-06/M5-01/M5-03 首次登记） | `tests/unit/placement.test.ts`（占位冲突、越界）；`tests/unit/unlock.test.ts`（依赖顺序、未解锁拒绝）；`tests/unit/entrance.test.ts`（无路入口阻断） | 建筑必须接入路网才能施工与运转，解锁链数据驱动且按阵营独立 | 未开始 |
| M3-05 | 仓库、库存与上限 | `src/core/inventory/inventory.ts`、`warehouse.ts`（合计容量 500 已确认，待实机核对；按阵营归属契约 Q-26 实现）、`limits.ts`（上限与溢出策略）；`src/contracts/snapshot.ts` 暴露库存只读视图（含阵营归属字段按 Q-26） | `tests/unit/inventory.test.ts`（上限、负数拒绝、溢出/满仓事件、按阵营隔离）；`tests/unit/inventory-invariants.test.ts`（守恒） | 库存是守恒的单一事实来源，满仓可产生可读告警 | 未开始 |
| M3-04 | 施工状态机、取消与材料返还骨架 | `src/core/construction/construction-state.ts`（地基→待料→施工→完成）、`construction-system.ts`（按 tick 推进、缺料/断路停工原因）、`material-reservation.ts`（施工材料预留与返还，复用 `src/contracts/reservations.ts` 共享类型）；支持取消施工命令；**不依赖 M3-06**：通过直接写入工地待料库存/模拟材料送达事件验证状态机；CON-Q1 的取消返还比例与时机由 M0-01 P-4 给出暂定断言值（不变量 + 数据参数快照）或保持待拍板 | `tests/unit/construction.test.ts`（状态转移、缺料/断路原因、取消返还）；`tests/unit/construction-invariants.test.ts`（材料守恒、无负库存、在途与预留不重复占用）；不新建 `tests/golden/construction.test.ts`（归 M3-06） | 建造状态机、取消与不变量在工人任务之前独立可测，打破 M3-04↔M3-06 双向依赖 | 未开始 |
| M3-06 | 基础单位移动、寻路与搬运/建筑工任务 | `src/core/units/unit.ts`、`movement.ts`（20 Hz 步进最小版，**窄路降低移动效率的最小计算归此**）、`pathfinding.ts`（道路图缓存最小版）；`src/core/logistics/serf.ts`、`haul-task.ts`（取货→沿路→送达）；`src/core/construction/builder-task.ts`（赴工地→消耗送达材料推进施工→释放占用）；若 Q-23 拍板工人施工，增补修路任务（`road-task.ts` 或 `builder-task` 子状态）；`src/contracts/commands.ts` 增量增建造/运输基础命令。内容首次登记：预置角色单位 `base:carrier`/`base:builder`；单位状态预留饱食字段（是否对预置单位启用/如何初始化按 Q-24 拍板，M5 启用时再定）；`src/content/buildings.ts` 不新增 M2-02 已有仓库条目。人口来源：开局按地图数据预置固定数量（数量在 P-4/M0 锁定）；后续转岗规则待 Q-24/P-4 相关拍板 | `tests/unit/movement.test.ts`（最小移动/寻路、**窄路效率差异**）、`tests/unit/hauling.test.ts`（每次 1 件、无瞬移）、`tests/unit/builder-task.test.ts`（取料→施工→释放）；黄金场景 `tests/golden/construction.test.ts`（施工状态机/取消闭环）与 `tests/golden/construction-delivery.test.ts`（材料送达才施工）**首次新建唯一归属本行** | 施工闭环在 M3 内可完成；基础移动与窄路效率归 S4a；每格 1 单位/侧身拥堵留给 M4-04 | 未开始 |

## M4 生产链与物流（S3/S4b）

> 目标：采集、生产链、搬运工逐件运输、货物预留与分配、每格 1 单位/侧身拥堵与避让全部闭环；生产链配方与数值按 P-4/原版核验或拍板结果填入；金币链按 Q-20 拍板后接入；固定种子的货物流可回放。
> 完成标志：无瞬移、无负库存、无货物凭空增减；断路/缺料停工可恢复；目标规模性能达标。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M4-01 | 生产链与配方执行 | `src/core/production/production-system.ts`、`recipe-runner.ts`（按配方消耗输入、计时产出）、`stall-reason.ts`（S3 启用缺料/缺工/断路/满仓；**缺食物/缺粮原因按 Q-25 拍板后由 M5 扩展**）；`src/content/goods.ts`/`recipes.ts` 首次登记非金币生产链货物与配方（原木→木板、小麦→面粉→面包等，具体 ID 由 P-4 锁定；**不登记金币为货物，金币模型与来源按 Q-20 拍板后另分配唯一首次登记归属**）；`src/content/buildings.ts` 首次登记加工建筑（锯木厂/磨坊/面包房，具体 ID 由 P-4 锁定） | `tests/unit/production.test.ts`（产出周期与停工/恢复；不包含食物相关停工）；`tests/golden/production-chain.test.ts`（固定种子下两段生产链哈希与库存快照，显式声明启用系统子集） | 经济因果清楚：原料→加工→成品，中断即停、恢复即续；金币链不被提前写死 | 未开始 |
| M4-02 | 搬运工任务队列与逐件运输 | 在 M3-06 的 `serf.ts`/`haul-task.ts` 基础上增量扩展；新建 `src/core/logistics/transport-system.ts`（跨建筑任务派发、中断恢复与完成确认）；`src/contracts/commands.ts` 增量调整运输规则命令（若首版纳入）；食堂补货/军队送粮若 Q-25 拍板复用普通搬运，则本工作包预留任务派发接口（具体实现归属与 M5-02 协调） | `tests/unit/hauling.test.ts`（每次 1 件、无瞬移、送达更新库存与预留、中断恢复）；`tests/unit/hauling-invariants.test.ts`（货物守恒）；黄金场景 `tests/golden/hauling.test.ts` | 搬运逐件、路径可见、任务可中断并恢复，不出现瞬移与守恒破坏 | 未开始 |
| M4-03 | 货物预留与运输分配 | `src/core/logistics/reservation.ts`（预留/释放/取消，复用 `src/contracts/reservations.ts`）、`distribution.ts`（仓库与需求分配）、`priority.ts`（按货物与优先级规则）；与 `construction/material-reservation.ts` 共用 `contracts` 预留接口 | `tests/unit/reservation.test.ts`（同一货物不可重复预留、取消与断路释放）；`tests/unit/reservation-invariants.test.ts`（无死锁、无泄漏、在途与预留守恒） | 施工与生产争夺货物时不会重复占用或卡死 | 未开始 |
| M4-04 | 步行、寻路、拥堵与避让（S4b） | 在 M3-06 的 `unit.ts`/`movement.ts`/`pathfinding.ts` 基础上增量扩展；新建 `crowd.ts`（每格 1 单位、迎面相遇侧身多花 10 tick、可改道）；**窄路降低移动效率已在 M3-06（S4a）实现，本包只做拥堵深化/避让，不重复实现窄路效率** | `tests/unit/movement.test.ts`、`tests/unit/pathfinding.test.ts`（可达/不可达、缓存失效）；`tests/unit/crowd.test.ts`（每格 1 单位、相遇、改道）；黄金场景 `tests/golden/crowd.test.ts` | 拥堵与窄路代价可观察、可测试，队列有界；S4a/S4b 职责不重叠 | 未开始 |
| M4-05 | 物流性能与长稳基准 | 增量优化 `src/core/roads/connectivity.ts`（不新建 `connectivity-cache.ts`）、新增 `flow-cache.ts`；`tools/bench-sim.mjs`（方案 A：import TS 源码 `.ts` 路径；依赖边界按 Q-22 的 ADR 结论）场景达到 1,000 活动单位/150 建筑/2,000 格道路；输出单 tick p95、内存与分配采样报告 | 基准报告（20 Hz 下 p95 ≤ 8 ms 初始目标，未达标先优化或按数据走 ADR）；`tests/unit/cache.test.ts`（增量结果与全量一致） | 物流可扩展性有数据支撑，暴露瓶颈在处理而非架构 | 未开始 |
| M4-06 | 采集与资源点循环 | `src/core/resources/resource-node-state.ts`（资源点存量/生长）、`src/core/production/gather-system.ts`、`src/core/units/gather-task.ts`（伐木工/农夫/矿工等岗位：出行至资源点→采集与资源点状态变更→搬运回库）；`src/content/buildings.ts` 首次登记采集建筑（伐木屋、农舍/麦田、矿场等，具体 ID 由 P-4 锁定）；`src/content/goods.ts`/`recipes.ts` 不重复登记 M4-01 已登记的货物 ID（采集原料货物由 M4-01 统一先登记；若需新增仅限未被 M4-01 登记的石料/矿石等，并在本行列出唯一新增 ID）；金矿采集与金币链按 Q-20 拍板后再分配归属，未拍板前不实现金币产出 | `tests/unit/gather.test.ts`（资源点消耗/生长、岗位出行与采集）；黄金场景 `tests/golden/gather-chain.test.ts`（原木/小麦/石料从资源点到入库；金矿/金币产出待 Q-20 拍板后补） | 原料有地图来源，资源点不是装饰，采集与加工链闭合 | 未开始 |

## M5 人口与军事（S5/S6）

> 目标：金币招募、学堂队列、饱食/进食/饿死、军备生产与训练、小队/阵型/士气与确定性战斗闭环；金币链、兵源转化、饱食适用对象与食堂供餐链按 Q-20/Q-21/Q-24/Q-25 拍板结果实现。
> 完成标志：缺食饿死可测且约束人口；经济可转化为军队；固定种子战斗可回放。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M5-01 | 招募与学堂队列 | `src/core/population/recruit.ts`（金币 1/人、单位生成、扣减所属阵营资源；金币是账户还是货物及来源链按 Q-20 拍板）、`school.ts`（学堂建筑与队列 5，已确认待验证；队列按阵营独立）、`recruit-queue.ts`（顺序与取消退费规则）；`src/content/buildings.ts` 首次登记 `base:school`/`base:canteen`；`src/content/units.ts` 首次登记 `base:civilian`；学堂招募产出平民（转岗为搬运工/建筑工或进入兵营训练按 Q-21/Q-24 拍板结果）；金币来源按 Q-20 拍板结果接线 | `tests/unit/recruit.test.ts`（金币不足拒绝、队列上限、生成的人形单位带 HandId/饱食状态按 Q-24/Q-26 拍板结果）；`tests/unit/recruit-queue.test.ts` | 人口由金币与学堂约束，新单位进入同一套核心规则 | 未开始 |
| M5-02 | 饱食、进食与饿死 | `src/core/population/hunger.ts`（20 分钟上限、低于 1/3 触发用餐，已确认待验证）、`meal.ts`（平民去食堂；军队由搬运工送粮；食堂库存/补货任务派发与库存扣减按 Q-25 拍板后补齐，或与 M4-02 协作）、`starvation.ts`（归零死亡）；营养/食物消耗产生事件；预置/转岗/在训/士兵的适用对象、阈值任务抢占与手中货物/预留处理按 Q-24 拍板后实现；Q-24/Q-25 拍板前只实现 M5-01 招募单位的基础饱食计时/饿死骨架，不写死未拍板规则 | `tests/unit/hunger.test.ts`（阈值触发、计时确定性）；`tests/unit/starvation.test.ts`（归零死亡与事件）；黄金场景 `tests/golden/starvation.test.ts`（金币招募单位缺食饿死）；Q-24/Q-25 拍板后补预置/转岗/士兵、食堂补货、岗位工人用餐与手中货物/预留守恒用例 | 每个居民都要吃饭、缺粮会真实饿死，食物成为人口硬约束；未拍板边界不提前固化 | 未开始 |
| M5-03 | 军备生产、训练与装备 | `src/content/recipes.ts` 首次登记军备链（铁/武器等，不重复 M4-01 条目）；`src/content/units.ts` 首次登记基础兵种；`src/content/buildings.ts` 首次登记 `base:barracks`（仅在本次登记）；`src/core/military/equipment.ts`（装备消耗与归属，绑定到具体单位）、`training.ts`（按 Q-21 拍板结果实现兵营消耗学堂招募平民+装备训练为士兵；兵源不足或装备不足停工） | `tests/unit/equipment.test.ts`、`tests/unit/training.test.ts`（兵源不足/缺装备停工、训练产出单位、装备归属；兵源转化链按 Q-21 拍板后定稿）；`tests/golden/equipment-chain.test.ts` | 经济产出可转化为军队，兵源转化与装备消耗可追溯 | 未开始 |
| M5-04 | 小队、阵型、士气与确定性战斗 | `src/core/military/squad.ts`（编组与稳定 ID）、`formation.ts`（阵型位置）、`morale.ts`（士气与溃退）、`combat.ts`（伤害/攻防结算，整数或定点）、`combat-system.ts`（注册到 M1-04 固定顺序槽位） | `tests/unit/combat.test.ts`（边界、地形与阵型修正、确定性）；`tests/unit/morale.test.ts`；黄金场景 `tests/golden/battle-seed.test.ts`（固定种子回放哈希） | 战斗结果可复现、战损反馈生产，不引入不可测的英雄单位 | 未开始 |
| M5-05 | 经济—人口—军事联动验收场景 | `tests/golden/military-economy.test.ts`、`tests/fixtures/maps/military-economy.ts`（固定命令序列：采集→金币（Q-20 拍板后）→建房→生产→招募→食堂供餐/吃饭（Q-24/Q-25 拍板后）→训练（Q-21 拍板后）→交战）；确认各系统已注册到 M1-04 预留槽位，不改写顺序常量 | 黄金场景断言关键库存/人口/饱食/战损与最终哈希（启用全系统子集）；不变量测试贯穿全场景；未拍板链路按拍板结果补齐后验收 | 验证“经济转军队、战损反馈经济”的完整闭环；工人吃饭从 S3 移到 M5 验收 | 未开始 |

## M6 官方修改器页面（横向）

> 目标：可呼出修改器页面，经可作弊命令通道修改仓库数量（增/减/锁定）并 1 tick 完成生产与建造；默认模式规则不受影响。
> 完成标志：作弊操作走命令队列在 tick 边界生效；默认模式非法命令仍被拒绝；开关、锁定与操作可存读档复现。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M6-01 | 可作弊命令通道 | 按 M0-02 定稿的 Q-17a 实现：当前仅以 ADR-0004 第 13 条为既有条款；Q-17a 关闭前不得把「总开关开启且命令可作弊才放行」等审查建议写成已确认实现；`src/contracts/commands.ts` 增加命令可作弊标记与类型（开关切换命令的标记/权限按 Q-17a 拍板）；`src/core/command-queue.ts` 的 `validateCommand` 按拍板结果校验并仍入队下一 tick；`src/core/events.ts` 输出作弊执行结果事件；若有新 ADR 修订 ADR-0004 第 13 条，须先 Accepted | `tests/unit/cheat-command.test.ts`（默认模式非法命令拒绝、可作弊放行、普通非法命令拒绝与开关切换/关闭后残留命令行为按 Q-17a 最终口径验证、仍受 tick 边界约束、回放一致；Q-17a 拍板后须包含「关闭状态下发送开启开关命令按拍板规则处理」「执行前开关已关闭时按拍板规则拒绝/执行并记事件」用例） | 兑现 ADR-0004 第 13 条与 Q-17a 拍板结论，不绕过命令队列 | 未开始 |
| M6-02 | 仓库数量增/减/锁定 | `src/core/cheat/warehouse-cheat.ts`（按阵营指定目标仓库、设置/增减数量、非法值夹取或拒绝）、`stock-lock.ts`（锁定语义按 Q-17b 在 M6 前定稿）；`src/contracts/snapshot.ts` 暴露锁定状态 | `tests/unit/warehouse-cheat.test.ts`（增减、负数/上限、锁定保持、解锁恢复、按阵营隔离）；黄金场景 `tests/golden/cheat-lock.test.ts` | 仓库数量可被精确修改与锁定，且状态可保存复现 | 未开始 |
| M6-03 | 1 tick 完成生产与建造 | `src/core/cheat/instant-production.ts`、`instant-construction.ts`（将生产/施工计时推进到完成并触发正常结算；材料是否消耗按 Q-17b 在 M6 前定稿）；接入 M4-01 生产系统与 M3-04 施工系统 | `tests/unit/instant.test.ts`（1 tick 完成、材料规则、不破坏默认模式守恒断言）；黄金场景 `tests/golden/cheat-instant.test.ts` | 调试与自助修改可立即完成生产建造，同时不污染常规测试 | 未开始 |
| M6-04 | 修改器页面与呼出交互 | `src/ui/cheat-console.tsx`（仓库列表、增减/锁定、一键完成按钮、启用状态提示）、`src/app/bootstrap.ts` 接线、`src/app/input.ts` 呼出键位（按 Q-17b 在 M6 前定稿）；默认关闭 | `tests/e2e/cheat-console.spec.ts`（呼出、修改、锁定、1 tick 完成、关闭后恢复默认拒绝） | 玩家与调试者可用的可呼出官方修改器页面 | 未开始 |

## M7 对战与任务模式（P）

> 目标：在同一套确定性核心上跑通「标准难度 AI + 1 张对战地图」与「1 个任务 + 教学引导」两种形式。
> 完成标志：AI 在测试对局中确有胜机；任务可通关无软锁；胜负判定、存读档与重开不绕过规则。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M7-01 | 模式状态、胜负判定与重开 | `src/core/mode/game-mode.ts`（模式注册与状态）、`victory.ts`（对战/任务胜负条件统一接口）、`restart.ts`（确定性重开）；`src/core/save.ts` 增量保存模式、双方阵营状态与胜负状态 | `tests/unit/victory.test.ts`（胜负幂等、离线/读档后不绕过）；黄金场景 `tests/golden/restart.test.ts`（重开后未推进任何新命令的初始状态哈希，与相同地图、相同种子全新开局的初始状态哈希一致） | 两种形式共用胜负与重开语义，避免各写一套规则 | 未开始 |
| M7-02 | 标准难度 AI 经济与建军 | `src/core/ai/commander.ts`（指挥官决策循环）、`economy-planner.ts`（资源/建筑规划）、`build-order.ts`（解锁链内建造顺序）、`production-planner.ts`（生产与招募）；只使用玩家同款命令并按阵营归属契约（Q-26）绑定；金币与兵源链表按 Q-20/Q-21 拍板结果接线 | `tests/unit/ai-economy.test.ts`（无非法命令、能完成基础建筑/生产/招募）；黄金场景 `tests/golden/ai-economy.test.ts` | AI 具备完整经济与建军能力，不是靶子 | 未开始 |
| M7-03 | AI 攻击决策与真实胜机 | `src/core/ai/attack-planner.ts`、`tactics.ts`、`score.ts`（攻击时机与目标评分，参考 `KMR-WIKI:AI@b6302ab` 原则但数值原创）；与小队/战斗系统联动 | 黄金场景 `tests/golden/ai-vs-ai.test.ts`（固定种子分出胜负或明确平局条件）、`tests/golden/ai-vs-scripted.test.ts`（AI 对固定脚本能取胜）；`tests/unit/ai-decisions.test.ts`（确定性） | 证明标准难度 AI 存在真实获胜可能，且决策可回放 | 未开始 |
| M7-04 | 对战模式与首版地图 | `src/core/mode/versus.ts`（对战初始化、结束条件、双方开局仓库/资源点按阵营归属契约 Q-26）、`src/content/maps/versus-01.ts` 增量填充（新建归 M2-02）、`src/app/bootstrap.ts` 模式入口；存档/重开接入 | 黄金场景 `tests/golden/versus.test.ts`（固定命令序列打到分出胜负）；`tests/e2e/versus.spec.ts`（开局、操作、结束、重开） | 对战模式从开局到胜负完整可玩 | 未开始 |
| M7-05 | 任务模式与教学引导 | `src/core/mission/mission-system.ts`（目标与触发器，不含通用脚本语言）、`objectives.ts`、`triggers.ts`、`actions.ts`；`src/content/missions/tutorial-01.ts` 增量填充（新建归 M2-02）；`src/ui/objectives-panel.tsx`；教学步骤含学堂招募（Q-16 已闭环）；修路步骤按 Q-23 拍板后的操作模型定稿 | `tests/unit/mission.test.ts`（目标状态、触发器幂等、失败可理解）；黄金场景 `tests/golden/mission-walkthrough.test.ts`（脚本化通关路径）；`tests/e2e/mission.spec.ts`（玩家按提示通关、无软锁） | 首版任务可通关、可失败、教学覆盖完整循环 | 未开始 |

## M8 美术量产与发布（W-ART/W-REL）

> 目标：占位资产全部替换为可读性达标的正式资产；设置、键位、本地化、音频接入；Web 与 Windows（Electron）均可运行两种形式。
> 完成标志：50%/100%/200% 可读性评审通过；来源与许可证齐全；Web 与 Windows 首发验收通过；**M6 官方修改器页面全部验收通过（M8-05 发布验收前置）**。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M8-01 | 资产图集元数据与替换专项校验 | `assets/manifest/assets.json` 登记占位替换与正式资产（只登记文件已存在条目；`planned` 带 `stage: placeholder\|sample`）；`tools/validate-assets.mjs` 增量扩展（图集元数据、替换后旧条目 `deprecated`；基础字段/路径/许可证/status+stage 校验已在 M2-00 落地）；`package.json` 资产校验命令已在 M2-00 加入；校验 `tools/select-runtime-assets.mjs` 输出与 `assets.json` 一致 | `tests/unit/validate-assets.test.ts`（图集元数据与替换失败路径）；`pnpm run check:repo` 全绿 | 占位与正式资产都可追溯，杜绝来源不明素材 | 未开始 |
| M8-02 | 首批样张与正式资产量产 | 按 `docs/plan/assets-inventory.md` 与 `art-pipeline.md` 产出 `assets/source/`、`assets/runtime/`（地形、道路（施工中按 Q-23 拍板）、建筑全状态、角色动画、货物图标、UI）；`tools/build-atlas.mjs` 生成图集与元数据（锚点、占地、入口、留白）；Git LFS 管理大文件；**子任务**：正式样张评审通过时确定视觉回归阈值与基线管理方式（关闭 Q-15b 视觉阈值项），建立正式资产视觉基线 | 资产校验脚本通过；50%/100%/200% 组合场景截图评审记录；`tests/e2e/visual.spec.ts` 在已定视觉回归阈值内；占位替换后正式基线只建一次 | 首版美术可读性与风格统一，替换占位不破坏拾取与深度排序 | 未开始 |
| M8-03 | 音频资产与适配 | `assets/runtime/audio/` 首批音效（建造、搬运/生产、界面告警等）；`src/app/audio.ts` 补齐分类音量与静音；音频登记进 `assets.json`；指导格式在首个资产落地时锁定 | `tests/e2e/audio-smoke.spec.ts`（静音/音量设置、无控制台错误）；资产清单校验 | 音频来源合规、可关闭，不阻塞核心操作 | 未开始 |
| M8-04 | 设置、键位、本地化扩展与可访问性 | `src/ui/settings/`（音量、缩放、键位重绑定、暂停/调速选项）、`src/content/i18n/zh-CN.ts` 增量扩展（最小文案表与无硬编码字符串检查已在 M2-05 落地）、`src/app/storage.ts` 持久化；`src/app/input.ts` 支持重绑定 | `tests/unit/settings.test.ts`、`tests/unit/i18n.test.ts`（键完整、无硬编码字符串检查）；`tests/e2e/settings.spec.ts`（保存后重开仍生效） | 设置可持久化、键位可重绑定、多语言可扩展 | 未开始 |
