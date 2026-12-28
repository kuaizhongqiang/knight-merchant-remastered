# 逐层验收矩阵与证据状态

> 状态：实时跟踪 · 版本：v0.3 · 更新：2026-12-28
> 关联：Issue `#19`、Issue `#22`、Issue `#49` · 口径依据：[测试与基准基线](../TEST_AND_BENCHMARK.md)、[架构](../ARCHITECTURE.md)、[路线图](../ROADMAP.md)
> 规则：每条证据必须指向真实命令、测试文件、报告或截图；未运行的检查标 `未运行`，不得标为通过；证据记录最近验证日期与实测值，不使用永不过期的下界写法。

## 1. 全局门禁

| 检查 | 命令 / 入口 | 当前状态 | 证据 |
| --- | --- | --- | --- |
| 仓库自检与本地链接 | `pnpm run check:repo` | 已通过（随每次 PR 更新） | 2026-12-28 修订实测见 §5（只校验状态行、占位符正则与本地链接存在性，不校验语义） |
| 代码质量与构建 | `pnpm check`（lint、format:check、typecheck、test、build） | 已通过（当前基线） | 2026-12-28 修订实测见 §5：2 测试文件、14 用例 |
| 远端必需检查 | `repo-check`、`issue-link` | 随 PR 运行 | PR 检查页与仓库规则集（`required_status_checks` 仅这两项） |
| CI 质量门禁 | `quality`（`pnpm check`） | 每次 PR 运行，合并前必须全绿；尚未设为远端必需状态检查 | [quality.yml](../../.github/workflows/quality.yml) |
| 浏览器冒烟（Playwright） | `tests/e2e/`（M2-00 接入） | 未运行 | M2-00 完成前未接入；「首个可交互切片」定义为 M2 完成 |

## 2. 逐层验收矩阵

| 层 | 验收项 | 测试层级 | 状态 | 证据入口 |
| --- | --- | --- | --- | --- |
| B0 | 全新克隆一次安装并运行 `pnpm check` | 工程检查 | 已落地（增量维护） | [scripts/check-repo.mjs](../../scripts/check-repo.mjs) 必需文件清单、[package.json](../../package.json)、[CHANGELOG](../../CHANGELOG.md) 基线记录（PR #20，`97b7938`） |
| B1 | 同初始状态、种子、命令序列得到同状态哈希；存读档继续与不中断一致 | 单元 + 黄金场景 + 存读档一致性 | 未运行 | [simulation-core](../design/systems/simulation-core.md) |
| B2 | 本体内容、对战地图与任务数据经注册表加载并校验；引用完整性 | 单元 + 内容校验 | 未运行 | [content-registry](../design/systems/content-registry.md) |
| B3 | 1080p 平移缩放、拾取准确、HUD 节流、资产来源登记 | 浏览器冒烟 + 基准 | 未运行 | [UX_CONTROLS](../UX_CONTROLS.md) |
| S1 | 道路连通/断路可辨（4 向连接与斜向阶梯式、自动拼接）；窄路效率差异归 S4a（M3-06），不在 S1 验收 | 单元 + 浏览器冒烟 | 未运行 | [map-terrain](../design/systems/map-terrain.md)、[roads-logistics](../design/systems/roads-logistics.md) |
| S2 | 材料送达才施工（含 M3-06 基础单位/搬运/建筑工）；取消/返还确定；材料守恒；M3 内按 M3-01→02→03→05→04→06 单向顺序验证 | 单元 + 不变量/属性测试 | 未运行 | [construction](../design/systems/construction.md) |
| S3 | 原料/道路中断即停工、恢复即继续；无负库存、无凭空增减；含采集与生产链（金币链按 Q-20 拍板后补验）；S3 不验收吃饭 | 单元 + 黄金场景 + 不变量 | 未运行 | [economy-production](../design/systems/economy-production.md) |
| S4 | S4a（M3-06）：基础移动/寻路、搬运/建筑工最小任务、窄路效率差异可观察；S4b（M4-04）：每格 1 单位、侧身 10 tick、可改道、拥堵深化；无瞬移、无负库存、货物守恒；队列有界与拒绝事件 | 单元 + 不变量/属性测试 | 未运行 | [units-movement](../design/systems/units-movement.md) |
| S5 | 金币招募人形单位缺食饿死；食物约束人口；预置/转岗/士兵适用对象与食堂供餐/任务抢占按 Q-24/Q-25 拍板后补充验证 | 单元 + 黄金场景 | 未运行 | [population-food](../design/systems/population-food.md) |
| S6 | 经济转军队、战损反馈生产；固定种子战斗回放 | 单元 + 黄金场景 | 未运行 | [military-combat](../design/systems/military-combat.md) |
| P-对战 | 标准难度 AI 在测试对局中存在真实胜利可能；胜负/存读档/重开不绕过规则 | 黄金场景 + 浏览器冒烟 | 未运行 | [ai-standard](../design/systems/ai-standard.md)、[versus-mode](../design/systems/versus-mode.md) |
| P-任务 | 玩家可通关、无软锁、失败可理解；教学引导可用 | 黄金场景 + 浏览器冒烟 | 未运行 | [mission-mode](../design/systems/mission-mode.md) |
| 官方修改器 | 可呼出页面；仓库数量增/减/锁定；1 tick 完成生产与建造；可作弊命令放行而默认模式仍拒绝非法命令 | 单元 + 黄金场景 + 浏览器冒烟 | 未运行 | [cheat-console](../design/systems/cheat-console.md) |
| W-ART | 50%/100%/200% 组合场景可读性评审；来源与许可证登记齐全 | 可读性评审 + 清单核对 | 未运行 | [art-pipeline](art-pipeline.md)、[assets-inventory](assets-inventory.md) |
| 性能 | 1080p 60 fps；20 Hz 单 tick p95、内存、长稳与分配采样达标 | 基准报告 | 未运行 | [测试与基准基线](../TEST_AND_BENCHMARK.md) 模板 |
| W-REL | Web 与 Windows 均可运行两种形式；官方修改器页面全部验收通过（M6 完成，M8-05 前置）；名称与素材合规复核完成；发布产物无 LFS 指针与非 approved 资产 | 发布验收 | 未运行 | [路线图](../ROADMAP.md) 发布形态、[首版工作包](02-first-release.md) M8-05 |

## 3. 黄金场景与不变量登记

- 黄金场景：固定地图 ID、内容版本、初始状态、种子、命令序列与执行 tick 数；哈希算法按已接受的 ADR-0004 在 M0-02 写入规格/新 ADR 后锁定（见 [测试与基准基线](../TEST_AND_BENCHMARK.md) §2）。
- 黄金场景显式声明启用的系统子集/槽位；层级集成场景只注册本层所需槽位，M5-05、M7-04 等全链路场景才声明全系统；预期哈希变更须附首个偏离 tick/命令、原因与评审确认，禁止无说明批量刷新（见 [测试与基准基线](../TEST_AND_BENCHMARK.md) §2）。
- 不变量清单：库存守恒、施工材料守恒、道路连通、队列有界、确定性（同上 §3）。
- 每新增一个黄金场景，在本表登记场景 ID、输入文件、预期哈希或断言与运行命令。

## 4. 待接入

- Playwright 浏览器测试：作为 M2-00 前置接入（先于 M2-03～M2-05），`pnpm check` 在 `build` 之后执行 e2e，CI 安装 Chromium 并运行；「首个可交互切片」定义为 M2 完成。
- M2-04 的 `tests/e2e/render-smoke.spec.ts` 只做功能与渲染冒烟断言（画布非空、关键精灵/场景已挂载、无控制台错误），可留存截图作为 CI artifact，不做像素基线比对；M2-00/M8-05 需要真实二进制的 CI job 开启 `actions/checkout` 的 `lfs: true`。
- 视觉回归与截图阈值：在 M8-02 正式样张评审通过时确定阈值与基线管理方式（Q-15b），作为 `tests/e2e/visual.spec.ts` 的前置子任务；正式视觉基线只针对正式资产建立，不在 M2-04 建占位截图基线。

## 5. 实测记录

| 日期 | 命令 | 结果 |
| --- | --- | --- |
| 2026-12-28（审查修订后） | `pnpm run check:repo` | 检查 100 个文件，其中 98 个文本文件；校验 1315 个本地链接 |
| 2026-12-28（审查修订后） | `pnpm test` | 2 个测试文件、14 个用例通过 |
| 2026-12-28（第二轮修订后，Issue `#49`） | `pnpm check` | 全绿：`check:repo` 检查 101 个文件（99 个文本文件、1370 个本地链接）；lint、format:check、typecheck 通过；2 个测试文件 14 个用例通过；`tsc --noEmit && vite build` 通过 |

## 相关文档

- [测试与基准基线](../TEST_AND_BENCHMARK.md) · [首版里程碑方案](02-first-release.md) · [计划总览](README.md) · [路线图](../ROADMAP.md)
- [计划审查意见（2026-12-28）](review-2026-12-28.md) · [第二轮审查意见](review-2026-12-28-round2.md)
