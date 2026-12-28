# ADR-0002：TypeScript 技术路线与 Web + Windows（Electron）基线

- **状态**：Accepted
- **日期**：2026-12-27
- **取代**：[ADR-0001](0001-tech-baseline.md)
- **决策范围**：实现语言、渲染与界面技术、构建与测试工具、Web 与 Windows 发布形态
- **关联**：[架构](../ARCHITECTURE.md)、[游戏概念](../GAME_CONCEPT.md)、[路线图](../ROADMAP.md)、[ADR-0003](0003-runtime-memory-and-ai.md)

## 背景

ADR-0001 在仓库初始化时把 TypeScript + PixiJS 8 + React 19 定为默认基线，并把桌面打包留给后续 ADR。随后项目负责人确认了发布形态与语言选型：

- 首发同时面向 **Web** 与 **Windows App**，两者共享同一套核心逻辑与界面；
- 语言在 TypeScript 与 Rust 之间评估后，确定以 **TypeScript** 为主语言；
- 需要长期照顾大量单位的低分配运行时与 AI 行为的可编辑/可观察性，两者由 ADR-0003 单独约束。

因此本 ADR 取代 ADR-0001，成为当前生效的技术与发布基线。

## 决策

1. **主语言**：TypeScript（ESM，严格模式），模拟核心、内容、渲染、界面、工具与测试统一使用 TypeScript；v1 不以 Rust 作为主语言，也不要求引入 Rust 工具链。
2. **渲染与界面**：PixiJS 8 作为 2D 场景渲染层，React 19 负责 DOM HUD 与菜单；两者只消费核心的只读视图并提交命令，不承载领域规则。
3. **开发与构建**：Vite 负责开发服务器与静态构建，pnpm 11 是唯一包管理器，Node.js 24 LTS 作为开发与 CI 运行时；直接依赖版本由 `package.json` 与 `pnpm-lock.yaml` 锁定。当前直接依赖为 React 19.3、ReactDOM、PixiJS 8.24；质量工具为 TypeScript 6.0、Vite 8.4、Vitest 5.1、ESLint 10、typescript-eslint 8.77、Prettier 3.10。
   - TypeScript 当前锁定 **6.0.x**：npm 最新 7.x 尚未被 typescript-eslint 8.77 的 peer 范围支持；等 lint 工具链支持后再升级并更新锁文件。
4. **Web 发布**：Vite 静态构建作为 Web 版本；验收入口为桌面端最新两个大版本的 Chrome / Edge，1920×1080 为设计基线；移动端与 Safari 不在 v1 承诺范围内。
5. **Windows 发布**：采用 **Electron** 作为 Windows 外壳，与 Web 共用同一份 TypeScript 核心、PixiJS 场景与 React 界面。主进程与 preload 只做窗口、生命周期、文件系统与更新等薄适配，不承载规则；保持 `contextIsolation`、关闭 renderer 的 `nodeIntegration`，跨进程只暴露最小 API。
   - Electron 外壳与打包工具在垂直切片稳定后的打包阶段接入（见 [路线图](../ROADMAP.md)）；本 ADR 与首批依赖不提前引入 Electron / electron-builder，避免在玩法未验证前承担安装包、签名与更新复杂度。
6. **Rust 的位置**：v1 不引入 Rust。若首版开发 B3/S1–S6 基准证明某个模拟热点（例如超大规模寻路）确实超出预算，再以新 ADR 评估只把该热点抽成 Rust → WASM 或原生模块，保留 TypeScript 前端、工具链与界面。
7. **Tauri 的位置**：Tauri 2 的包体与内存优势有意义，但即使业务全部用 TypeScript，仍需 Rust 构建链与额外桌面适配；首版选择移动件更少的 Electron。只有安装包体积、启动或内存成为硬验收指标时才重新评估。
8. **配套约束**：内存、调度、AI 分层与行为编辑方式按 [ADR-0003](0003-runtime-memory-and-ai.md) 执行；模块边界与依赖方向以 [架构](../ARCHITECTURE.md) 为准。

## 理由

- 这是一个**重管理界面**的经营模拟：运输规则、库存、统计、告警、教程与设置更适合 React/DOM 生态；界面不是渲染引擎的附属品，而是核心体验的一半。
- **Web + Windows 共用代码**：核心与前端都使用 TypeScript，Electron 外壳只是薄适配，避免原生/WASM 双构建与两套调试链路。
- **Agent 协作效率**：TypeScript 的快速类型检查、Vite 热更新、Vitest 与后续 Playwright 截图反馈形成更短的修改—验证循环；Rust 编译器严格，但编译与借用检查会拉长循环。Rust 在 Agent 基础设施中的流行来自单二进制、沙箱、启动与嵌入需求，不能推出“Agent 更适合 Rust”或“Rust 更适合本游戏”。
- **模拟性能足够**：目标规模是 1,000 活动单位、20 Hz 与 60 fps 渲染，V8 配合数据导向结构与事件驱动调度足够；真的碰到上限时再按数据做热点优化，而不是提前重写。
- **美术与生态**：PixiJS、React、Vite 与 Electron 的 2D、界面与打包生态成熟，适合持续接入高清手绘等距素材。

## 备选方案

| 方案 | 否决或暂缓原因 |
| --- | --- |
| Rust 为主（egui/eframe、Bevy，或 Rust 核心 + TS 前端） | 管理 UI 与工具生态弱、开发与编译反馈更慢；Rust 核心 + WASM + 原生双路径复杂度高，而当前规模用 TS 足够。保留为未来热点优化手段 |
| Phaser 4 | 相对 PixiJS 提供更多游戏框架能力，Phaser 4.0 于 2026-04 发布并采用新渲染器；但本作的重 UI 仍需 React，核心仍要自研确定性模拟。若首版开发 B3 显示 PixiJS 底层胶水成本过高，可另写 ADR 评估迁移 |
| Godot 4 + C# | 桌面引擎成熟、C# 现代；但 Godot 4 的 C# 项目当前不能导出 Web（官方 Web 导出文档），与 Web + Windows 同时发布冲突；重表格 UI 也不如 React 省力 |
| Unity 6 + C# | 生态成熟，但对此 2D 经营项目偏重，编辑器/场景工作流与 CI 成本高；仅当团队已有强 Unity 积累时重新评估 |
| Tauri 2 作为 Windows 壳 | 包体更小，但引入 Rust 工具链与额外适配；首版不纳入，待体积、启动或内存成为硬指标再评估 |

## 后果

**正面**

- Web 与 Windows 共用一套语言、核心与界面，减少双端漂移。
- 依赖与门禁（lint、format、typecheck、test、build）已经可以机械化执行。
- 保留清晰的后路：桌面壳可换 Tauri，渲染可评估 Phaser，性能热点可按新 ADR 局部 Rust 化。

**代价与约束**

- PixiJS 不是完整游戏框架：循环、相机、输入、音频、资产加载与存档适配仍由项目自行实现，首版开发 B1/B3 必须投入这些基础工作。
- Electron 会带来较大的安装包与内存占用，且需要 Windows 代码签名、更新与分发策略；这些在打包阶段验证，本 ADR 不宣称已解决。
- 浏览器内存与主线程约束要求严格的低分配与调度纪律（ADR-0003），不能等到首版发布前再补。
- 当前 Web/Windows 验收入口仍是桌面 Chromium 系；跨浏览器与移动端适配不在 v1 范围。

## 复审触发条件

- 基准显示在参考硬件上无法在目标规模稳定 60 fps / 20 Hz，且 TypeScript 层优化后仍不足。
- 首个可交互切片显示 PixiJS 底层胶水成本过高，Phaser 4 能显著降低总成本。
- Windows 安装包体积、内存或启动时间成为硬性验收指标，需要评估 Tauri。
- 产品范围要求移动端、Safari 或非 Electron 的原生能力。
