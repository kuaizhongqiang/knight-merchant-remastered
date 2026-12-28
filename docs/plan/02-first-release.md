# 首版开发里程碑方案与逐层工作包

> 状态：实时跟踪 · 版本：v0.3 · 更新：2026-12-28
> 关联：Issue `#19`、Issue `#22` · 阶段：首版开发 · 权威依据：[路线图](../ROADMAP.md)、[架构](../ARCHITECTURE.md)、[计划总览](README.md)
> 说明：本文把首版开发拆为 **M0–M8 九个里程碑**，每个里程碑下列出 Issue 级方案（要完成的脚本/函数、测试、达成目的）。远端 GitHub Milestone 与 Issue 按本表创建后再回填真实编号；本文只定义方案，不创建远端对象。
> 更新规则：每个 Issue 完成或阻塞时同步状态、关联 Issue/PR 与证据；脚本路径与函数名是计划命名，实现时如调整须在同一 PR 同步本表。
> 修订记录（2026-12-28，按 [审查意见](review-2026-12-28.md) R-01..R-20）：M0 验收改为人工评审清单与退出对照表并补 M0-05；M3 补基础单位/搬运/建筑工，M4 补采集与金币链；M6/M7 前置与关键路径修正；Playwright 与占位资产校验前移为 M2-00；本地化表前移到 M2-05；Electron 编译、CI 与名称预检补全。

## 0. 里程碑总览与约定

| 里程碑 | 对应层 | 目标 | 完成标志 | 前置 |
| --- | --- | --- | --- | --- |
| M0 策划收口 | 策划阶段 | 数值核验与降级、规格与美术清单定稿 | 策划退出标准全部满足（人工退出对照表） | — |
| M1 工程与权威模拟底座 | B0/B1 | 可确定性运行的模拟核心与存档 | 同输入同哈希；存读档继续一致 | M0 |
| M2 内容与表现底座 | B2/B3 | 内容注册表、地图与等距渲染/HUD | 内容经注册表校验；1080p 可操作 | M1 |
| M3 地形、道路与建造 | S1/S2 | 路网连通、建筑入口、基础单位/搬运/建筑工与施工状态机 | 断路可辨、施工守恒、原因可读 | M2 |
| M4 生产与物流 | S3/S4 | 采集、生产链、金币链、搬运工、拥堵与运输 | 无瞬移/负库存；性能达标 | M3 |
| M5 人口与军事 | S5/S6 | 招募、饱食、军备与战斗 | 缺食饿死可测；战斗固定种子可回放 | M4 |
| M6 官方修改器页面 | 横向：B1/B3/S2/S3 | 可作弊通道与修改器页面 | 仓库增减/锁定、1 tick 完成生产建造 | M2、M3、M4（M6-03 依赖 M4-01） |
| M7 对战与任务模式 | P | 标准 AI 对战与 1 个任务 | AI 有胜机；任务可通关无软锁 | M5（M6 并行，不阻塞 M7） |
| M8 美术量产与发布 | W-ART/W-REL | 正式资产、设置、打包与发布验收 | Web 与 Windows 跑通两种形式 | M7 |

约定：

- 脚本路径遵循 [架构](../ARCHITECTURE.md) 的模块边界（`contracts` / `core` / `content` / `render` / `ui` / `app` / `tools`）；禁止跨层反向依赖。`tools/` 基准脚本若需直接驱动 `core`，先按 M1-06 完成 Q-22 的 ADR 修订，不直接越界。
- 文件产出约定：每个文件只在一个 Issue 首次新建；后续里程碑只做「增量修改/追加」，避免并行 PR 冲突。
- 测试分四类：单元（`tests/unit/`）、黄金场景（`tests/golden/`）、浏览器（`tests/e2e/`）、不变量与基准（随单元或 `tools/` 报告）；每完成一个 Issue 即在 [验收矩阵](verification-matrix.md) 登记证据。
- 所有数值以系统规格与 [游戏规则草案](../design/01-game-design.md) 的“已确认（待实机/试玩验证）”口径为准，不在实现中另造数值；工作包正文中的数字是当前草案快照，不是独立事实源，M0-01 数值锁定后必须在同一 PR 同步回写本表相关行（见 [策划阶段清单](01-planning-phase.md) §2.1 D-03 适用范围与优先级）。

## M0 策划收口

> 目标：把首版开工所需的规则、数值核验或降级结论、接口细节与美术清单全部落成可核验文档。
> 前置：无。完成即进入 [策划阶段退出核对](01-planning-phase.md)。
> 验收口径：`pnpm run check:repo` 只校验状态行、二级标题、占位符正则与本地链接存在性，不校验语义；M0 的语义验收以人工评审清单与退出对照表为准（见 [策划阶段清单](01-planning-phase.md) §4）。

| Issue | 主题 | 脚本 / 文件与功能 | 测试与验收 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M0-01 | 原版资料条目、数值核验与降级 | 按 [策划阶段清单](01-planning-phase.md) §2.1 执行规则，用 `scripts/reference-search.mjs` 检索本地 KMR 快照与本地手册缓存（`.reference/manual/`，若已合法导入）；产出 `docs/reference/kam-remake/` 的 `KMR-*` 条目与 `docs/reference/original/` 的 `ORIG-*` 原版一手/实机记录（原创文字与自绘记录表，不入库游戏截图；目录随首批条目创建）；回写数值表并同步回写本表数字；不新增运行时脚本 | 人工评审清单（维护者）：① 覆盖矩阵每条目有资料条目或明确「无可用资料，属于原创设计」；② 每条数值有来源列与验证状态列；③ 每个未知项有降级结论（[开放问题](open-questions.md) §2 降级列）；`pnpm run check:repo` 仅作格式与本地链接校验 | S1–S6 的规则与数值有据可查或明确降级，避免凭空数值 | 未开始 |
| M0-02 | ADR-0004/0005 实现细节定稿 | 将序列化格式、哈希算法、迁移清单、可作弊记录规则写入 `docs/design/systems/simulation-core.md`、`content-registry.md` 的设计注记；将 ID 合法字符、保留字与 `base:` 迁移清单写入 `content-registry.md`；涉及补充或澄清已接受 ADR 结论的（可作弊开关语义、命名空间字符集冲突）以新 ADR 提案记录，**不修改 Accepted ADR 正文**；定稿 Q-17a（B1 前置项）；提出 `tools/` 依赖边界 ADR 提案（Q-22）与 hand 阵营模型公共契约 ADR 提案（如确认需入契约）；不改运行时代码 | 人工评审记录（维护者签字或 Issue 评论链接）；`pnpm run check:repo` 仅校验文档格式与本地链接（不代替语义评审） | B1/B2 编码前无“实现前再定”的阻塞；Q-17a 关闭 | 未开始 |
| M0-03 | 首版内容与美术规格锁定 | 补全 `ai-standard.md`、`versus-mode.md`、`mission-mode.md` 的目标/胜负/教学步骤（含学堂招募）；在系统规格与内容清单落定采集链（树木/农田/矿藏→岗位工人）、金币链（金矿资源点→金矿/铸币→金币）、兵源转化（学堂招募平民→兵营消耗平民与装备训练士兵）；锁定初始默认键位与缩放范围（[UX_CONTROLS](../UX_CONTROLS.md)）；在 `docs/plan/assets-inventory.md` 与 `art-pipeline.md` 锁定分族逐件范围与工序；完成名称与商标初步检索并记录结论（品牌标题进 UI 前） | 人工评审清单（维护者）：内容规格、美术清单与名称检索记录齐备；`pnpm run check:repo` 仅作结构校验 | 首版 AI、任务、地图、经济链与美术范围可估算，不做边做边改 | 未开始 |
| M0-04 | 策划退出核对 | 更新 `docs/plan/README.md` 看板与 `docs/plan/01-planning-phase.md` 退出核对表；逐条填写人工评审结论（评审人、日期、验收对象与结果） | 人工退出对照表：阻塞 M1/M2 的开放问题全部关闭或有维护者签字的降级结论；13 份规格 §3.2 无「已确认」条目、全局 Q 编号无跨文件冲突；覆盖矩阵目标路径与真实文件一致；`pnpm check` 全绿（仅证明格式与门禁，不替代语义评审） | 正式启动 M1（B1），不带着未决问题写代码；B0 已在策划阶段落地并持续维护 | 未开始 |
| M0-05 | 文档一致性检查脚本（自动化兜底） | 新增 `scripts/check-doc-consistency.mjs` 与 `package.json` 脚本；校验四态枚举、`3.2 草案提议` 小节不得出现「已确认」、覆盖矩阵目标路径与真实文件一致、全局 Q 编号唯一且各规格引用一致 | `tests/unit/check-doc-consistency.test.ts`（通过路径与失败路径）；`pnpm check` 全绿 | 把可机检的文档一致性固定下来，不靠人工抽查兜底 | 未开始 |

## M1 工程与权威模拟底座（B0/B1）

> 目标：纯 TypeScript 权威核心可脱离浏览器运行——固定步长、命令队列、确定性 PRNG、状态哈希、存读档一致、阵营归属与模块依赖边界。
> 完成标志：同一初始状态、种子与命令序列产生相同哈希；任意 tick 存读档继续与不中断一致。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M1-01 | 共享契约与依赖边界门禁 | `src/contracts/ids.ts`（`NamespaceId`、`ContentId` 类型、解析与 `isValidContentId`、`assertBaseNamespace` 完整校验，含保留命名空间 `base`）、`commands.ts`（命令与拒绝事件类型，命令带发送方 `HandId`）、`events.ts`、`snapshot.ts`、`world.ts`（阵营表与 `HandId` 归属字段）、`reservations.ts`（货物/材料预留共享类型：预留 ID、货物、数量、`HandId`、来源/目标与状态）；`eslint.config.js` 按 [架构](../ARCHITECTURE.md) 分层表完整配置依赖边界：`contracts` 无运行时依赖，`core` 仅 `contracts`，`content` 仅 `contracts` 且禁 `core`/加载副作用，`render` 允许 `contracts`+PixiJS，`ui` 允许 `contracts`+React，`app` 为唯一组合根，`tools` 仅 `contracts`/`content`/Node API；覆盖 `src/` 根文件 | `tests/unit/contracts.test.ts`（ID 解析、非法字符与保留字、命令/事件类型、`HandId` 归属校验）；`pnpm lint` 验证越界导入会被拒绝 | 稳定契约单一来源，阵营归属与预留类型从 B1 起存在，防止后续层反向依赖 | 未开始 |
| M1-02 | 固定步长时钟与命令队列 | `src/core/clock.ts` 保留 `SIMULATION_HZ`/`TICK_MS`/`ticksToMilliseconds`，新增 `createClock`、`advanceTicks`；`src/core/command-queue.ts` 实现 `enqueue`、`validateAndDrain`、`reject`，命令下一 tick 执行、非法命令只产生拒绝事件（可作弊标记与总开关按 M0-02 定稿的 Q-17a 实现，普通非法命令始终拒绝） | `tests/unit/clock.test.ts`（既有测试扩展暂停/调速）；`tests/unit/command-queue.test.ts`（入队顺序、非法命令不改变状态、拒绝事件） | 输入只走命令队列，单 tick 规则不被速度档改变 | 未开始 |
| M1-03 | 种子 PRNG、定点与状态哈希 | `src/core/prng.ts`（`createPrng`、`nextUint32`、`getState`/`setState`）；`src/core/fixed.ts`（整数/定点结算工具）；`src/core/state-hash.ts`（`serializeCanonical`、`hashWorld`，只覆盖权威状态，含阵营表、库存归属与作弊开关状态） | `tests/unit/prng.test.ts`（同种子同序列、状态复原）；`tests/unit/state-hash.test.ts`（键序无关、RNG/实体变化触发哈希变化、不接受 `Math.random`） | 消除平台与隐藏随机，哈希可用于黄金场景与存读档比较 | 未开始 |
| M1-04 | tick 编排与只读快照 | `src/core/simulation.ts`（`createSimulation`、`step`，固定顺序**槽位注册表**：命令校验→道路/施工→生产→物流→移动→战斗→胜负，各系统向槽位注册、未注册槽位跳过）；`src/core/systems/` 系统注册；`src/core/snapshot.ts`（`buildSnapshot`，按稳定 ID 排序输出只读视图） | `tests/unit/simulation.test.ts`（槽位顺序固定、未注册槽位跳过、实体排序不依赖插入顺序、快照不可变）；`tests/golden/bootstrap.test.ts`（空地图固定 tick 哈希） | 同一 tick 内行为顺序确定、后续系统只注册槽位而不改写顺序常量、外部只见只读快照 | 未开始 |
| M1-05 | 存档序列化、迁移与一致性 | `src/core/save.ts`（`serialize`、`deserialize`、`validateSave`）、`src/core/migrate.ts`（`migrateSave` 与迁移注册表）；存档含 schema 版本、内容版本、地图 ID、种子、tick、RNG 状态、阵营表与各阵营库存、作弊开关状态（按 M0-02）、完整模拟状态与设置；序列化内容 ID 按 ADR-0005 校验；读档不信任输入 | `tests/unit/save.test.ts`（往返一致、版本/范围错误可恢复）；`tests/golden/save-load.test.ts`（任意 tick 存读档后继续哈希一致）；`tests/fixtures/saves/` 迁移样本 | 存读档不改变进行中的规则结果，为后续迁移留接口 | 未开始 |
| M1-06 | B1 基准与工程门禁 | `tools/bench-tick.mjs`（生成基准场景、测单 tick p95 与内存、输出报告）；若需直接 import `core`，先完成 Q-22 的 ADR 修订（不直接越界）；`scripts/check-repo.mjs` 同步必需文件；`package.json` 增加基准命令 | `pnpm run check:repo`、`pnpm check`；基准报告写入 `docs/plan/verification-matrix.md` 证据 | 20 Hz 核心性能可度量，避免后期才发现架构瓶颈 | 未开始 |

## M2 内容与表现底座（B2/B3）

> 目标：内容数据全部经命名空间注册表加载校验；等距渲染、相机、拾取、HUD 输入与存储跑通，能显示占位世界。
> 完成标志：本体内容与地图数据加载通过；1080p 可平移缩放、拾取准确、HUD 按节流更新；浏览器测试与资产校验入口已就绪。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M2-00 | 浏览器测试与占位资产校验前置 | `playwright.config.ts`（`webServer` 使用 `vite` 开发服务器或构建后 `vite preview`，在配置中固化）、`package.json` 增加 `@playwright/test` 依赖与 `test:e2e` 脚本、`tests/e2e/` 公共夹具；`.github/workflows/quality.yml` 增加 Chromium 安装并运行 e2e；`pnpm check` 顺序调整为在 `build` 之后执行 e2e；同步 `THIRD_PARTY_NOTICES.md` 与 `pnpm-lock.yaml`。同时新增 `tools/validate-assets.mjs` 基础校验（`assets.json` 全部必填字段、ID 唯一与 kebab-case、来源/运行路径文件存在、许可证证据路径存在、`status` 枚举合法）与 `assets.json` 占位登记入口，并纳入 `package.json` 脚本 | 最小 e2e 冒烟在本地与 CI 可运行；`tests/unit/validate-assets.test.ts`（缺字段/路径/许可证/非法 `status` 的失败路径）；`pnpm run check:repo` 全绿 | M2 起所有 e2e 用例有真实运行环境与 CI 入口；首个占位入库前资产登记校验已生效 | 未开始 |
| M2-01 | 命名空间 ID 与内容注册表 | `src/content/registry.ts`（`createRegistry`、`register`、`get`、`listByFamily`、`freeze`）；`src/content/validate.ts`（`validateContentPack`、`validateReferences`）；`tools/validate-content.mjs` 输出加载诊断；ID 校验复用 M1-01 的 `isValidContentId` 与 `assertBaseNamespace`（不重复新建） | `tests/unit/content-registry.test.ts`（重复 ID、未知引用、非法命名空间、`base` 保留命名空间禁止模组占用、确定性注册顺序） | 内容从零按 `命名空间:名称` 管理，后续模组与编辑器无需改核心契约 | 未开始 |
| M2-02 | 本体内容包与地图/任务纯数据格式 | `src/content/goods.ts`（含金币、军备链货物）、`buildings.ts`（仓库、民居、工坊、学堂、食堂、兵营、金矿、铸币等骨架）、`units.ts`、`recipes.ts`（含原木→木板、小麦→面粉→面包、军备、金矿→金币）、`terrain.ts`；`src/content/maps/versus-01.ts` 与 `src/content/missions/tutorial-01.ts` 的纯数据骨架（本 Issue 是两文件唯一新建归属；后续 M7-04/M7-05 只做增量填充）；不引入脚本语言 | `tests/unit/content-pack.test.ts`（本体内容全部过 schema、地图与任务引用完整、排序稳定） | 地图/任务与运行时共用可编辑的数据格式，为后续编辑器留余量 | 未开始 |
| M2-03 | 等距网格、相机与拾取 | `src/render/iso.ts`（`tileToScreen`、`screenToTile`）、`camera.ts`（`pan`、`zoomAt`、`visibleBounds`，缩放范围使用 [UX_CONTROLS](../UX_CONTROLS.md) 已定初值 0.75×–2×）、`picker.ts`（`pickTile`、`pickEntity`）、`scene.ts`（占位图层） | `tests/unit/iso.test.ts`、`tests/unit/camera.test.ts`（往返精度、缩放边界）；`tests/e2e/iso-pick.spec.ts`（1080p 平移缩放与点选） | 等距世界可读、点击命中准确，不把逻辑坐标写进渲染层 | 未开始 |
| M2-04 | PixiJS 渲染管线与资产接入 | `src/render/renderer.ts`（`createRenderer`、`resize`、`renderFrame`）、`atlas.ts`（`loadAtlas`、`getTexture`）、`sprite-pool.ts`、`depth.ts`（稳定深度排序）；占位资产按 M2-00 的 `validate-assets.mjs` 登记 `assets.json`（`status: planned`，发布打包过滤排除） | `tests/unit/depth.test.ts`、`tests/unit/sprite-pool.test.ts`（重置与复用）；`tests/e2e/render-smoke.spec.ts`（占位场景截图基线） | 渲染可替换且池化，截图基线从底座阶段建立 | 未开始 |
| M2-05 | React HUD、输入、告警、本地化与存储适配 | `src/ui/hud.tsx`、`src/ui/alerts.tsx`、`src/ui/throttle.ts`（快照按 5–10 Hz 或脏标记更新）；`src/content/i18n/zh-CN.ts`（最小文案表，界面不硬编码字符串；格式与目录在 M2-05 前按 Q-15a 定稿）；`src/app/input.ts`（键鼠到命令映射，使用 [UX_CONTROLS](../UX_CONTROLS.md) 初始默认键位）、`storage.ts`（存档适配）、`audio.ts`（占位静音适配）、`bootstrap.ts`（组合根）；**迁移现有 `src/App.tsx`**：把根级硬编码页面迁入 `src/app`/`src/ui` 组合根、更新 `src/main.tsx` 入口并清理旧硬编码文案（`src/styles.css` 同步） | `tests/unit/throttle.test.ts`、`tests/unit/input.test.ts`（选择/取消/暂停映射与初始键位断言、拒绝事件可见）、`tests/unit/i18n.test.ts`（键完整、无硬编码字符串检查）；`tests/e2e/hud-smoke.spec.ts`（HUD 更新与告警可读） | UI 只消费只读快照与命令，不承载规则；告警不只靠颜色；本地化结构从第一行界面代码留好 | 未开始 |

## M3 地形、道路与建造（S1/S2）

> 目标：地块、资源点、道路 4 向连通与入口判定、建筑解锁与施工状态机闭环；基础单位移动、搬运工与建筑工最小任务先行，材料逐件送达、取消返还、停工原因可读。
> 完成标志：断路可辨；施工材料守恒；缺料/断路/满仓均有可读原因。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M3-01 | 地图、地块与通行查询 | `src/core/map/tile-map.ts`（地块与占位读入）、`terrain-query.ts`（`isPassable`、`isBuildable`）、`resource-node.ts`（树木/石料/矿藏含金矿等资源点）；`src/content/terrain.ts` 增量定义地形家族 | `tests/unit/map-terrain.test.ts`（边界、不可通行、资源点确定性遍历）；`tests/fixtures/maps/` 最小地图 | 地图数据与查询稳定，为道路/建筑/寻路提供统一事实 | 未开始 |
| M3-02 | 道路铺设、4 向自动拼接与连通缓存 | `src/core/roads/road-graph.ts`（邻接与路段缓存）、`connectivity.ts`（连通分量与脏区域增量更新，唯一权威模块；M4-05 不再新建 `connectivity-cache.ts`）、`autotile.ts`（横竖 4 向掩码，斜向走阶梯式）、`road-system.ts`（处理 `placeRoad`/`removeRoad` 命令）；`src/contracts/commands.ts` 增量增道路命令 | `tests/unit/roads.test.ts`（仅 4 向连接、拆路触发连通变化、缓存失效）；`tests/unit/connectivity.test.ts`（多连通分量、断路不可达）；黄金场景 `tests/golden/roads.test.ts` | 道路网络与自动拼接正确，窄路/断路可被系统识别 | 未开始 |
| M3-03 | 建筑占地、入口与解锁链 | `src/core/buildings/placement.ts`（占地与重叠校验）、`entrance.ts`（入口点与道路邻接判定）、`unlock.ts`（解锁依赖与可用建筑列表，按 `HandId` 独立）、`building-system.ts`；`src/content/buildings.ts` 增量追加仓库等首版建筑（M2-02 已新建） | `tests/unit/placement.test.ts`（占位冲突、越界）；`tests/unit/unlock.test.ts`（依赖顺序、未解锁拒绝）；`tests/unit/entrance.test.ts`（无路入口阻断） | 建筑必须接入路网才能施工与运转，解锁链数据驱动且按阵营独立 | 未开始 |
| M3-04 | 施工状态机、取消与材料返还 | `src/core/construction/construction-state.ts`（地基→待料→施工→完成）、`construction-system.ts`（按 tick 推进、缺料/断路停工原因）、`material-reservation.ts`（施工材料预留与返还，复用 `src/contracts/reservations.ts` 共享类型）；支持取消施工命令；**依赖 M3-06 的搬运/建筑工最小任务**，黄金场景在 M3-06 之后验收 | `tests/unit/construction.test.ts`（状态转移、缺料/断路原因、取消返还）；`tests/unit/construction-invariants.test.ts`（材料守恒、无负库存、在途与预留不重复占用）；黄金场景 `tests/golden/construction.test.ts` | 建造过程可见、可取消、确定性且不凭空增减材料 | 未开始 |
| M3-05 | 仓库、库存与上限 | `src/core/inventory/inventory.ts`、`warehouse.ts`（合计容量 500 已确认，待实机核对；按 `HandId` 归属）、`limits.ts`（上限与溢出策略）；`src/contracts/snapshot.ts` 暴露库存只读视图（含 `HandId`） | `tests/unit/inventory.test.ts`（上限、负数拒绝、溢出/满仓事件、按阵营隔离）；`tests/unit/inventory-invariants.test.ts`（守恒） | 库存是守恒的单一事实来源，满仓可产生可读告警 | 未开始 |
| M3-06 | 基础单位移动、寻路与搬运/建筑工任务 | `src/core/units/unit.ts`、`movement.ts`（20 Hz 步进最小版）、`pathfinding.ts`（道路图缓存最小版）；`src/core/logistics/serf.ts`、`haul-task.ts`（取货→沿路→送达）；`src/core/construction/builder-task.ts`（赴工地→消耗送达材料推进施工→释放占用）；`src/contracts/commands.ts` 增量增建造/运输基础命令。人口来源：开局按地图数据预置固定数量的搬运工与建筑工（数量在 P-4/M0 锁定）；后续由学堂招募的平民分配转岗为搬运工/建筑工（草案，见 [population-food](../design/systems/population-food.md) 与 [units-movement](../design/systems/units-movement.md)） | `tests/unit/movement.test.ts`（最小移动/寻路）、`tests/unit/hauling.test.ts`（每次 1 件、无瞬移）、`tests/unit/builder-task.test.ts`（取料→施工→释放）；黄金场景 `tests/golden/construction-delivery.test.ts`（材料送达才施工） | 施工闭环在 M3 内可完成，不把半个 M4 提前塞进 M3 | 未开始 |

## M4 生产链与物流（S3/S4）

> 目标：采集、生产链、金币链、搬运工逐件运输、货物预留与分配、步行/拥堵/避让全部闭环；固定种子的货物流可回放。
> 完成标志：无瞬移、无负库存、无货物凭空增减；断路/缺料停工可恢复；目标规模性能达标。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M4-01 | 生产链与配方执行 | `src/core/production/production-system.ts`、`recipe-runner.ts`（按配方消耗输入、计时产出）、`stall-reason.ts`（缺料/缺工/断路/满仓）；`src/content/recipes.ts` 增量登记原木→木板、小麦→面粉→面包、金矿→金币等（金币为独立货币数值，不占仓库容量，计入所属 `HandId` 阵营账户） | `tests/unit/production.test.ts`（产出周期与停工/恢复）；`tests/golden/production-chain.test.ts`（固定种子下两段生产链哈希与库存快照） | 经济因果清楚：原料→加工→成品，中断即停、恢复即续 | 未开始 |
| M4-02 | 搬运工任务队列与逐件运输 | 在 M3-06 的 `serf.ts`/`haul-task.ts` 基础上增量扩展；新建 `src/core/logistics/transport-system.ts`（跨建筑任务派发、中断恢复与完成确认）；`src/contracts/commands.ts` 增量调整运输规则命令（若首版纳入） | `tests/unit/hauling.test.ts`（每次 1 件、无瞬移、送达更新库存与预留、中断恢复）；`tests/unit/hauling-invariants.test.ts`（货物守恒）；黄金场景 `tests/golden/hauling.test.ts` | 搬运逐件、路径可见、任务可中断并恢复，不出现瞬移与守恒破坏 | 未开始 |
| M4-03 | 货物预留与运输分配 | `src/core/logistics/reservation.ts`（预留/释放/取消，复用 `src/contracts/reservations.ts`）、`distribution.ts`（仓库与需求分配）、`priority.ts`（按货物与优先级规则）；与 `construction/material-reservation.ts` 共用 `contracts` 预留接口 | `tests/unit/reservation.test.ts`（同一货物不可重复预留、取消与断路释放）；`tests/unit/reservation-invariants.test.ts`（无死锁、无泄漏、在途与预留守恒） | 施工与生产争夺货物时不会重复占用或卡死 | 未开始 |
| M4-04 | 步行、寻路、拥堵与避让 | 在 M3-06 的 `unit.ts`/`movement.ts`/`pathfinding.ts` 基础上增量扩展；新建 `crowd.ts`（每格 1 单位、迎面相遇侧身多花 10 tick、可改道）；窄路降低移动效率 | `tests/unit/movement.test.ts`、`tests/unit/pathfinding.test.ts`（可达/不可达、缓存失效）；`tests/unit/crowd.test.ts`（相遇、改道、窄路效率差异）；黄金场景 `tests/golden/crowd.test.ts` | 拥堵与窄路代价可观察、可测试，队列有界 | 未开始 |
| M4-05 | 物流性能与长稳基准 | 增量优化 `src/core/roads/connectivity.ts`（不新建 `connectivity-cache.ts`）、新增 `flow-cache.ts`；`tools/bench-sim.mjs`（依赖边界按 Q-22 的 ADR 结论）场景达到 1,000 活动单位/150 建筑/2,000 格道路；输出单 tick p95、内存与分配采样报告 | 基准报告（20 Hz 下 p95 ≤ 8 ms 初始目标，未达标先优化或按数据走 ADR）；`tests/unit/cache.test.ts`（增量结果与全量一致） | 物流可扩展性有数据支撑，暴露瓶颈在处理而非架构 | 未开始 |
| M4-06 | 采集与资源点循环 | `src/core/resources/resource-node-state.ts`（资源点存量/生长）、`src/core/production/gather-system.ts`、`src/core/units/gather-task.ts`（伐木工/农夫/矿工等岗位：出行至资源点→采集与资源点状态变更→搬运回库）；`src/content/goods.ts`/`recipes.ts` 增量登记采集来源与岗位；`src/content/buildings.ts` 增量登记对应采集/生产建筑（伐木屋、农舍/麦田、矿场等） | `tests/unit/gather.test.ts`（资源点消耗/生长、岗位出行与采集）；黄金场景 `tests/golden/gather-chain.test.ts`（原木/小麦/石料/金矿从资源点到入库） | 原料有地图来源，资源点不是装饰，采集与加工链闭合 | 未开始 |

## M5 人口与军事（S5/S6）

> 目标：金币招募、学堂队列、饱食/进食/饿死、军备生产与训练、小队/阵型/士气与确定性战斗闭环。
> 完成标志：缺食饿死可测且约束人口；经济可转化为军队；固定种子战斗可回放。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M5-01 | 招募与学堂队列 | `src/core/population/recruit.ts`（金币 1/人、单位生成、扣减所属 `HandId` 金币账户）、`school.ts`（学堂建筑与队列 5，已确认待验证；队列按 `HandId` 独立）、`recruit-queue.ts`（顺序与取消退费规则）；`src/content/buildings.ts` 增量登记学堂/食堂/兵营；学堂招募产出平民（可分配为搬运工/建筑工或进入兵营训练）；金币来源为 M4-01/M4-06 的金矿→铸币链 | `tests/unit/recruit.test.ts`（金币不足拒绝、队列上限、生成的人形单位带饱食状态与 `HandId`）；`tests/unit/recruit-queue.test.ts` | 人口由金币与学堂约束，新单位进入同一套核心规则 | 未开始 |
| M5-02 | 饱食、进食与饿死 | `src/core/population/hunger.ts`（20 分钟上限、低于 1/3 触发用餐，已确认待验证）、`meal.ts`（平民去食堂；军队由搬运工送粮）、`starvation.ts`（归零死亡）；营养/食物消耗产生事件 | `tests/unit/hunger.test.ts`（阈值触发、计时确定性）；`tests/unit/starvation.test.ts`（归零死亡与事件）；黄金场景 `tests/golden/starvation.test.ts` | 每个居民都要吃饭、缺粮会真实饿死，食物成为人口硬约束 | 未开始 |
| M5-03 | 军备生产、训练与装备 | `src/content/recipes.ts` 增量增铁/武器等军备链；`src/content/units.ts` 增量定义基础兵种；`src/content/buildings.ts` 增量登记兵营；`src/core/military/equipment.ts`（装备消耗与归属，绑定到具体单位）、`training.ts`（兵营消耗学堂招募的平民 + 装备训练为士兵；兵源不足或装备不足停工） | `tests/unit/equipment.test.ts`、`tests/unit/training.test.ts`（兵源不足/缺装备停工、训练产出单位、装备归属）；`tests/golden/equipment-chain.test.ts` | 经济产出可转化为军队，兵源转化与装备消耗可追溯 | 未开始 |
| M5-04 | 小队、阵型、士气与确定性战斗 | `src/core/military/squad.ts`（编组与稳定 ID）、`formation.ts`（阵型位置）、`morale.ts`（士气与溃退）、`combat.ts`（伤害/攻防结算，整数或定点）、`combat-system.ts`（注册到 M1-04 固定顺序槽位） | `tests/unit/combat.test.ts`（边界、地形与阵型修正、确定性）；`tests/unit/morale.test.ts`；黄金场景 `tests/golden/battle-seed.test.ts`（固定种子回放哈希） | 战斗结果可复现、战损反馈生产，不引入不可测的英雄单位 | 未开始 |
| M5-05 | 经济—军事联动验收场景 | `tests/golden/military-economy.test.ts`、`tests/fixtures/maps/military-economy.ts`（固定命令序列：采集→金币→建房→生产→招募→训练→交战）；确认各系统已注册到 M1-04 预留槽位，不改写顺序常量 | 黄金场景断言关键库存/人口/战损与最终哈希；不变量测试贯穿全场景 | 验证“经济转军队、战损反馈经济”的完整闭环 | 未开始 |

## M6 官方修改器页面（横向）

> 目标：可呼出修改器页面，经可作弊命令通道修改仓库数量（增/减/锁定）并 1 tick 完成生产与建造；默认模式规则不受影响。
> 完成标志：作弊操作走命令队列在 tick 边界生效；默认模式非法命令仍被拒绝；开关、锁定与操作可存读档复现。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M6-01 | 可作弊命令通道 | 按 M0-02 定稿的 Q-17a 实现：作弊模式总开关为 `core` 权威状态（经命令切换并纳入存档与状态哈希），仅可作弊命令在开关开启时放行、普通非法命令始终拒绝；`src/contracts/commands.ts` 增加命令可作弊标记与类型；`src/core/command-queue.ts` 的 `validateCommand` 对可作弊命令在通道允许时放行、仍入队下一 tick；`src/core/events.ts` 输出作弊执行结果事件 | `tests/unit/cheat-command.test.ts`（默认模式非法命令拒绝、可作弊放行、普通非法命令在开关开启时仍拒绝、仍受 tick 边界约束、回放一致） | 兑现 ADR-0004 第 13 条，不绕过命令队列 | 未开始 |
| M6-02 | 仓库数量增/减/锁定 | `src/core/cheat/warehouse-cheat.ts`（按 `HandId` 指定目标阵营仓库、设置/增减数量、非法值夹取或拒绝）、`stock-lock.ts`（锁定语义按 Q-17b 在 M6 前定稿）；`src/contracts/snapshot.ts` 暴露锁定状态 | `tests/unit/warehouse-cheat.test.ts`（增减、负数/上限、锁定保持、解锁恢复、按阵营隔离）；黄金场景 `tests/golden/cheat-lock.test.ts` | 仓库数量可被精确修改与锁定，且状态可保存复现 | 未开始 |
| M6-03 | 1 tick 完成生产与建造 | `src/core/cheat/instant-production.ts`、`instant-construction.ts`（将生产/施工计时推进到完成并触发正常结算；材料是否消耗按 Q-17b 在 M6 前定稿）；接入 M4-01 生产系统与 M3-04 施工系统 | `tests/unit/instant.test.ts`（1 tick 完成、材料规则、不破坏默认模式守恒断言）；黄金场景 `tests/golden/cheat-instant.test.ts` | 调试与自助修改可立即完成生产建造，同时不污染常规测试 | 未开始 |
| M6-04 | 修改器页面与呼出交互 | `src/ui/cheat-console.tsx`（仓库列表、增减/锁定、一键完成按钮、启用状态提示）、`src/app/bootstrap.ts` 接线、`src/app/input.ts` 呼出键位（按 Q-17b 在 M6 前定稿）；默认关闭 | `tests/e2e/cheat-console.spec.ts`（呼出、修改、锁定、1 tick 完成、关闭后恢复默认拒绝） | 玩家与调试者可用的可呼出官方修改器页面 | 未开始 |

## M7 对战与任务模式（P）

> 目标：在同一套确定性核心上跑通「标准难度 AI + 1 张对战地图」与「1 个任务 + 教学引导」两种形式。
> 完成标志：AI 在测试对局中确有胜机；任务可通关无软锁；胜负判定、存读档与重开不绕过规则。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M7-01 | 模式状态、胜负判定与重开 | `src/core/mode/game-mode.ts`（模式注册与状态）、`victory.ts`（对战/任务胜负条件统一接口）、`restart.ts`（确定性重开）；`src/core/save.ts` 增量保存模式、双方 `HandId` 状态与胜负状态 | `tests/unit/victory.test.ts`（胜负幂等、离线/读档后不绕过）；黄金场景 `tests/golden/restart.test.ts`（重开与初始状态哈希一致） | 两种形式共用胜负与重开语义，避免各写一套规则 | 未开始 |
| M7-02 | 标准难度 AI 经济与建军 | `src/core/ai/commander.ts`（指挥官决策循环）、`economy-planner.ts`（资源/建筑规划）、`build-order.ts`（解锁链内建造顺序）、`production-planner.ts`（生产与招募）；只使用玩家同款命令并绑定 AI 方 `HandId`；金币与兵源按 M4-01/M4-06 金币链、M5-01/M5-03 兵源转化 | `tests/unit/ai-economy.test.ts`（无非法命令、能完成基础建筑/生产/招募）；黄金场景 `tests/golden/ai-economy.test.ts` | AI 具备完整经济与建军能力，不是靶子 | 未开始 |
| M7-03 | AI 攻击决策与真实胜机 | `src/core/ai/attack-planner.ts`、`tactics.ts`、`score.ts`（攻击时机与目标评分，参考 `KMR-WIKI:AI@b6302ab` 原则但数值原创）；与小队/战斗系统联动 | 黄金场景 `tests/golden/ai-vs-ai.test.ts`（固定种子分出胜负或明确平局条件）、`tests/golden/ai-vs-scripted.test.ts`（AI 对固定脚本能取胜）；`tests/unit/ai-decisions.test.ts`（确定性） | 证明标准难度 AI 存在真实获胜可能，且决策可回放 | 未开始 |
| M7-04 | 对战模式与首版地图 | `src/core/mode/versus.ts`（对战初始化、结束条件、双方开局仓库/资源点按 `HandId` 独立）、`src/content/maps/versus-01.ts` 增量填充（新建归 M2-02）、`src/app/bootstrap.ts` 模式入口；存档/重开接入 | 黄金场景 `tests/golden/versus.test.ts`（固定命令序列打到分出胜负）；`tests/e2e/versus.spec.ts`（开局、操作、结束、重开） | 对战模式从开局到胜负完整可玩 | 未开始 |
| M7-05 | 任务模式与教学引导 | `src/core/mission/mission-system.ts`（目标与触发器，不含通用脚本语言）、`objectives.ts`、`triggers.ts`、`actions.ts`；`src/content/missions/tutorial-01.ts` 增量填充（新建归 M2-02）；`src/ui/objectives-panel.tsx`；教学步骤含学堂招募（Q-16 已闭环） | `tests/unit/mission.test.ts`（目标状态、触发器幂等、失败可理解）；黄金场景 `tests/golden/mission-walkthrough.test.ts`（脚本化通关路径）；`tests/e2e/mission.spec.ts`（玩家按提示通关、无软锁） | 首版任务可通关、可失败、教学覆盖完整循环 | 未开始 |

## M8 美术量产与发布（W-ART/W-REL）

> 目标：占位资产全部替换为可读性达标的正式资产；设置、键位、本地化、音频接入；Web 与 Windows（Electron）均可运行两种形式。
> 完成标志：50%/100%/200% 可读性评审通过；来源与许可证齐全；Web 与 Windows 首发验收通过。

| Issue | 主题 | 脚本 / 文件与功能 | 测试 | 达成目的 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M8-01 | 资产图集元数据与替换专项校验 | `assets/manifest/assets.json` 登记占位替换与正式资产；`tools/validate-assets.mjs` 增量扩展（图集元数据、替换后旧条目 `deprecated`；基础字段/路径/许可证校验已在 M2-00 落地）；`package.json` 资产校验命令已在 M2-00 加入 | `tests/unit/validate-assets.test.ts`（图集元数据与替换失败路径）；`pnpm run check:repo` 全绿 | 占位与正式资产都可追溯，杜绝来源不明素材 | 未开始 |
| M8-02 | 首批样张与正式资产量产 | 按 `docs/plan/assets-inventory.md` 与 `art-pipeline.md` 产出 `assets/source/`、`assets/runtime/`（地形、道路全集、建筑全状态、角色动画、货物图标、UI）；`tools/build-atlas.mjs` 生成图集与元数据（锚点、占地、入口、留白）；Git LFS 管理大文件；**子任务**：正式样张评审通过时确定视觉回归阈值与基线管理方式（关闭 Q-15b 视觉阈值项） | 资产校验脚本通过；50%/100%/200% 组合场景截图评审记录；`tests/e2e/visual.spec.ts` 在已定视觉回归阈值内 | 首版美术可读性与风格统一，替换占位不破坏拾取与深度排序 | 未开始 |
| M8-03 | 音频资产与适配 | `assets/runtime/audio/` 首批音效（建造、搬运/生产、界面告警等）；`src/app/audio.ts` 补齐分类音量与静音；音频登记进 `assets.json`；指导格式在首个资产落地时锁定 | `tests/e2e/audio-smoke.spec.ts`（静音/音量设置、无控制台错误）；资产清单校验 | 音频来源合规、可关闭，不阻塞核心操作 | 未开始 |
| M8-04 | 设置、键位、本地化扩展与可访问性 | `src/ui/settings/`（音量、缩放、键位重绑定、暂停/调速选项）、`src/content/i18n/zh-CN.ts` 增量扩展（最小文案表与无硬编码字符串检查已在 M2-05 落地）、`src/app/storage.ts` 持久化；`src/app/input.ts` 支持重绑定 | `tests/unit/settings.test.ts`、`tests/unit/i18n.test.ts`（键完整、无硬编码字符串检查）；`tests/e2e/settings.spec.ts`（保存后重开仍生效） | 设置可持久化、键位可重绑定、多语言可扩展 | 未开始 |
| M8-05 | Electron 打包与首发验收 | `electron/main.ts`、`electron/preload.ts`（`contextIsolation: true`、`nodeIntegration: false` 的最小 IPC）、主进程/preload 独立编译步骤与产物目录、打包器选型 ADR 与依赖声明（`electron`、打包器及 `THIRD_PARTY_NOTICES.md`、`pnpm-lock.yaml`）；`tsconfig.json` 覆盖 `electron/` 与 `playwright.config.ts`；`tools/verify-release.mjs`；CI 拆两条：Ubuntu 上 Web 构建产物启动冒烟（`vite preview`）与 `windows-latest` 上 Windows 包启动冒烟；名称与素材合规终检（初步检索已在 M0-03 完成） | Web 与 Windows 各运行一遍两种形式的发布验收清单；CI 两条启动冒烟通过；`pnpm check` 全绿 | 首版可在 Web 与 Windows 交付，许可证与名称合规闭环 | 未开始 |

## 依赖与并行说明

- **关键路径**：M0 → M1 → M2 → M3 → M4 → M5 → M7 → M8；M6 在 M4 完成后与 M5/M7 并行（不阻塞 M7）。
- **可并行**：美术风格探索可与 M1 并行（不产出 M0 结论）；M0-03 规格锁定与 M0-04 仍在 M1 前完成；M2-04/M2-05 渲染与 HUD 可拆给不同 PR；M8-01/M8-02 资产制作可在 M3 起并行推进（占位先行），但正式量产以规则稳定为前提。
- **门禁**：每个 Issue 一个分支/PR，正文 `Closes #<issue>`；完成即更新本表状态、[验收矩阵](verification-matrix.md) 证据与 [更新日志](../../CHANGELOG.md)；`pnpm check` 全绿方可合并。

## 当前阻塞

- M0 剩余数值核验与降级结论、ADR 实现细节（写入规格或新 ADR 提案）、首版内容/美术规格、Q-17a、Q-19、Q-22（见 [开放问题](open-questions.md)）；M1–M8 在对应阻塞解决前保持“未开始”。
- M6 等待 Q-17b（呼出键位、锁定语义、1 tick 完成是否消耗材料、是否仅限单人）。
- M7 等待对战地图、标准难度 AI 行为边界、任务目标与教学步骤锁定（P-5）。

## 相关文档

- [计划总览](README.md) · [策划阶段清单](01-planning-phase.md) · [后续开发候选池](03-follow-up.md)
- [验收矩阵](verification-matrix.md) · [开放问题](open-questions.md) · [路线图](../ROADMAP.md)
- [架构](../ARCHITECTURE.md) · [系统规格目录](README.md) · [测试与基准基线](../TEST_AND_BENCHMARK.md)
- [计划审查意见（2026-12-28）](review-2026-12-28.md)
