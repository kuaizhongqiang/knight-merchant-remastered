# 第三方声明

本文件列出随项目分发或参与构建的第三方组件、字体、音频与其他素材及其许可证。规则见 [素材政策](docs/ASSET_POLICY.md)；素材条目的详细来源记录在 [assets/manifest](assets/manifest/README.md)。

## 当前状态

截至 2026-12-27（策划阶段的前置基线），仓库包含以下直接第三方依赖，由 pnpm 锁文件固定版本；许可证以各安装包内的 LICENSE 文件为准。

### 运行时依赖

| 包 | 版本 | 许可证 | 用途 |
| --- | --- | --- | --- |
| `pixi.js` | 8.24.0 | MIT | 2D 场景渲染 |
| `react` | 19.3.1 | MIT | UI 组件模型 |
| `react-dom` | 19.3.1 | MIT | DOM 渲染 |

### 开发与质量工具（不随运行时包分发）

| 包 | 版本 | 许可证 | 用途 |
| --- | --- | --- | --- |
| `@eslint/js` | 10.0.1 | MIT | ESLint 官方推荐规则 |
| `@types/node` | 24.19.5 | MIT | Node.js 类型定义 |
| `@types/react` | 19.3.4 | MIT | React 类型定义 |
| `@types/react-dom` | 19.3.0 | MIT | ReactDOM 类型定义 |
| `@vitejs/plugin-react` | 6.4.0 | MIT | Vite React 插件 |
| `@playwright/test` | 1.64.0 | Apache-2.0 | 浏览器端到端测试 |
| `eslint` | 10.17.0 | MIT | 静态检查 |
| `eslint-config-prettier` | 10.2.0 | MIT | 关闭与 Prettier 冲突的规则 |
| `eslint-plugin-react-hooks` | 7.1.1 | MIT | React Hooks 规则 |
| `globals` | 17.15.1 | MIT | ESLint 全局变量表 |
| `prettier` | 3.10.3 | MIT | 代码格式化 |
| `typescript` | 6.0.3 | Apache-2.0 | 类型检查与编译 |
| `typescript-eslint` | 8.77.0 | MIT | TypeScript ESLint 集成 |
| `vite` | 8.4.6 | MIT | 开发服务器与构建 |
| `vitest` | 5.1.2 | MIT | 单元测试 |

### 随包字体（运行时自托管）

| 字体 | 版本 / 来源 | 许可证 | 用途与修改 |
| --- | --- | --- | --- |
| Noto Sans SC（可变字体 woff2，中文 + 拉丁/数字子集） | `@fontsource-variable/noto-sans-sc@6.0.2`（上游 Noto CJK，SIL OFL 1.1） | OFL-1.1 | 正文/HUD 中英文黑体；运行时副本仅重命名，见 `assets/manifest/licenses/noto-sans-sc-OFL.txt` |
| Noto Serif SC（可变字体 woff2，中文 + 拉丁/数字子集） | `@fontsource-variable/noto-serif-sc@6.0.2`（上游 Noto CJK，SIL OFL 1.1） | OFL-1.1 | 标题/数字中英文衬线；运行时副本仅重命名，见 `assets/manifest/licenses/noto-serif-sc-OFL.txt` |

许可证全文与来源记录：`assets/manifest/licenses/noto-fonts-source.md`。字体登记见 `assets/manifest/assets.json`（`font-noto-sans-sc`、`font-noto-serif-sc`）。

### 传递依赖快照

`pnpm licenses list` 在 2026-12-27 的完整安装树（含直接与传递依赖）许可分布为：MIT 146、Apache-2.0 15、ISC 10、BSD-2-Clause 5、BSD-3-Clause 4、BlueOak-1.0.0 2、MPL-2.0 2、CC-BY-4.0 1。其中 MPL-2.0 为 `lightningcss` 及其平台包（Vite 构建期使用，不随运行时包分发），CC-BY-4.0 为 `caniuse-lite` 浏览器数据。完整依赖与版本以 [pnpm-lock.yaml](pnpm-lock.yaml) 为准；首版发布前执行完整许可证审计并随包附所需声明。本段是工程记录，不构成法律意见。

Electron 与 electron-builder 尚未加入依赖；引入时同步更新本文件。Playwright 已按上表加入开发依赖。

## 引入时如何更新

- **运行时依赖**（npm 包、引擎等）：列出名称、版本、许可证与项目内用途；许可证全文或链接随更新提交，必要时附 NOTICE 文本。
- **随包字体、图像、音频与其他素材**：在 `assets/manifest` 中逐条登记，并在此列出需要对外展示的署名、许可证链接与修改说明。
- **开发工具**（构建器、测试框架等，不随产品分发）：仍在锁文件与依赖清单中保留，许可证发生变化时复核兼容性。
- 更新本文件是 [贡献指南](CONTRIBUTING.md) 完成定义的一部分；引入大型或 Copyleft 依赖前须先经维护者批准并评估是否需要 ADR。
