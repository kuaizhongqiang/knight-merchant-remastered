# ADR-0008：hand 阵营模型公共契约（Accepted）

- **状态**：Accepted（已接受，2026-12-28 维护者决定，Issue `#51`；自接受日起生效）
- **日期**：2026-12-28（按 Issue `#51` 维护者拍板方向 A 起草并同日接受）
- **关联**：[架构](../ARCHITECTURE.md)、[ADR-0004（Accepted）](0004-simulation-and-save.md)、[simulation-core](../design/systems/simulation-core.md)、[content-registry](../design/systems/content-registry.md)、[首版里程碑方案](../plan/02-first-release.md) M0-02/M1-01/M1-05、Issue `#51`
- **接受记录**：维护者于 2026-12-28 答复 Issue `#51` 时接受本 ADR 全部内容。

## 背景

游戏概念确认有玩家与 AI 两个“手”（阵营），后续对战与多 AI 需要按阵营独立的资产、权限与命令校验。Issue `#51` 中维护者拍板采用方向 A：把 hand 阵营模型作为 M1 公共契约，并由 ADR 定稿 `HandId` 归属字段、命令发送方与权限校验、存档字段。

## 决策内容（已接受）

1. 世界状态包含阵营表（首版至少玩家与 AI，预留测试多 AI）与稳定 `HandId`；`HandId` 在存档中保持稳定。
2. 建筑、单位、库存、招募队列、解锁与物流预留均携带归属字段（`handId`）；内容定义本身不含归属字段。
3. 命令携带发送方 `HandId`；校验阵营权限：跨阵营或无权限操作按非法命令拒绝并产生拒绝事件。
4. M1-01 的公共契约（`src/contracts/world.ts`、`commands.ts`、`reservations.ts` 等）与 M1-05 存档字段从骨架起预留阵营表与 `handId`；读档重建时按存档恢复。
5. 自 2026-12-28 接受起，各系统规格 §3.1 可把阵营归属条款引用为已确认；原草案条目（simulation-core `SIM-D4`、content-registry `REG-D2` 等）按本 ADR 升入 §3.1。
6. 内容数据、配方、货物/建筑定义不写 `handId`；只有运行时实体与状态带归属。

## 影响与回写

- 新增/同步 `src/contracts/world.ts` 的 HandId 类型与阵营表契约（M1-01），M1-05 存档字段与测试（跨阵营拒绝、按阵营隔离、存读档一致）。
- 同步 [simulation-core](../design/systems/simulation-core.md)（SIM-D4 → 接受后进入 §3.1）、[content-registry](../design/systems/content-registry.md)（REG-D2）、[架构](../ARCHITECTURE.md)、AI/对战/修改器与物流规格中的归属/权限条款。
- 首版只做本地单人对战 AI/任务，不引入联机；多 AI 为后续扩展预留。

## 复审触发条件

- 引入联机、多玩家或更多阵营类型时。
- 需要跨阵营共享/转移资产（贸易、俘获等）规则时。

## 相关文档

- [ADR-0004（Accepted）](0004-simulation-and-save.md) · [架构](../ARCHITECTURE.md) · [模拟核心规格](../design/systems/simulation-core.md) · [内容注册表规格](../design/systems/content-registry.md)
