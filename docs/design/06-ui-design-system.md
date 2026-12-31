# 界面设计系统与 token 规范

> 状态：现行规范 v1.0 · 2026-12-28 · 关联 Issue #54、#55、#56、#57
> 配套：[界面风格基线](05-ui-style-baseline.md)、[Mockup 目录](../../mockups/README.md)、[美术方向](../ART_DIRECTION.md)

## 0. 设计基准（已确认）

- 最终界面**固定 1920px 宽 / 1920×1080 设计画布**，是原版 800×600 界面的高清复现（约 1.8×）：
  侧栏 360px、界面高 1080px、世界区 1560×1080。
- 所有尺寸写入固定 token；**不做流式/响应式布局、不做 4K 缩放、不做主题切换**。
- 工程（Vite + React）与 `mockups/` 共用同一份 `src/styles/token.css` 与共享 CSS；
  Mockup 为静态 HTML + 共享 CSS + 最小原生 JS。

## 1. 文件结构与职责

| 文件 | 职责 | 允许内容 |
| --- | --- | --- |
| `src/styles/token.css` | 唯一 token 来源 | 仅自定义属性声明；**唯一**允许出现颜色字面量与字体族字面量的地方 |
| `src/styles/base.css` | reset、排版、焦点环、选中态、滚动条、减弱动效 | 只引用 token |
| `src/styles/components.css` | 共享组件类（按钮、面板、侧栏、命令格、货物格、羊皮纸、弹窗、修改器等） | 只引用 token；间距/圆角/阴影/字号等必须走 token |
| `src/styles/app.css` | 工程起始页面的私有布局 | 只引用 token |
| `src/styles/index.css` | 工程 CSS 入口，按顺序引入以上四层 | 仅 `@import` |
| `mockups/shared/mockup.css` | Mockup 外壳、1920×1080 画框、场景占位、说明区 | 只引用 token |
| `mockups/shared/mockup.js` | 状态切换、自动适配查看缩放、截图模式 | 原生 JS，无依赖 |
| `mockups/<dir>/*.css` | 单页/单屏私有布局 | 只引用 token，无颜色/字体字面量 |

**引入顺序**：`token.css` → `base.css` → `components.css` → 页面 CSS（`app.css` 或 `mockups/<dir>/*.css`）。
工程入口为 `src/styles/index.css`（`src/main.tsx` 引入）；Mockup 按上述顺序直接 `<link>` 引用。

## 2. Token 分层与命名

- 统一前缀 `--km-`，kebab-case；颜色/尺寸/字体等原语与语义别名分开。
- 原语：`--km-wood-*`、`--km-stone-*`、`--km-paper-*`、`--km-cream-*`、`--km-gold-*`、
  `--km-green-*`、`--km-red-*`、`--km-amber-*`、`--km-blue-*`、`--km-team-*`、`--km-world-*`。
- 语义：`--km-color-surface`、`--km-color-paper`、`--km-color-text`、`--km-color-title`、
  `--km-color-focus`、`--km-color-success|warning|danger|info`、`--km-color-team-1..4`。
- 组件只消费语义/原语 token；**状态色与队伍色分离**，不得用队伍色表达状态。
- 尺寸 token：`--km-canvas-width|height`、`--km-sidebar-*`、`--km-minimap-*`、`--km-crest-height`、
  `--km-menu-*`、`--km-command-*`、`--km-goods-*`、`--km-building-*`、`--km-card-*`、
  `--km-paper-panel-*`、`--km-main-menu-*`、`--km-button-*`、`--km-space-*`、`--km-radius-*`、
  `--km-border-width-*`、`--km-icon-size-*`、`--km-modal-*`、`--km-cheat-panel-width`。
- 排版 token：`--km-font-family-title|body|number`、`--km-font-size-*`、`--km-font-weight-*`、
  `--km-line-height-*`、`--km-letter-spacing-*`。
- 材质与阴影 token：`--km-gradient-*`（木、石、羊皮纸、金色、条槽、雕纹边框、世界占位等）、
  `--km-shadow-*`、`--km-border-*`、`--km-gradient-carved-border`。
- 层级与动效：`--km-z-*`（world 0 → sidebar 10 → paper-panel 20 → hint 25 → alert 30 →
  cheat 35 → modal-backdrop 40 → modal 50 → toast 60 → tooltip 70）；`--km-duration-*`、
  `--km-ease-standard`。
- 新增/弃用 token 需在 PR 说明用途、是否可被其他模块复用、是否替代旧值；同义 token 不并存。

## 3. 关键 token 值

| 类别 | Token | 值 / 说明 |
| --- | --- | --- |
| 画布 | `--km-canvas-width / height` | 1920px / 1080px |
| 侧栏 | `--km-sidebar-width` | 360px（内容宽 314px + 内边距 + 14px 雕纹边） |
| 世界 | `--km-world-width` | 1560px |
| 小地图 | `--km-minimap-frame-height / size` | 312px / 282px |
| 标题徽记 | `--km-crest-height` | 154px（1920×1080 固定显示） |
| 菜单行 | `--km-menu-row-height / gap` | 64px / 6px；4 等分 |
| 命令格 | `--km-command-size / gap` | 82px / 8px；3 列 |
| 羊皮纸面板 | `--km-paper-panel-height` | 248px |
| 职业卡 | `--km-card-width / height` | 176px / 182px |
| 主菜单按钮 | `--km-main-menu-button-width / height` | 420px / 60px；间隔 10px |
| 货物格 / 建筑格 | `--km-goods-cell-size` / `--km-building-cell-size` | 68px（4 列）/ 58px（5 列） |
| 字体 | `--km-font-family-title / body / number` | 开源中文宋/楷回退栈 / 黑体回退栈 / 等宽数字衬线回退栈 |
| 字号 | `--km-font-size-xs … display` | 13 / 15 / 17 / 19 / 22 / 26 / 32 / 40 / 36(crest) / 64px |
| 焦点环 | `--km-focus-ring-width / offset` | 3px / 2px，颜色 `--km-focus #ffe28a` |

完整清单与原始色值见 [token.css](../../src/styles/token.css)。

## 4. 对比度（WCAG AA）

测量方式：sRGB 相对亮度按 WCAG 2.x 公式计算，对比度 = (L1 + 0.05) / (L2 + 0.05)。目标：正文/正文级
小字 ≥4.5:1；≥18.66px 粗体或 ≥24px 常规大字 ≥3:1；非文本控件/焦点环 ≥3:1。

| 前景 | 背景 | 实测对比度 | 用途 |
| --- | --- | --- | --- |
| `--km-cream-strong #fff6e2` | `--km-wood-mid #745435` | 6.38 | 木面正文/标签（最浅木底） |
| `--km-cream #f1e4c8` | `--km-wood-base #563c25` | 8.06 | 正文 |
| `--km-cream-soft #d8c7a5` | `--km-wood-base #563c25` | 6.11 | 次级说明 |
| `--km-cream-muted #c9b896` | `--km-wood-base #563c25` | 5.21 | 弱化文字 |
| `--km-gold #ecd06c` | `--km-wood-base #563c25` | 6.67 | 金色标题 |
| `--km-gold-bright #ffe28a` | `--km-wood-dark #332315` | 11.85 | 主菜单/强调文字 |
| `--km-ink #2b241b` | `--km-paper-base #d3ba8c` | 8.15 | 羊皮纸正文 |
| `--km-ink #2b241b` | `--km-paper-mid #b99b6d` | 5.82 | 羊皮纸最暗底上的正文 |
| `--km-cream-strong #fff6e2` | `--km-stone-dark #706a5b` | 5.01 | 深石按钮文字（渐变最亮端） |
| `--km-stone-ink #353029` | `--km-stone-base #b6af9b` | 5.97 | 浅石按钮刻线图标 |
| `--km-red-bright #ff8b6c` | `--km-wood-dark #332315` | 6.58 | 危险/关闭交付标记 |
| `--km-green-bright #79dc6a` | `--km-wood-dark #332315` | 8.81 | 成功/进度文字与图标 |
| `--km-blue #7ca7c4` | `--km-wood-dark #332315` | 5.88 | 信息提示 |

- 文字按钮统一用深石底 `--km-gradient-button`（cream 文字对比度 ≥5:1）；浅石浮雕按钮
  （菜单/命令/步进）用深石色刻线图标（`--km-stone-ink`），满足非文本 3:1。
- 状态表达不得只依赖颜色：必须同时使用图标 + 文字/形状（如红色关闭交付角标「↩」、锁定「?」）。
- 焦点环：全局 `:focus-visible` 金色 3px outline + 外圈暗影，浅色底与深色底均可见。

## 5. 共享组件契约

- 命名：统一 `.ui-` 前缀与块/元素/状态命名（如 `.ui-panel`、`.ui-bar__fill`、`.is-selected`）。
- 必需组件（见 `mockups/styleguide/index.html` 与 `components.css`）：
  - 文字：`.ui-heading--gold|cream|sm|lg|xl`、`.ui-label--*`、`.ui-prose`、`.ui-num`、`.ui-kbd`；
  - 表面：`.ui-panel`（木/深木/内嵌/羊皮纸）、`.ui-divider`、`.ui-rule`、`.ui-paper`（`--scroll`/`--note`/`--torn`）；
  - 按钮：`.ui-button`（`--primary|--danger|--ghost|--small|--large|--icon|--block|--menu`）、
    `.ui-icon-button`、`.ui-menu-button`、`.ui-command-grid > .ui-command-button`、`.ui-step-button`、
    `.ui-tool-cell`；
  - 表单：`.ui-field`、`.ui-input`、`.ui-select`、`.ui-textarea`、`.ui-checkbox`、`.ui-radio`、
    `.ui-toggle`、`.ui-slider`、`.ui-stepper`、`.ui-step-row`；
  - 数据：`.ui-bar`（`--sm|--partial|--danger|--empty`）、`.ui-stat-row`、`.ui-badge`、`.ui-status-chip`、
    `.ui-list-row`、`.ui-priority-row`、`.ui-stat-list`；
  - 原版专属：`.ui-sidebar` 及其 `__minimap|__crest|__menu|__context|__commands|__empty`、
    `.ui-scroll-frame`、`.ui-crest`、`.ui-hint-tab`、`.ui-goods-grid > .ui-goods-cell`、
    `.ui-building-grid > .ui-building-cell`、`.ui-choice-row > .ui-choice-card`、`.ui-paper-tab`、
    `.ui-paper-panel`、`.ui-portrait-scroll`、`.ui-unit-summary`；
  - 反馈：`.ui-alert-bar > .ui-alert`、`.ui-hint-note`、`.ui-toast`、`.ui-tooltip`、`.ui-modal`、
    `.ui-empty-state`、`.ui-error-state`、`.ui-loading`、`.ui-cheat-panel`。
- 状态类约定：`.is-active`、`.is-selected`、`.is-disabled`、`.is-pressed`、`.is-locked`、`.is-off`、
  `.is-empty`；可访问状态优先用 `[aria-pressed="true"]`、`[aria-selected="true"]`、`disabled`。
- 组件不绑定 React、不引入新依赖；工程未来 HUD 直接复用类名。

## 6. 硬编码规则与守卫

1. `token.css` 之外任何文件禁止颜色字面量（`#hex`、`rgb()`、`rgba()`、`hsl()`、`hsla()` 与命名色）。
2. `token.css` 之外禁止 `font-family` 字面量，必须 `var(--km-font-family-*)`。
3. `components.css` 中 `padding | margin | gap | border-radius | box-shadow | font-size | line-height`
   禁止原始长度值（必须是 `var(--km-*)`、0、auto、inherit 等）。
4. 内联 `style`、`<style>`、SVG 的 `fill/stroke/color` 等属性禁止颜色字面量；
   SVG 用 `currentColor`、`none` 或 `var(--km-*)`。
5. 允许例外：`transparent`、`currentColor`、`inherit`、`none`、`initial`、`unset`。
6. 每个 `mockups/**/*.html` 必须引用 `/src/styles/token.css`、`/src/styles/base.css`、
   `/src/styles/components.css`、`/mockups/shared/mockup.css`。
7. 守卫由 `tests/unit/style-tokens.test.ts` 实现并随 `pnpm check` 运行；新增例外须在测试中写明理由。

## 7. 图标与质感

- 图标统一用自绘 SVG 雪碧图 `mockups/shared/icons.svg`（`<use href="/mockups/shared/icons.svg#icon-*">`），
  当前 95 个 symbol；30 货物 / 6 资源 / 28 建筑 role / 9 类停工原因的内容键映射见
  [界面风格基线](05-ui-style-baseline.md) §6（Issue `#165` 对齐）。
  线性/浮雕语法；SVG 内只允许 `currentColor`、`none` 或 token 变量。
- 木纹/纸纹/浮雕均用 CSS 渐变、阴影与 token 变量实现；不引外部图片、CDN 或网络字体。
- 页面特有布局 CSS 放在各自 Mockup 目录，只用 token；共享组件优先复用，不复制样式。

## 8. 非目标

- 不做亮/暗主题切换；不做运行时 JS token；不做响应式断点；不引入预处理器、Tailwind、UI 框架或图标库。
- 不把原版位图、字标或图标作为 token/组件素材。

## 9. 变更记录

- 2026-12-28：初版。确定唯一来源、文件结构、token 分层、关键尺寸、对比度清单与硬编码守卫规则。
