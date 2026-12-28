# ADR-0007：工具脚本依赖边界（Accepted，修订架构分层依赖表）

- **状态**：Accepted（已接受，2026-12-28 维护者决定，Issue `#51`；自接受日起生效）
- **日期**：2026-12-28（按 Issue `#51` 维护者拍板方向 A 起草并同日接受）
- **关联**：[架构](../ARCHITECTURE.md)、[首版里程碑方案](../plan/02-first-release.md) M1-01/M1-06/M4-05、Issue `#51`
- **接受记录**：维护者于 2026-12-28 答复 Issue `#51` 时接受本 ADR 全部内容。

## 背景

架构分层白名单目前只允许 `tools/` 依赖 `contracts`、`content` 与 Node API；但 M1-06 的 `tools/bench-tick.mjs` 与 M4-05 的 `tools/bench-sim.mjs` 需要直接驱动 `core` 公开入口以生成基准场景并测量单 tick p95、内存与分配采样。Issue `#51` 中维护者拍板方向 A：以新 ADR 修订依赖表，允许 `tools/` 依赖 `core` 公开入口。

## 决策内容（已接受）

1. 允许 `tools/` 依赖 `contracts`、`content` 与 `core` 的**公开入口**（如包入口/明确导出的公共 API），仅用于基准、校验与诊断脚本。
2. `tools/` 仍不得依赖 `render`、`ui`、`app`；不得反向被运行时代码导入。
3. M1-01 的本地 ESLint 依赖边界规则同步更新：`tools` 白名单为 `contracts`/`content`/`core` 公开入口 + Node API；禁止 `tools` 导入 `core` 内部私有模块（以公开入口导出为准）。
4. 自 2026-12-28 接受起，`tools/` 可按本 ADR 依赖 `core` 公开入口；实现时同步更新架构表与 M1-01 的 ESLint 依赖边界规则。

## 影响与回写

- 更新 [架构](../ARCHITECTURE.md) 分层依赖表的 `tools/` 行与 ESLint 白名单说明。
- 更新 [首版里程碑方案](../plan/02-first-release.md) 约定与 M1-01/M1-06/M4-05 工作包（「完成 Q-22 的 ADR 修订」改为按 ADR-0007 实现）。
- 不影响 `src/core` 纯度规则、固定步长与确定性约束。

## 复审触发条件

- 需要新增工具依赖层或 `tools` 需要访问 `core` 非公开内部模块时。
- `core` 公开入口无法稳定支撑基准工具时。

## 相关文档

- [架构](../ARCHITECTURE.md) · [测试与基准基线](../TEST_AND_BENCHMARK.md) · [计划总览](../plan/README.md)
