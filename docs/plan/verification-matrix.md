# 逐层验收矩阵与证据状态

> 状态：实时跟踪 · 版本：v0.9 · 更新：2026-12-31
> 关联：Issue `#19`、Issue `#22`、Issue `#49`、Issue `#51`、Issue `#122`、Issue `#124` · 口径依据：[测试与基准基线](../TEST_AND_BENCHMARK.md)、[架构](../ARCHITECTURE.md)、[路线图](../ROADMAP.md)
> 规则：每条证据必须指向真实命令、测试文件、报告或截图；未运行的检查标 `未运行`，不得标为通过；证据记录最近验证日期与实测值，不使用永不过期的下界写法。
> 2026-12-28 第三轮修订（Issue `#51`）：按 Q-06/Q-10/Q-15a/Q-15b/Q-17a/Q-17b/Q-20/Q-21/Q-23/Q-24/Q-25 裁决同步验收口径。
> 2026-12-28 第四轮修订（Issue `#51`）：ADR-0006/0007/0008 已接受（2026-12-28）并生效，同步 B1 阵营/作弊开关、官方修改器与 S3 金币两步链验收口径。
> 2026-12-30 第五轮修订（Issue `#122`）：按 M1/M2 评审反馈撤回 2026-12-29 的 B1 旧基准数据（步长未推进模拟），以实体入状态且真实推进 220 tick 的重测数据替换；同步 B1/B2/B3 证据状态。
> 2026-12-31 第六轮修订（Issue `#124`）：按第二轮复审修复读档分叉（N1）、审计保留（N2）、告警限高可关闭（N3）与状态哈希预算（N4），B1 存读档一致性恢复通过并补黄金场景回归。
> 2026-12-31 第七轮修订（Issue `#78`–`#83`，M3）：S1/S2/S4a 核心实现与单元/黄金场景落地；存档 schema 升至 v3（`domain` 可选字段，v2→v3 迁移不改写既有权威哈希）；M1/M2 黄金哈希保持不变。
> 2026-12-31 第八轮修订（Issue `#90`–`#94`，M5）：S5/S6 招募、饱食/饿死、军备训练、小队阵型士气与确定性战斗落地；新增单元测试与黄金场景 `starvation`/`equipment-chain`/`battle-seed`/`military-economy`（全系统子集槽位）。
> 2026-12-31 第九轮修订（Issue `#129`–`#142`，M3–M5 评审修复）：存档 schema 升级到 v3 并补齐 v2 样本；`domain` 读档逐项校验；组合根自动派工（道路/施工）；学堂白名单与军队送粮消耗；预留守恒与可用库存；阵营权限与占位互斥；修路任务释放；满仓通知节流；侧身延迟/显式交换状态机；`ticks<=1` 配方边界；施工侧 `warehouse_full` 移除并独立取消返还原因。
> 2026-12-31 第十轮修订（Issue `#143`–`#146`，M3–M5 评审修复复审）：进食移动不再被 movement 槽位二次推进；取消在建建筑释放关联搬运任务与携带货物；`bench:sim` 补全 M5 领域字段并恢复可复现基准（新增 `--smoke` 冒烟测试接入 `pnpm check`）；取货后退款失败进入 `refunding` 等待且空路径不得提前交付。
> 2026-12-31 第十一轮修订（Issue `#95`–`#103`，M6/M7）：官方修改器页面（双条件可作弊通道、仓库增减/锁定=下限、1 tick 完成生产与建造、F10 面板）与对战/任务模式（模式/胜负/重开、AI 经济建军与攻击、对战地图、教学任务与目标面板）落地；存档 schema 升至 v4（`mode` 可选字段，v3→v4 迁移不改写既有权威哈希）；新增 M6/M7 单元、黄金场景与浏览器测试。
> 2026-12-31 第十三轮修订（Issue `#151` 复审、`#159`，M6/M7 最终评审修复）：快捷建造把 `refunding` 搬运工的携带货物作为超出部分退回仓库；AI 指挥官反馈记忆（阻塞选址/道路格与待验证下令）纳入存档 schema v5 与 `bootstrap.load()` 恢复，读档后决策与不中断运行一致；新增读档一致性与 `refunding` 回归测试。
> 2026-12-31 第十二轮修订（Issue `#149`–`#158`，M6/M7 评审修复）：存档校验补 `lockedQuantity` 与 `mode`（未知任务、目标集合/进度/步索引、`victory` 字段一致性）；任务目标阈值统一为 `requiredCount` 并拒绝条件内重复计数字段；任务模式 `RESIGN` 按 `RESIGN_NOT_ALLOWED` 拒绝；快捷建造结清在途搬运与预留；AI 加入食物自给链、选址/道路失败反馈闭环与阻塞格记忆；HUD 库存只显示本地玩家阵营；修改器相对增减/锁定按排队后目标累积；对局结束冻结世界并把后续命令按 `MATCH_FINISHED` 拒绝、面板禁用。

## 1. 全局门禁

| 检查 | 命令 / 入口 | 当前状态 | 证据 |
| --- | --- | --- | --- |
| 仓库自检与本地链接 | `pnpm run check:repo` | 已通过（随每次 PR 更新） | 2026-12-28 修订实测见 §5（只校验状态行、占位符正则与本地链接存在性，不校验语义） |
| 代码质量与构建 | `pnpm check`（lint、format:check、typecheck、test、build） | 已通过（当前基线） | 2026-12-28 修订实测见 §5：2 测试文件、14 用例 |
| 远端必需检查 | `repo-check`、`issue-link` | 随 PR 运行 | PR 检查页与仓库规则集（`required_status_checks` 仅这两项） |
| CI 质量门禁 | `quality`（`pnpm check`） | 每次 PR 运行，合并前必须全绿；尚未设为远端必需状态检查 | [quality.yml](../../.github/workflows/quality.yml) |
| 浏览器冒烟（Playwright） | `tests/e2e/`（M2-00 接入） | 已通过（M2-00 最小冒烟） | 2026-12-29 `pnpm test:e2e` 通过：`tests/e2e/smoke.spec.ts` 1 用例，1920×1080 Chromium 1248；「首个可交互切片」仍以 M2 完成为准 |

## 2. 逐层验收矩阵

| 层 | 验收项 | 测试层级 | 状态 | 证据入口 |
| --- | --- | --- | --- | --- |
| B0 | 全新克隆一次安装并运行 `pnpm check` | 工程检查 | 已落地（增量维护） | [scripts/check-repo.mjs](../../scripts/check-repo.mjs) 必需文件清单、[package.json](../../package.json)、[CHANGELOG](../../CHANGELOG.md) 基线记录（PR #20，`97b7938`） |
| B1 | 同初始状态、种子、命令序列得到同状态哈希（含阵营表/`HandId` 归属与作弊开关状态，ADR-0008/ADR-0006 Accepted，Issue `#51`）；存读档继续与不中断一致（含被拒命令与内容注册表校验，Issue `#124`） | 单元 + 黄金场景 + 存读档一致性 | 已通过（Issue `#122`、`#124` 实测） | [simulation-core](../design/systems/simulation-core.md)、§5 2026-12-30 / 2026-12-31 实测记录 |
| B2 | 本体内容、对战地图与任务数据经注册表加载并校验；引用完整性 | 单元 + 内容校验 | 已通过（Issue `#122` 实测） | [content-registry](../design/systems/content-registry.md)、§5 2026-12-30 实测记录 |
| B3 | 1080p 平移缩放、拾取准确、HUD 节流、资产来源登记 | 浏览器冒烟 + 基准 | 已通过（Issue `#122` 实测） | [UX_CONTROLS](../UX_CONTROLS.md)、§5 2026-12-30 实测记录 |
| S1 | 道路连通/断路可辨（4 向连接与斜向阶梯式、自动拼接；Q-23=A 工人施工：规划→施工中→完工，完工后才并入可通行道路图与连通分量）；窄路效率差异归 S4a（M3-06），不在 S1 验收 | 单元 + 黄金场景 | 已通过（Issue `#78`–`#79` 实测） | [map-terrain](../design/systems/map-terrain.md)、[roads-logistics](../design/systems/roads-logistics.md)、§5 2026-12-31 M3 记录 |
| S2 | 材料送达才施工（含 M3-06 基础单位/搬运/建筑工）；取消/返还确定；材料守恒；M3 内按 M3-01→02→03→05→04→06 单向顺序验证 | 单元 + 不变量/黄金场景 | 已通过（Issue `#80`–`#83` 实测；CON-Q1 返还比例暂定 100%） | [construction](../design/systems/construction.md)、§5 2026-12-31 M3 记录 |
| S3 | 原料/道路中断即停工、恢复即继续；无负库存、无凭空增减；含采集与生产链（金币按 Q-20=C 为普通货物，来源链按 Q-20a=A 两步链：金矿资源点→金矿（采集产出中间产物货物）→铸币厂→金币货物；中间产物与金币均登记进 `goods.ts`/`recipes.ts` 并逐件搬运入仓，中间产物命名/数值与配方耗时待 P-4，Issue `#51`）；S3 不验收吃饭，停工原因保持缺料/缺工/断路/满仓不启用食物原因（Q-25=A，Issue `#51`） | 单元 + 黄金场景 + 不变量 | 已通过（Issue `#84`–`#89` 实测） | [economy-production](../design/systems/economy-production.md)、§5 2026-12-31 M4 记录 |
| S4 | S4a（M3-06）：基础移动/寻路、搬运/建筑工最小任务、窄路效率差异可观察（已通过 `#83`）；S4b（M4-04）：每格 1 单位、侧身 10 tick、可改道、拥堵深化；无瞬移、无负库存、货物守恒；队列有界与拒绝事件 | 单元 + 不变量/属性测试 | 已通过（S4a `#83`；S4b `#87` 与黄金场景 `crowd`） | [units-movement](../design/systems/units-movement.md)、§5 2026-12-31 M4 记录 |
| S5 | 金币招募人形单位缺食饿死；食物约束人口；Q-24=A：所有受控人形单位（含开局预置搬运工/建筑工、学堂训练的各职业人员、在训人员与士兵）均需进食，饱食低于 1/4 触发进食、达阈值先完成当前原子取放事务后离岗，建筑停工显示「缺工（用餐）」（Issue `#51`）；Q-25=A：食堂库存/容量与普通搬运补货、军队送粮（`meal.ts`）、食堂无食物有限等待后返岗、M5-02 扩展「缺食物/缺粮」「缺工（用餐）」纳入 S5（M5-02）验证（Issue `#51`） | 单元 + 黄金场景 | 已通过（Issue `#90`–`#91` 实测） | [population-food](../design/systems/population-food.md)、§5 2026-12-31 M5 记录 |
| S6 | 经济转军队（Q-21=A：兵营以学堂新兵 + 装备训练士兵，装备训练完成时绑定到具体单位）、战损反馈生产；固定种子战斗回放；军事数据与规则按 Q-10 合法核验/研究原版代码提炼后重写（原版细则事实仍待核验，Issue `#51`） | 单元 + 黄金场景 | 已通过（Issue `#92`–`#94` 实测） | [military-combat](../design/systems/military-combat.md)、§5 2026-12-31 M5 记录 |
| P-对战 | 标准难度 AI 在测试对局中存在真实胜利可能；胜负/存读档/重开不绕过规则；战争迷雾下 AI 仅依据可见信息决策（Q-06=B，Issue `#51`） | 单元 + 黄金场景 + 浏览器冒烟 | 已通过（Issue `#99`–`#102` 实测；开局配置与胜负条件为原创近似，待 P-5 试玩核验） | [ai-standard](../design/systems/ai-standard.md)、[versus-mode](../design/systems/versus-mode.md)、§5 2026-12-31 M7 记录 |
| P-任务 | 玩家可通关、无软锁、失败可理解；教学引导可用 | 单元 + 黄金场景 + 浏览器冒烟 | 已通过（Issue `#103` 实测） | [mission-mode](../design/systems/mission-mode.md)、§5 2026-12-31 M7 记录 |
| 官方修改器 | 可呼出页面（F10，可重绑定）；仓库数量增/减/锁定（锁定=下限）；1 tick 完成生产与建造仍按配方/施工规则结算材料与成本（只跳过计时）；Q-17a=A 按 [ADR-0006（Accepted）](../adr/0006-cheat-command-mode.md)（修订 ADR-0004 第 13 条，2026-12-28 生效）执行：双条件放行（仅「命令带可作弊标记且总开关开启」放行），普通非法命令始终拒绝；总开关默认关闭、授权切换、执行前按当时权威状态校验、残留队列拒绝并记事件；开关状态入存档/状态哈希/回放；Q-17b 已拍板（Issue `#51`） | 单元 + 黄金场景 + 浏览器冒烟 | 已通过（Issue `#95`–`#98` 实测） | [cheat-console](../design/systems/cheat-console.md)、§5 2026-12-31 M6 记录 |
| 本地化（Q-15a=A） | 文案集中在 `src/content/i18n/zh-CN.ts`（类型化嵌套对象 `as const`，点号分层 + snake_case 键）；静态 import 编译打包、无运行时 fetch/异步回退；`tests/unit/i18n.test.ts` 校验键完整与无硬编码字符串（Issue `#51`） | 单元 + 仓库检查 | 未运行 | [命名与本地化基线](../design/04-naming-i18n.md)、[UX_CONTROLS](../UX_CONTROLS.md) |
| W-ART | 50%/100%/200% 组合场景可读性评审；来源与许可证登记齐全 | 可读性评审 + 清单核对 | 未运行 | [art-pipeline](art-pipeline.md)、[assets-inventory](assets-inventory.md) |
| 性能 | 1080p 60 fps；20 Hz 单 tick p95、内存、长稳与分配采样达标 | 基准报告 | 未运行 | [测试与基准基线](../TEST_AND_BENCHMARK.md) 模板 |
| W-REL | Web 与 Windows 均可运行两种形式；官方修改器页面全部验收通过（M6 完成，M8-05 前置）；名称与素材合规复核完成；发布产物无 LFS 指针与非 approved 资产 | 发布验收 | 未运行 | [路线图](../ROADMAP.md) 发布形态、[首版工作包](02-first-release.md) M8-05 |

## 3. 黄金场景与不变量登记

- 黄金场景：固定地图 ID、内容版本、初始状态、种子、命令序列与执行 tick 数；哈希算法按已接受的 ADR-0004 在 M0-02 写入规格/新 ADR 后锁定（见 [测试与基准基线](../TEST_AND_BENCHMARK.md) §2）。
- 黄金场景显式声明启用的系统子集/槽位；层级集成场景只注册本层所需槽位，M5-05、M7-04 等全链路场景才声明全系统；预期哈希变更须附首个偏离 tick/命令、原因与评审确认，禁止无说明批量刷新（见 [测试与基准基线](../TEST_AND_BENCHMARK.md) §2）。
- 不变量清单：库存守恒、施工材料守恒、道路连通、队列有界、确定性（同上 §3）。
- 每新增一个黄金场景，在本表登记场景 ID、输入文件、预期哈希或断言与运行命令。
- M6/M7 新增场景：`cheat-lock`（锁定下限与存读档回放）、`cheat-instant`（1 tick 完成生产/建造）、`restart`（重开与全新开局哈希一致）、`ai-economy`（AI 经济/金币链/建军固定种子可复现）、`ai-vs-ai`（双 AI 交战确定结果/平局）、`ai-vs-scripted`（标准 AI 对脚本守军取胜）、`versus`（固定命令序列分出胜负）、`mission-walkthrough`（教学任务脚本化通关与存读档一致）。

## 4. 待接入

- Playwright 浏览器测试：作为 M2-00 前置接入（先于 M2-03～M2-05），`pnpm check` 在 `build` 之后执行 e2e，CI 安装 Chromium 并运行；「首个可交互切片」定义为 M2 完成。
- M2-04 的 `tests/e2e/render-smoke.spec.ts` 只做功能与渲染冒烟断言（画布非空、关键精灵/场景已挂载、无控制台错误），可留存截图作为 CI artifact，不做像素基线比对；M2-00/M8-05 需要真实二进制的 CI job 开启 `actions/checkout` 的 `lfs: true`。
- 视觉回归与截图阈值：在 M8-02 正式样张评审通过时确定阈值与基线管理方式（Q-15b=A，Issue `#51`），作为 `tests/e2e/visual.spec.ts` 的前置子任务；正式视觉基线只建一次且只针对正式资产，占位不复用；M2-04 只做渲染冒烟，不建占位截图基线。

## 5. 实测记录

| 日期 | 命令 | 结果 |
| --- | --- | --- |
| 2026-12-28（审查修订后） | `pnpm run check:repo` | 检查 100 个文件，其中 98 个文本文件；校验 1315 个本地链接 |
| 2026-12-28（审查修订后） | `pnpm test` | 2 个测试文件、14 个用例通过 |
| 2026-12-28（第二轮修订后，Issue `#49`） | `pnpm check` | 全绿：`check:repo` 检查 101 个文件（99 个文本文件、1370 个本地链接）；lint、format:check、typecheck 通过；2 个测试文件 14 个用例通过；`tsc --noEmit && vite build` 通过 |
| 2026-12-29（M1-01，Issue `#66`） | `pnpm check` | 全绿：`check:repo` 检查 115 个文件（112 个文本文件、1548 个本地链接）；lint、format:check、typecheck、build 通过；4 个测试文件 50 个用例通过（含 `contracts.test.ts` 15 项、`eslint-boundaries.test.ts` 21 项） |
| 2026-12-29（M1-02，Issue `#67`） | `pnpm check` | 全绿：5 个测试文件 65 个用例通过（`clock.test.ts` 12 项、`command-queue.test.ts` 8 项覆盖 ADR-0006 双条件/残留/审计与 ADR-0008 阵营权限）；lint、format:check、typecheck、build 通过 |
| 2026-12-29（M1-03，Issue `#68`） | `pnpm check` | 全绿：7 个测试文件 73 个用例通过（新增 `prng.test.ts` 5 项、`state-hash.test.ts` 3 项，覆盖同种子序列、状态复原、键序无关、RNG/阵营/作弊开关哈希变化）；lint、format:check、typecheck、build 通过 |
| 2026-12-29（M1-04，Issue `#69`） | `pnpm check` | 全绿：9 个测试文件 81 个用例通过；`tests/golden/bootstrap.test.ts` 显式启用 `command_validation` 槽位，seed=20261229、tick=10 状态哈希 `8ce0fc213a80a050`；`simulation.test.ts` 覆盖槽位固定顺序、未注册跳过、排序稳定、快照冻结 |
| 2026-12-29（M1-05，Issue `#70`） | `pnpm check` | 全绿：11 个测试文件 85 个用例通过；`tests/golden/save-load.test.ts` 从 tick 7 存读档后继续至 tick 20 与不中断运行逐 tick 哈希一致；`tests/unit/save.test.ts` 覆盖往返、非法输入恢复与 `tests/fixtures/saves/v0-sample.json` 迁移 |
| 2026-12-29（M1-06，Issue `#71`，**已撤回**） | `pnpm run bench:tick` | 旧数据无效：循环丢弃 `step()` 返回值，tick 始终为 0，最终哈希 `8cba565cbf016d8d` 为初始状态哈希；实体未进入权威状态。以 2026-12-30 Issue `#122` 重测为准 |
| 2026-12-29（M1-06，Issue `#71`） | `pnpm check` | 全绿：`check:repo` 检查 M1 必需文件清单（含 `tools/bench-tick.mjs`、黄金场景与迁移样本）；lint、format:check、typecheck、11 测试文件 85 用例、build 通过 |
| 2026-12-29（M2-00，Issue `#72`） | `pnpm check` | 全绿：12 个单元测试文件 91 个用例通过（新增 `validate-assets.test.ts` 6 项）；`vite build` 通过；`playwright test` 1 用例通过（Chromium 1248，1920×1080）；`check:repo` 检查 140 个文件并校验 `assets.json` |
| 2026-12-29（M2-01，Issue `#73`） | `pnpm check` + `node tools/validate-content.mjs` | 全绿：13 个单测文件 95 用例通过（新增 `content-registry.test.ts` 4 项）；Playwright 1 用例通过；内容包诊断输出 `contentVersion=base-0.1.0，条目 0，引用 0` |
| 2026-12-29（M2-02，Issue `#74`） | `pnpm check` + `node tools/validate-content.mjs` | 全绿：14 个单测文件 99 用例通过（新增 `content-pack.test.ts` 4 项）；Playwright 1 用例通过；内容包诊断输出 `contentVersion=base-0.1.0，条目 6，引用 3` |
| 2026-12-29（M2-03，Issue `#75`） | `pnpm check` | 全绿：16 个单测文件 108 用例通过（新增 `iso.test.ts` 5 项、`camera.test.ts` 4 项）；Playwright 2 用例通过（新增 `iso-pick.spec.ts` 1080p 平移缩放与点选）；lint、format:check、typecheck、build 全通过 |
| 2026-12-29（M2-04，Issue `#76`） | `pnpm check` + `pnpm run check:assets` | 全绿：19 个单测文件 117 用例通过（新增 `depth.test.ts` 3 项、`sprite-pool.test.ts` 3 项、`select-runtime-assets.test.ts` 3 项）；Playwright 3 用例通过（新增 `render-smoke.spec.ts`，仅功能与渲染冒烟、留存截图 artifact、不做像素基线）；资产清单 3 条 `planned/placeholder` 校验通过；生产构建虚拟清单只含 `approved` 条目 |
| 2026-12-29（M2-05，Issue `#77`） | `pnpm check` | 全绿：23 个单测文件 130 用例通过（新增 `throttle.test.ts` 4 项、`input.test.ts` 3 项、`i18n.test.ts` 4 项、`bootstrap.test.ts` 2 项，覆盖键完整、snake_case、UI/app 零中文硬编码与命令同步拒绝）；Playwright 4 用例通过（新增 `hud-smoke.spec.ts`，暂停/调速、拒绝事件可读、存读档、无控制台错误）；CI 单 worker 串行运行 WebGL e2e；lint、format:check、typecheck、build 全通过 |

| 2026-12-30（M1/M2 评审修复，Issue `#122`） | `pnpm run bench:tick` | Node v24.19.0 / Windows 11 Pro；1000 单位、150 建筑、2000 道路共 3150 个简化实体进入权威状态并参与每 tick 哈希，600 库存条目；预热 20 + 实测 200 tick，结束 tick=220；单 tick p50 约 4.3–4.5 ms、p95 约 6.5–6.7 ms、p99 约 7.6–9.4 ms（预算 ≤ 8 ms，通过）；堆增量约 65 MB；最终哈希 `fbbfe25f1d73c127` |
| 2026-12-30（M1/M2 评审修复，Issue `#122`） | `pnpm check` | 全绿：`check:repo`、lint、format:check、typecheck、单元与黄金场景测试、`vite build`、Playwright 4 用例（含 1080p 无滚动、精确点选、右键/Esc 取消、暂停不入队推进、内容包开局库存）；`node tools/validate-content.mjs` 校验 7 条目 4 引用通过 |
| 2026-12-31（第二轮复审修复，Issue `#124`） | `pnpm run bench:tick` | Node v24.19.0 / Windows 11 Pro；3150 实体、600 库存条目，预热 20 + 实测 200 tick，结束 tick=220；每 32 tick 全量哈希，单 tick p50 0.035 ms、p95 0.157 ms、p99 5.746 ms（预算 ≤ 8 ms，通过）；堆增量约 10 MB；最终哈希 `3657058fb1a32a3b`（tick 192 哈希边界，详见 ADR-0004 实现口径更新） |
| 2026-12-31（第二轮复审修复，Issue `#124`） | `pnpm check` | 全绿：`check:repo`、lint、format:check、typecheck、25 个测试文件 160 用例、`vite build`、Playwright 5 用例（含 8 条告警 1080p 无滚动与关闭、暂停排队反馈、地图边界外不可选中）；黄金场景新增含被拒命令的中途存读档一致性回归 |
| 2026-12-31（M3，Issue `#78`–`#83`） | `pnpm check` | 全绿：`check:repo`、`lint`、`format:check`、`typecheck`、42 个测试文件 192 用例（含 `map-terrain`/`visibility`/`roads`/`connectivity`/`placement`/`entrance`/`unlock`/`inventory`/`inventory-invariants`/`<｜begin▁of▁sentence｜>
construction`/`construction-invariants`/`movement`/`hauling`/`builder-task` 与黄金场景 `roads`/`construction`/`construction-delivery`）、`vite build`、Playwright 5 用例；M1/M2 黄金哈希保持不变 |
| 2026-12-31（M4，Issue `#84`–`#89`） | `pnpm check` | 全绿：`check:repo`、`lint`、`format:check`、`typecheck`、54 个测试文件 212 用例（新增 `production`/`hauling-invariants`/`reservation`/`reservation-invariants`/`crowd`/`pathfinding`/`cache`/`gather` 与黄金场景 `production-chain`/`hauling`/`crowd`/`gather-chain`）、`vite build`、Playwright 5 用例 |
| 2026-12-31（M4，Issue `#88`，**已失效**） | `pnpm run bench:sim` | 旧数据不可复现：M5 新增 `recruitQueue`/`trainingQueue`/`squads` 领域字段后 `tools/bench-sim.mjs` 未同步导致崩溃（Issue `#145`）；以 2026-12-31 Issue `#145` 重测数据为准 |
| 2026-12-31（M4-05 复审修复，Issue `#145`） | `pnpm run bench:sim` | Node v24.19.0 / Windows 11 Pro；1,000 活动单位 / 150 建筑 / 2,000 格道路（7,246 实体入状态），预热 10 + 实测 60 tick，结束 tick=70；单 tick p50 1.898 ms、p95 3.076 ms、p99 20.943 ms（预算 ≤ 8 ms，通过；p99 落在每 32 tick 全量哈希边界）；堆增量 28,424 KB；流场/路径缓存命中 1,330 次、未命中 140 次；最终哈希 `f12f4889514ef413` |
| 2026-12-31（M5，Issue `#90`–`#94`） | `pnpm check` | 全绿：`check:repo`（323 个文件/314 个文本文件/1577 个本地链接）、`lint`、`format:check`、`typecheck`、66 个测试文件 233 用例（新增 `recruit`/`recruit-queue`/`hunger`/`starvation`/`equipment`/`training`/`combat`/`morale` 与黄金场景 `starvation`/`equipment-chain`/`battle-seed`/`military-economy`）、`vite build`、Playwright 5 用例 |
| 2026-12-31（M3–M5 评审修复，Issue `#129`–`#142`） | `pnpm check` | 全绿：`check:repo`、`lint`、`format:check`、`typecheck`、67 个测试文件 257 用例（新增 `review-m3-m5-fixes` 覆盖组合根派工、学堂白名单、军队送粮、双向士气、预留生命周期、阵营权限、占位互斥、任务释放、满仓节流、侧身轨迹、配方边界，以及 `save.test` domain 严格校验与 v2 样本迁移）、`vite build`、Playwright 5 用例 |
| 2026-12-31（M3–M5 评审修复复审，Issue `#143`–`#146`） | `pnpm check` | 全绿：`check:repo`、`lint`、`format:check`、`typecheck`、69 个测试文件 263 用例（新增 `review-followup-fixes` 覆盖进食移动槽位去重、取消施工释放搬运任务与携带货物、断路退款等待/空路径不交付，新增 `bench-sim-smoke` 校验 `pnpm run bench:sim --smoke`）、`vite build`、Playwright 5 用例；`military-economy` 黄金场景因进食单位不再被 movement 二次推进，行动时序自首次进食移动起变化（该场景只校验确定性与关键结果，不刷新固定哈希） |
| 2026-12-31（M6/M7，Issue `#95`–`#103`） | `pnpm check` | 全绿：`check:repo`（378 个文件/369 个文本文件/1575 个本地链接）、`lint`、`format:check`、`typecheck`、84 个测试文件 303 用例（新增 M6 作弊通道/仓库增减/锁定/1 tick 完成与 M7 胜负/重开/AI 经济与攻击/对战/教学任务单元与黄金场景，黄金场景新增 `cheat-lock`/`cheat-instant`/`restart`/`ai-economy`/`ai-vs-ai`/`ai-vs-scripted`/`versus`/`mission-walkthrough`）、`vite build`、Playwright 8 用例（新增 `cheat-console`/`versus`/`mission`，`hud-smoke`/`iso-pick`/`render-smoke` 随 20×12 对战地图与告警调整） |
| 2026-12-31（M6/M7 评审修复，Issue `#149`–`#158`） | `pnpm check` | 全绿：`check:repo`（382 个文件/373 个文本文件/1575 个本地链接）、`lint`、`format:check`、`typecheck`、88 个测试文件 316 用例（新增 `instant-inflight`/`ai-site-feedback`/`ai-food-sustainability`/`match-freeze` 与 `save`/`mission`/`bootstrap`/`ai-economy` 评审修复回归）、`vite build`、Playwright 8 用例（`versus.spec.ts` 补 HUD 本地库存与终局禁用断言） |
| 2026-12-31（M6/M7 最终评审修复，Issue `#151` 复审、`#159`） | `pnpm check` | 全绿：`check:repo`（384 个文件/375 个文本文件/1575 个本地链接）、`lint`、`format:check`、`typecheck`、89 个测试文件 320 用例（新增 `ai-commander-save` 与 `bootstrap`/`instant-inflight`/`save` 的 AI 读档一致性及 `refunding` 回归）、`vite build`、Playwright 8 用例 |

## 相关文档

- [测试与基准基线](../TEST_AND_BENCHMARK.md) · [首版里程碑方案](02-first-release.md) · [计划总览](README.md) · [路线图](../ROADMAP.md)
- [计划审查意见（2026-12-28）](review-2026-12-28.md) · [第二轮审查意见](review-2026-12-28-round2.md)
