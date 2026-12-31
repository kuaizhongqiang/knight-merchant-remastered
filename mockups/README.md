# 界面 Mockup 基座

> 状态：现行 · 固定 1920×1080 画布（原版 800×600 界面约 1.8× 高清复现）· 关联 Issue #53–#64

本目录是 **界面设计 Mockup**，不是生产页面。工程（Vite + React）与 Mockup 共用唯一的
[`src/styles/token.css`](../src/styles/token.css)、`base.css`、`components.css` 与
[`mockups/shared/mockup.css`](shared/mockup.css)。所有 Mockup 为静态 HTML + 共享 CSS + 最小原生
JS（仅状态切换/预览适配），不引入框架、不请求外部网络或字体。

## 运行

```powershell
pnpm dev
```

打开 <http://127.0.0.1:5173/mockups/>（Vite 根目录下的静态页面；Mockup 不进入生产构建）。
**所有 CSS 链接必须带 `?direct` 查询参数**（例：`href="/src/styles/token.css?direct"`），否则 Vite 开发服务器会把 CSS 当 JS 模块返回。每页顶部自动根据 `data-mockup-state` 生成状态切换按钮。`?state=<id>` 指定初始状态；
`?capture=1`（可加 `&state=<id>`）隐藏 Chrome 并以 1920×1080、100% 显示纯净画面，用于截图。

## 固定画布

- 画布：**1920×1080**，固定 1920px 宽；不做响应式重排、不做 4K / 窄屏 / 主题变体。
- 游戏内布局：`.mockup-game` = `.ui-sidebar`（360px）+ `.mockup-world`（1560×1080）。
- 尺寸、颜色、字体、间距、圆角、阴影全部来自 `token.css`；禁止在页面 CSS / HTML 内联样式 / SVG
  属性里写颜色字面量（hex、rgb()、hsl()、命名色）或 font-family 字面量。SVG 用
  `stroke="currentColor"` / `fill="currentColor"` 或 `var(--km-world-*)` 等 token 变量。
- 现有共享类：面板/纸卷/按钮/菜单格/命令格/货物格/建筑格/职业卡/进度条/列表行/步进器/表单/
  告警条/弹窗/tooltip/空状态/错误态/官方修改器面板等，详见 `styleguide/index.html` 与
  `src/styles/components.css`。页面布局 CSS 放各自目录，类名用 `mock-???` 前缀或页面块名，避免与共享组件冲突。

## 标准页面模板

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>页面名 · 界面 Mockup</title>
    <link rel="stylesheet" href="/src/styles/token.css?direct" />
    <link rel="stylesheet" href="/src/styles/base.css?direct" />
    <link rel="stylesheet" href="/src/styles/components.css?direct" />
    <link rel="stylesheet" href="/mockups/shared/mockup.css?direct" />
    <link rel="stylesheet" href="/mockups/<dir>/<page>.css?direct" />
  </head>
  <body class="mockup-body">
    <header class="mockup-chrome">
      <a class="mockup-chrome__brand" href="/mockups/index.html">← 界面 Mockup</a>
      <h1 class="mockup-chrome__title">页面名</h1>
      <div class="mockup-chrome__controls" data-mockup-state-controls></div>
      <button class="mockup-chrome__link" type="button" data-mockup-capture>截图模式</button>
    </header>
    <main class="mockup-viewport">
      <div class="mockup-stage">
        <div class="mockup-frame" data-mockup-frame>
          <section class="mockup-state" data-mockup-state="idle" data-mockup-label="无选中">
            <div class="mockup-screen"><!-- 1920×1080 内容 --></div>
          </section>
          <!-- 其他状态 -->
        </div>
      </div>
    </main>
    <section class="mockup-notes">
      <h2>设计说明</h2>
      <p>与原版的对应、偏离、占位说明。</p>
    </section>
    <script src="/mockups/shared/mockup.js"></script>
  </body>
</html>
```

## 原创与占位红线

- **禁止**使用任何原版截图、贴图、字标、交叉剑/盾徽、地图、场景插画、单位/货物图标或字体；
  画面中的场景、建筑、单位、图标均为自绘 CSS/SVG 占位并标注「场景占位 / 原创占位」。
- SVG 图标引用共享自绘雪碧图：`<svg class="ui-icon ui-icon--lg" aria-hidden="true"><use href="/mockups/shared/icons.svg#icon-hammer"></use></svg>`。
  雪碧图现有 97 个 symbol，已按 Issue `#165`（并随 `#163` 同步葡萄/渔场资源点）补齐 30 货物 / 8 资源 / 28 建筑 role / 9 类停工原因所需图标，逐项映射见 [界面风格基线](../docs/design/05-ui-style-baseline.md) §6，展示页见 `styleguide/index.html`。
  可用 id 见 `shared/icons.svg` 或 `styleguide/index.html`。
- 页面顶部 Chrome、说明与状态切换不属于 1920×1080 画面；截图模式自动隐藏。

## 目录与 Issue 对应

| 目录 | 内容 | 关联 Issue |
| --- | --- | --- |
| `classic/` | 经典侧栏交互原型（2026-12-29 维护者确认方向）：主菜单/单张地图、等距世界、左侧栏原位面板、消息卷轴与 F10 修改器；底部羊皮纸仅用于消息 | #53 |
| `styleguide/` | 共享组件样张（全部状态） | #56 |
| `hud/` | 游戏内 HUD | #59 |
| `build-production/` | 建造、施工与生产面板 | #60 |
| `management/` | 仓库、物流、招募与军队面板 | #61 |
| `flows/` | 主菜单、任务简报、结算、设置与存读档 | #62 |
| `cheat-console/` | 官方修改器与通用浮层 | #63 |
| `shared/` | Mockup 外壳、状态切换、共享自绘图标 | #58 |

## 设计依据

- [界面风格基线](../docs/design/05-ui-style-baseline.md)
- [界面设计系统与 token 规范](../docs/design/06-ui-design-system.md)
- [界面 Mockup 评审记录](../docs/design/07-ui-mockup-review.md)
- 原始需求 Issue：#53（考证与基线）、#54（token 规范）、#55–#58（底座与基座）、#59–#63（页面 Mockup）、#64（评审）。
