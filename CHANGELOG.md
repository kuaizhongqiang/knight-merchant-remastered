# 更新日志

本文件记录用户可见或工程上重要的变更。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。0.x 阶段玩法、内容与存档格式仍可能不兼容地调整。

## [Unreleased]

### Added

- 建立仓库基线：项目 README、贡献指南、游戏概念、架构基线、技术选型 ADR、路线图、美术方向、素材政策与更新日志。
- 增加零依赖的仓库自检脚本与 GitHub Actions 工作流，校验必需文件、换行与空白格式、本地链接和包元数据。
- 统一使用 pnpm、Git LFS 与 Conventional Commits，并明确分支、PR、素材来源与质量门禁。
- 写入四条仓库硬规则：只通过 PR + 合并进入 `main`、PR 必须关联真实打开的 Issue、先建分支再工作、必需门禁必须通过；新增 [AGENTS.md](AGENTS.md) 与 [仓库治理](docs/GOVERNANCE.md)。
- 增加 `.githooks` 本地钩子与 `pnpm run setup:git`：拒绝在 `main` 上提交与直接推送，并在提交前运行仓库自检。
- 增加 `PR policy` 工作流与 `pr-policy.mjs`，校验 PR 正文中的 `Closes #N` 并确认关联的是本仓库真实、打开、非 PR 的 Issue。
- `main` 启用规则集：必须经 PR、必需检查为 `repo-check` 与 `issue-link`、分支保持最新、线性历史、仅允许 Squash 合并、禁止强推与删除，无绕过主体。
- 新增 [ADR-0002](docs/adr/0002-tech-baseline.md) 与 [ADR-0003](docs/adr/0003-runtime-memory-and-ai.md)：确定 TypeScript 主语言、Web + Windows（Electron）发布基线、低分配运行时与 AI 行为/可观察性策略；ADR-0001 标记为被取代。
- 拉取并锁定 M1 基础依赖：React 19.3、ReactDOM、PixiJS 8.24、TypeScript 6.0、Vite 8.4、Vitest 5.1、ESLint 10、Prettier 3.10 等；新增最小 Vite + React + TypeScript 页面、20 Hz 模拟时钟模块与单元测试。
- 新增 `quality` CI 工作流与本地命令：`pnpm dev`、`pnpm check`、`pnpm lint`、`pnpm format:check`、`pnpm typecheck`、`pnpm test`、`pnpm build`。
- 新增 [设计文档索引](docs/design/README.md) 与游戏规则、模组、原作查证三份整理文档：记录维护者已确认的招募/进食/饥饿、窄路效率与模组方向；所有机制与数值草案保留“未确认”标注，并列出复核缺口。
- 新增 [Proposed ADR-0004（确定性与存档）](docs/adr/0004-simulation-and-save.md) 与 [Proposed ADR-0005（内容命名空间）](docs/adr/0005-content-namespace.md)；编号由交接文档的 0002/0003 顺延，状态保持 Proposed。
- 新增 [原版资料库](docs/reference/README.md) 与 KaM Remake 资料框架：资料库索引与引用规范、项目总览、仓库 Docs / Wiki / 源码目录来源地图、固定快照（仓库 `5a192b5`、Wiki `b6302ab`）与系统覆盖矩阵；只做事实摘要与链接引用，不复制 KaM Remake 的代码、Wiki 原文、数据表或素材。
- 新增 [复刻设计文档体系与写作规范](docs/design/00-document-system.md)、[系统规格模板](docs/design/_template-system-spec.md) 与 [资料条目模板](docs/reference/_template.md)：明确“资料事实 vs 我们的设计”分层、状态标记、从资料到决定的流程与追溯方式。
- 新增本地资料库缓存与离线检索：`pnpm run reference:sync` 按固定快照（仓库 `5a192b5`、Wiki `b6302ab`）把 KaM Remake 的 `Docs/` 下全部文档（仓库文档 50 个，含 PDF/DOCX/ZIP/MAP/DAT/PNG 等 12 个二进制与 4 个 HTML、1 个 CSS）与 Wiki Markdown（38 页）下载到被 gitignore 的 `.reference/kam-remake/` 并生成哈希清单；`pnpm run reference:search -- <关键词>` 离线按行检索，支持 `--limit`、`--context`、`--file`、`--case-sensitive`。原始文件不提交、不随包分发，用法与许可边界见 [本地资料缓存与离线检索](docs/reference/kam-remake/local-search.md)。
- 本地缓存支持 PDF/DOCX 文本抽取：新增 `scripts/reference-extract.py`，把 `instruction.pdf`（3 页动态地图教程）与 `instruction.docx` 抽取为 `extracted/` 下可检索纯文本并纳入 `reference:search`（本机可选 PyMuPDF / python-docx 或 pdftotext / pandoc；缺失时警告并保留原文件）；抽取文本按源文件哈希复用，原文与抽取文本均不入库、不随包分发。
- 新增原版手册本地缓存（仅本机、不入库）：`pnpm run reference:manual -- --file <路径>` 或 `--url <http(s) URL>` 把合法持有的手册复制/下载到 `.reference/manual/` 并抽取 PDF/DOCX 文本，记录 sha256、来源与提取结果；`reference:search -- <关键词> --file manual` 可离线检索。官方/正版渠道调研（GOG 购买版本含 69 页 Manual 附加项；Steam、TopWare 官网未发现手册下载；社区站不作默认来源）与使用边界见 [原版手册（仅本地）](docs/reference/original-manual.md)。
- 补齐未明确列明的工程基线文档：[命名、术语与本地化基线](docs/design/04-naming-i18n.md)、[交互与操作基线](docs/UX_CONTROLS.md)、[测试与基准基线](docs/TEST_AND_BENCHMARK.md)、[音频方向](docs/AUDIO_DIRECTION.md)，以及资产登记实体 `assets/manifest/assets.json`、`licenses/`、`prompts/`；契约类规则定稿，数值、键位与基准测量值留空待实测，原作/KMR 对照均带来源锚点并标注未实机验证。
- `pnpm run check:repo` 增加轻量语义校验：检查基线文档的状态标记、正文结构与未填写占位符，校验 `assets.json` 的 schema 与索引导航同步，并新增对应通过/失败路径单元测试。
- 新增 4 组共 20 份实时计划文档（`docs/plan/` 8 份、`docs/design/systems/` 12 份）：三阶段执行与状态看板、策划阶段清单、首版逐层工作包、后续开发候选池、资产清单与工序手册、验收矩阵、开放问题清单，以及对应路线图 B1/B2、S1–S6、P 层的系统规格（四份设计注记并入对应规格）；同步文档索引、设计文档体系规划目录与 `check-repo` 必需文件/语义检查。所有涉及原作/KMR 的对照均带来源锚点并标注未实机验证，数值与键位留空待查证或拍板。
- 记录维护者 2026-12-28 对开放问题的裁决：接受 ADR-0005（`命名空间:名称` 生效）；ADR-0004 增补第 13 条「可作弊」（非法命令若可作弊则放过执行）；首版开发采用原版游戏规则与数值并同步修订素材政策 §6 边界；道路仅横竖 4 向、斜向阶梯式；确认招募/饱食/进食地点/搬运与拥堵草案数值；新增官方修改器页面规格（仓库数量可增/可减/可锁定、1 tick 完成生产与建造），同步游戏规则草案、架构、交互基线、路线图、系统规格与计划状态。
- 记录维护者 2026-12-28 接受 ADR-0004 全部提案内容（含可作弊条款）；确定性与存档、内容命名空间两份 ADR 均为 Accepted，实现细节（序列化格式、哈希算法、迁移清单）在 B1/B2 实现前细化；同步文档索引、系统规格与计划状态。
- 细化 [首版开发里程碑方案](docs/plan/02-first-release.md)：拆为 M0–M8 九个里程碑，每个里程碑列出 Issue 级的脚本/函数、测试与达成目的，并同步计划索引、策划阶段清单、后续开发与验收矩阵的引用口径。
- 新增 [docs/plan 计划审查意见（2026-12-28）](docs/plan/review-2026-12-28.md)：针对实时计划与上位文档、ADR、系统规格及门禁脚本交叉审查出的 20 项问题提出分级意见与修改建议（仅审查意见，不改动既定计划结论）。
- 新增 [docs/plan 第二轮审查意见](docs/plan/review-2026-12-28-round2.md)：对按第一轮审查修订后的计划与规格做复核（R-01～R-20 闭环对照），本轮发现的 25 个问题按「每个问题一个 Issue」拆为 #24～#48 独立 Issue 表达，文档提供总览与索引（仅审查意见，不改动既定计划结论）。
- 按第二轮计划审查意见（#23 / 跟踪 Issue `#49`）修订计划、13 份系统规格、上位基线与资料模板：规则类问题（Q-17a、Q-18～Q-26）统一记入 `open-questions.md` 待维护者拍板，不再把审查建议当已确认；落地已确认的工程/范围口径（M3 单向拓扑与 S1/S4a/S4b 归属、M2-02 最小内容集与内容 ID 首次登记表、M2-04 仅渲染冒烟、资产 `status`+`stage` 与发布过滤、资料模板兼容 ORIG、黄金场景系统子集与基线哈希变更规则、本地 ESLint 规则与 core 纯度机检、tools TS 执行方案 A、M0-05 前置并接入 `check:repo`、M8 发布验收前置 M6 全部验收通过）。
- 按审查意见 R-01..R-20 修订实时计划、系统规格与工程基线文档：M0 验收改为人工评审清单与退出对照表并补 M0-05 文档一致性脚本计划；补 D-03 适用范围与数值优先级、原版核验 `ORIG-*` 编号与降级矩阵、hand 阵营模型、采集/金币/兵源链路；修正 S2/S3/S4 依赖环（S4a/S4b 与 M3-06 基础单位/搬运/建筑工）与 M6/M7 前置、关键路径；拆分 Q-17a/Q-17b 与 Q-15a/Q-15b 并关闭 Q-16；Playwright 与占位资产校验前移为 M2-00、本地化表前移至 M2-05、Electron 编译/CI/名称预检补全；统一资产状态映射、覆盖矩阵路径与 13 份系统规格计数及状态口径（`docs/design/systems/` 现为 13 份，原 12 份 + 官方修改器页面规格）。

- 新增界面风格基线（`docs/design/05-ui-style-baseline.md`）与设计系统/token 规范（`docs/design/06-ui-design-system.md`）：固定 1920×1080 画布（原版 800×600 约 1.8× 高清复现），明确原版侧栏结构、界面/状态矩阵、材质/配色/排版、对比度与原创边界（Issue #53/#54）。
- 新增共享样式底座 `src/styles/token.css`、`base.css`、`components.css`、`app.css`、`index.css`；现有工程起始页迁移到统一 token 与共享 CSS，并新增 `tests/unit/style-tokens.test.ts` 守卫（锁定 1920×1080 画布，禁止 token 之外的颜色/字体硬编码）（Issue #54–#57）。
- 新增 `mockups/` 界面 Mockup 基座（固定 1920×1080 画框、状态切换、截图模式、自绘场景占位）与页面：组件样张、游戏内 HUD、建造/施工/生产、仓库/物流/招募/军队、流程页面、官方修改器与通用浮层；通过 `pnpm dev` 的 `/mockups/` 访问，工程与 Mockup 共用同一份 token 与组件样式（Issue #56/#58–#63）。
- 新增自绘 SVG 图标雪碧图占位 `mockups/shared/icons.svg`，按素材政策登记为 `planned` / `placeholder`（`assets/manifest/assets.json` 与提示词记录）。
- 新增美术资产机器可读计划表 [docs/plan/asset-plan.json](docs/plan/asset-plan.json) 与生成视图 [docs/plan/assets-inventory.md](docs/plan/assets-inventory.md)（Issue `#161`）：世界/界面两级结构、维度字典（含建筑 6 视觉态与 9 类停工原因、角色动作与代码阶段映射）与命名规则、P0 首批样张明细、114 条计划行的帧数/图集/显存估算、与 `assets.json` 的对账规则，以及字体未落地、mockup 图标不对齐、农民葡萄作业链、建筑状态与渲染层缺口等待确认清单；生成命令 `pnpm run assets:plan`。
- 内容与核心数据层对齐原版全集（Issue `#167`，关联 `#161`/`#163`）：`src/content` 追加原版 18 种货物 + 葡萄原料、15 栋建筑（原版 26 栋口径）、8 个平民职业与 8 个军事兵种、16 条配方及 zh-CN 文案，保留 `mint`/`smelter`/`weapon`/`soldier`/`archer` 兼容；`core/data.ts` 集中导出 `MILITARY_ROLES`/`SCHOOL_TRAINABLE_ROLES`/`GATHER_GOODS_BY_ROLE` 与判断函数并替换 5 处硬编码角色列表；`asset-plan.json`（v1.2）新增 179 条计划行、原版 13 动作/14 平民/9 兵种/26 建筑/28 货物基线、职业↔建筑作业矩阵、我方原创偏离与 P-4 待锁定清单，`render-asset-plan.mjs` 渲染新章节并重建视图。
- 美术资产计划 v2.0 补齐 Issue `#161` 剩余维度（2026-12-31）：`docs/plan/asset-plan.json` 新增 `releaseScope`（RS-01～RS-07 逐项锁定 25 职业 / 28 建筑 / 30 货物的首版纳入、原创替代与排除及原因/Issue）、`professionWorkflows`（25 单位状态序列→动作与 core 可触发审计）与 `buildingWorkModel`（28 栋运行态、hbsWood/hbsStone 建造阶段、屋内 haWork 序列、旗/火/烟叠加与偏离）；动作字典改为以原版 Unit.dat 13 动作类型为基线按职业取 11 个动作子集（6 类全身搬运改为 walk_booty/walk_booty2 + 30 货物世界精灵叠加、idle 派生自 walk 首帧、load/unload/hit/rout 标原创扩展、harvestGrapes 移除、attack 并入 work/spec、collapse 改名 die）；建筑改为 7 基础贴图态（constructing 拆 constructing_wood/constructing_stone）并新增 23 行屋内工作叠加 + 28 行旗/火/烟叠加；`professionAudit` 扩为 25 行，findings 更新至 F-20；重算后 230 条计划行 / 6804 帧（原始 RGBA 1459.1 MB、压缩粗算 364.8 MB），`render-asset-plan.mjs` 渲染新章节并重建视图。
- 资产计划 v2.1 复核修复（Issue `#174`～`#181`，2026-12-31）：清除 34 条资产行旧「待 P-4 锁定首版范围」并统一 `releaseScope`/`lockDecisions`/findings/open-questions 口径；`damaged` 与 `haFire` 随 `#164` 待决，首版改为 6 基础贴图态并不计损毁 28 帧/火 224 帧；修正 smelter 14 步与 barracks N+2 待定并加入序列步数校验；物料可达性补 versus-01 煤矿资源点 + 矿工采集 `base:coal`、武器铁匠铺 `base:pike_recipe` 与 `validateContentReachability` 校验；`base:bowman` 改名「长弓手」、`base:archer` 改名「通用弓手」；F-02 按 30 货物/28 建筑逐项重核并同步 #165；render 脚本改为按族页数求和（104 页）、动态帧尺寸/P0 范围/预算/Issue 编号、修正多帧行显示与重复链接；计划重算 232 条 / 6556 帧（原始 RGBA 1376.0 MB、压缩粗算 344.0 MB）。
- 渲染层与快照接入权威世界状态（Issue `#162`）：`WorldSnapshot` 新增 `world` 只读视图（本地玩家可见的地图/可见性/道路 16 掩码+3 态/建筑 6 基础贴图态/单位 8 方向与动作/资源点三态/小队），`buildSnapshot` 由 `world.domain` 与权威可见性构建并冻结；迷雾改为 `createFogFromVisibility` 直接消费快照可见性；场景图层扩为 `ground/road/building/unit/fog/overlay`，渲染按层分容器、稳定深度排序、精灵池与视口/迷雾剔除，优先按资产计划 `assetId` 取纹理并回退占位；新增 `src/app/world-entities.ts` 按资产计划 ID 映射道路/建筑（含 work/fx 叠加）/资源点/单位（含携带货物叠加）实体，`world-view` 改为快照驱动并暴露 e2e 数据属性；新增 `tests/unit/snapshot-world.test.ts`，更新 `tests/unit/fog.test.ts` 与 `tests/e2e/render-smoke.spec.ts`；资产计划 F-13 已解决；另修复告警 ID 含事件窗口下标、裁剪时导致 React 反复重建告警关闭按钮的问题（改为基于事件字段的稳定 ID，并在 `tests/unit/simulation.test.ts` 添加回归用例）。
- 职业作业审计缺口修复（Issue `#163`）：`versus-01` 新增葡萄与渔场资源点，农夫支持葡萄采集与耗尽后播种—收割周期（`sowing` 阶段、`resourceNodeStage` 三态），渔夫可采集 `base:fish`；新增 `SET_BARRACKS_UNIT` 命令与兵营 11 军事兵种训练入口（`bootstrap.recruitUnit`/CommandPanel 选择军事兵种即切换兵营训练目标，消耗新兵+对应装备经 `TRAINING_TICKS` 队列产出，`archer`/`knight` 等正常玩法可达）；远程兵种攻击无视目标阵型防御、骑兵冲锋攻击 +1（原创近似）；`SquadState.combatStatus` 与 `UnitState.lastHitTick` 可观察并纳入存档校验；Q-25 已编入小队士兵不再自行去食堂（未编组按平民规则）；同步 25 职业审计、工作流、releaseScope、findings（F-09/F-12/F-15 解决）与设计文档，新增 `tests/unit/profession-audit.test.ts`。
- 建筑状态与停工原因口径对齐（Issue `#164`）：决策归档 `damaged`/`haFire` 不进入首版（列为后续范围、首版不产出、不计帧，核心 `BuildingStatus` 保持 5 值不新增 `damaged`）；首版 6 基础贴图态（`foundation`/`waiting_materials`/`constructing_wood`/`constructing_stone`/`complete`/`stalled`）与 `waiting_materials`、`complete + stallReason` 归属写入 `docs/ART_DIRECTION.md`、`docs/design/systems/construction.md` 与 `docs/UX_CONTROLS.md` §3.1；9 类 `StallReason` 与 `icon-status-*` 图标对齐；资产计划 F-10/F-18、RS-04/RS-06、lockDecisions 与资产行清理 #164 待决策项并重新生成 `docs/plan/assets-inventory.md`；新增 `tests/unit/building-status-docs.test.ts`。
- Mockup 图标对齐（Issue `#165`）：`mockups/shared/icons.svg` 由 63 增至 95 个自绘 symbol，补齐 14 个货物专用图标、3 个建筑 role 专用图标、6 个资源图标与 9 类 `StallReason` 停工原因状态图标，并确认 `weapon`/`handaxe`/`longsword`/`longbow`/`wooden_shield`/`long_shield` 与 16 栋建筑的复用符号映射；同步 `mockups/styleguide/index.html` 展示、`docs/design/05-ui-style-baseline.md` §6 映射表、`mockups/README.md`、提示词记录与资产计划（F-02 已解决）；新增 `tests/unit/icons.test.ts` 与 `tests/e2e/mockup-icons.spec.ts`。
- 字体落地（Issue `#166`）：`assets/runtime/fonts/` 自托管 SIL OFL 1.1 的 Noto Sans SC / Noto Serif SC 可变字体（Git LFS），`src/styles/token.css` 新增 `@font-face`（不联网加载）；`assets/manifest/assets.json` 登记 `font-noto-sans-sc`/`font-noto-serif-sc`（`approved`）并附许可证全文与来源记录，更新 `THIRD_PARTY_NOTICES.md`、资产清单与 `assets-inventory.md`（F-01 关闭）；新增 `tests/unit/fonts.test.ts` 与 `tests/e2e/fonts.spec.ts` 冒烟。
- 资产计划 v2.1 残留修复（Issue `#174`/`#178`/`#183`，2026-12-31）：F-04 纳入 `lockDecisions.items`；图标族范围改为资源图标 6（含 icon-resource-coal）；`originalBaseline.buildings` 武器铁匠铺链统一为「长剑/长枪/弩」；`render-asset-plan.mjs` 新增资源点/资源图标覆盖校验与待确认 finding 覆盖校验；同步开放 Issue #162～#166 的 v2.1 基线头。
- 等距比例标定灰盒（Issue `#193`，M8-02-0）：新增 `assets/source/reference/scene-blockout.blend`（Git LFS）与可一键重建的 Blender 5.3.1 脚本 `generate-scene-blockout.py`（含并发隔离用法），生成俯视占地图、角色 8 方向/三视图与 50%/100%/200% 组合场景参考图；在 `docs/plan/art-pipeline.md` §4.1 锁定 2× 单格 256×128 px、建筑 512×512 画布与 2×2 占地关系、门高 1.23/1.12 角色高、入口/锚点/挂点画布坐标、左暖右冷光照与阴影方向/长度，并回写 `asset-plan.json`（已校准行）与 `assets-inventory.md`；参考图登记为原创 `planned/sample` 且排除出运行时资产清单。
- M8-02-0 复审补充参考包（Issue `#202`–`#207`）：全建筑 28 栋草模与 KMR PlanYX 占格/画布标定（A）；13 张原创程序化贴图 + 真实 Blender Shader 节点树 + A/B 风格方向与材质 swatches（B）；25 职业/兵种静态草模与同框比例/三视图/8 方向对照（C）；4 类内容地形全部变体 + 8 类扩展地形提案 + 道路 3 态×16 掩码（D）；8 类资源点×full/growing/depleted 与 4 类矿产特写（E）；30 货物单件/堆叠/世界精灵/搬运叠加对照（F）；全部过程资产与参考图登记为原创 `planned/sample`（Git LFS，不进入运行时），数值回写 `docs/plan/art-pipeline.md` §4.2–§4.7 与 `asset-plan.json`/`assets-inventory.md`。

### Changed

- 2026-12-31 M6 官方修改器页面（Issue `#95`–`#98`）：可作弊命令通道按 ADR-0006 双条件放行并记录审计事件；仓库数量设置/增减与锁定=下限（快照暴露锁定状态）、1 tick 完成生产与建造仍按配方/施工规则结算材料；右侧可关闭修改器面板（F10 可重绑定），各本地模式默认关闭；覆盖 `cheat-command`/`warehouse-cheat`/`instant`/`cheat-lock`/`cheat-instant` 与浏览器冒烟。
- 2026-12-31 M7 对战与任务模式（Issue `#99`–`#103`）：模式/胜负/重开状态与存档 schema v4；标准难度 AI 仅消费可见信息完成经济、建军、编组与攻击决策；`versus-01` 对战地图填充双方基地、道路与资源点；数据驱动教学任务与目标面板；覆盖 `victory`/`restart`/`ai-*`/`versus`/`mission*` 测试与浏览器冒烟。
- 修复施工中食堂收到建筑材料被误记为食物库存的问题；告警区优先保留命令拒绝错误，避免被高频普通提示挤出。
- 2026-12-31 M6/M7 最终评审修复（Issue `#151` 复审、`#159`）：存档 schema 升至 v5，AI 指挥官反馈记忆（阻塞选址/道路格与待验证下令）写入存档并在 `bootstrap.load()` 恢复，读档后决策与世界哈希与不中断运行一致；快捷建造把 `refunding` 搬运工携带货物退回仓库，修复材料丢失。
- 2026-12-31 M6/M7 评审修复（Issue `#149`–`#158`）：存档校验 `lockedQuantity` 与 `mode` 完整一致性；任务目标阈值统一为 `requiredCount` 并校验拒绝条件内重复计数字段；任务模式 `RESIGN` 按 `RESIGN_NOT_ALLOWED` 拒绝；快捷建造结清在途搬运与预留避免重复扣料和材料滞留；AI 建造顺序串行并加入农舍/磨坊/面包房食物自给链（原创近似配方 `base:farm_recipe`）、选址/道路失败反馈闭环与阻塞格记忆；HUD 库存只显示本地玩家阵营；修改器相对增减与锁定按排队后目标累积；对局结束冻结世界、后续命令按 `MATCH_FINISHED` 拒绝并禁用修改器面板。
- 2026-12-31 M3–M5 评审修复复审（Issue `#143`–`#146`）：修复进食单位在 movement 槽位被二次推进；取消在建建筑同步释放搬运任务与携带货物；恢复 `pnpm run bench:sim`（补全 M5 领域字段、新增 `--smoke` 冒烟）并重测验收矩阵；修复取货后断路退款失败时空路径瞬移交付并明确超容量库存处理口径。
- 2026-12-31 M3–M5 评审修复（Issue `#129`–`#142`）：组合根自动派工修路与施工、学堂招募白名单与军队送粮消耗、预留生命周期与可用库存、双向士气结算、存档 schema v3 与 `domain` 严格读档校验、道路/命令阵营权限与占位互斥、拆除/取消释放工人任务、满仓通知节流、迎面侧身延迟与显式交换状态机、`ticks<=1` 配方边界，以及施工侧满仓原因移除与独立取消返还原因。
- 更新 README、架构、路线图、游戏概念、治理与贡献指南，反映 M1 工程基座和实际门禁命令；`pnpm run check:repo` 自检覆盖新配置、ADR 与脚本。
- 补充直接第三方依赖及其许可证记录；Electron 外壳、electron-builder 与 Playwright 按路线图在后续阶段接入。
- `GAME_CONCEPT.md` 新增两条体验支柱（每个居民都要吃饭、可扩展的模组与编辑底座）并写明模组方向；`ROADMAP.md` 将招募、饱食/饿死、拥堵与模组地基纳入 M1 范围，将内部地图编辑器（草案）纳入 M2，并对未确认细节标注草案。
- 路线图全量重写为策划阶段 / 首版开发 / 后续开发三阶段，并统一全仓阶段口径；旧 M0–M4 到新三阶段的对应关系见 [路线图](docs/ROADMAP.md) 映射表，历史条目中的 M 编号仅作当时记录保留。
- 同步 `ARCHITECTURE.md`、`ASSET_POLICY.md`、`CONTRIBUTING.md`、`README.md` 与仓库自检清单；记录“照搬原作数值与现行素材政策冲突”的未决事项，保留现行命名规则与素材红线。交接中的详细规格、数值平衡表、职业/兵种定义与 `base:` 前缀待补。
- 更新 README 文档导航、设计索引、原作查证与贡献指南，纳入原版资料库与文档体系框架；仓库自检的必需文件清单同步新增的 8 个文档，系统资料条目与系统规格待按覆盖矩阵补充。
- 新增 `.gitignore` / `.prettierignore` / ESLint 对 `.reference/` 的忽略，避免第三方原文进入版本库或仓库门禁扫描；`package.json` 增加 `reference:sync` 与 `reference:search`，仓库自检同步必需文件与脚本清单。

## [0.0.0] - 2026-12-27

### Added

- 仓库初始提交：MIT 许可证与最小仓库骨架。
