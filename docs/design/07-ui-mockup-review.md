# 界面 Mockup 评审记录（自检阶段）

> 状态：自检完成，待维护者评审签收 · 2026-12-28
> 关联：Issue #53–#64 · 基线：[05-ui-style-baseline.md](05-ui-style-baseline.md)、[06-ui-design-system.md](06-ui-design-system.md)、[Mockup 说明](../../mockups/README.md)

## 1. 范围与交付

本记录对应 UI 里程碑（UI-1 界面设计系统基线 + UI-2 高保真界面 Mockup 与评审）的首轮实现。

| Issue | 交付 | 状态 |
| --- | --- | --- |
| #53 | 界面风格考证与 `docs/design/05-ui-style-baseline.md` | 已落盘，待评审 |
| #54 | token 规范与 `docs/design/06-ui-design-system.md` | 已落盘，待评审 |
| #55 | `src/styles/token.css`、`base.css`、`index.css` | 已完成 |
| #56 | `src/styles/components.css`、`mockups/styleguide/`（4 个样张状态） | 已完成 |
| #57 | `src/styles/app.css`、工程起始页迁移、`tests/unit/style-tokens.test.ts` 守卫 | 已完成 |
| #58 | `mockups/` 基座：索引、外壳、状态切换、截图模式、自绘图标雪碧图 | 已完成 |
| #59 | `mockups/hud/`（8 个状态） | 已完成 |
| #60 | `mockups/build-production/`（9 个状态） | 已完成 |
| #61 | `mockups/management/`（14 个状态） | 已完成 |
| #62 | `mockups/flows/`（14 个状态） | 已完成 |
| #63 | `mockups/cheat-console/`（6 个状态）与通用浮层 | 已完成 |
| #64 | 本评审记录与最终门禁 | 自检完成，待维护者签收 |

## 2. 界面 / 状态矩阵核对

共 6 个页面、55 个状态；每个状态固定 1920×1080，均由 `?capture=1&state=<id>` 截图。

| 页面 | 状态（`data-mockup-state`） |
| --- | --- |
| `mockups/styleguide/` | `foundations`、`controls`、`surfaces`、`feedback` |
| `mockups/hud/` | `idle`、`building-running`、`building-stalled`、`worker`、`unit`、`paused`、`alerts`、`hint` |
| `mockups/build-production/` | `build-menu`、`placement-ok`、`placement-blocked`、`road-construction`、`construction`、`workshop-running`、`workshop-stalled`、`workshop-stalled-road`、`full-storage` |
| `mockups/management/` | `storehouse`、`storehouse-empty`、`storehouse-full`、`distribution`、`statistics`、`statistics-empty`、`school`、`school-idle`、`school-queue-full`、`school-no-gold`、`barracks`、`barracks-no-citizen`、`barracks-no-equipment`、`squad` |
| `mockups/flows/` | `main-menu`、`main-menu-hover`、`mission-map`、`briefing`、`result-lost`、`result-win`、`options`、`settings`、`save-load`、`save-empty`、`save-overwrite`、`save-corrupt`、`pause`、`tutorial-hint` |
| `mockups/cheat-console/` | `disabled`、`enabled`、`locked`、`empty`、`denied`、`overlays` |

对照 #53 界面清单：主菜单（flows）、任务地图/简报（flows）、游戏内 HUD（hud）、仓库（management）、建造菜单与放置/施工（build-production）、生产建筑（build-production）、物资分配与统计（management）、学堂/兵营/职业选择（management）、工人/单位（hud/management）、选项/设置/存读档（flows）、教学提示（hud/flows）、任务结算（flows）、官方修改器（cheat-console）、通用浮层（styleguide/cheat-console）均已覆盖。

## 3. 原版结构还原与偏离

**已还原的结构**

- 固定 1920×1080 画布；左侧栏 360px + 世界区 1560×1080；侧栏木框小地图置顶、原创标题徽记、4 个石质菜单按钮（锤/天平/账册/羽毛笔）、上下文信息区、底部 3 列命令格、侧栏右缘提示纸签；无顶部资源栏。
- 四个菜单位于侧栏原位切换（建造/物资分配/统计/选项）；底部羊皮纸面板用于学堂/兵营职业选择；主菜单为全屏做旧羊皮纸 + 竖排石质按钮；任务简报为地图 + 右侧卷轴；结算为全屏场景 + 统计列表 + 底部双按钮。
- 资源与告警采用已确认方案：仓库 4 列货物格、统计菜单；世界区底部告警条 + 侧栏提示纸签。

**有意的偏离 / 原创补充**

- 键位一律遵循本项目 UX_CONTROLS §6（Space 暂停、1/2/3 速度、Home 重置缩放、F10 修改器），不显示原版 1–4 菜单热键。
- F10 官方修改器、tooltip、toast、现代设置/存读档面板为原创设计或现代化补充；原版没有对应界面。
- 标题徽记、纹章、地图、场景、建筑、单位、货物图标全部为自绘原创占位，并标注「原创占位 / 场景占位」；未使用原版字标、交叉剑/羽毛笔、盾徽、地图、场景图或字体。
- 学堂/兵营共用底部羊皮纸面板；管理的统计、选项、存读档按手册描述与规格推演，没有清晰原版截图可逐像素对照。
- 建造分类名称、16 个可建建筑、占地、成本、耐久、进度、队列、金币等数值均为演示占位，非平衡数据。

## 4. 可读性与无障碍自检

- 正文/标题/按钮/羊皮纸/石质图标对比度见 [06-ui-design-system.md](06-ui-design-system.md) §4（正文 ≥4.5:1、大字 ≥3:1、非文本 ≥3:1）。
- 状态均同时使用图标 + 文字/形状（如关闭交付「↩」、锁定「?」、「✓/✕/⚠」徽标、虚线/实线状态条），不只靠颜色。
- 全局 `:focus-visible` 金色焦点环（3px）、禁用态、减少动效媒体查询已加入 base.css；组件样张展示焦点、禁用、错误、空、加载等状态。
- 55 个状态已用无头 Edge 在 1920×1080（`?capture=1`）逐一生成截图，无失败；逐页 contact sheet 目检 + 关键页面放大目检，未见裁切、横向溢出或全图滚动条。50% 缩略下标题、告警与主要按钮可辨。

## 5. 一致性与守卫检查

- `src/styles/token.css` 是唯一颜色/字体字面量来源；`tests/unit/style-tokens.test.ts` 4 项全过：
  - token 锁定 1920×1080 / 360px 侧栏 / 1560px 世界区；
  - `src/`、`mockups/` 的 CSS/HTML/TSX/SVG 无 token 之外的颜色或 font-family 字面量；
  - 每个 Mockup HTML 均引入 token/base/components/mockup 四份共享 CSS（带 `?direct`，Vite 开发服务器才能返回 CSS）；
  - 共享组件 CSS 的间距/圆角/阴影/字号/行高必须走 token。
- 全部页面通过 `/mockups/` 索引链接访问；页面均无外部 CDN、图片、字体或脚本请求。
- 自绘图标雪碧图 `mockups/shared/icons.svg` 已在 `assets/manifest/assets.json` 登记为 `planned` / `placeholder`，AI 辅助记录在 `assets/manifest/prompts/ui-mockup-icon-sprite.md`；未新增其他美术/字体/音频文件。
- 本次自检命令：`pnpm check`（repo-check、lint、format:check、typecheck、test、build）全部通过；55 个状态截图均已在 1920×1080 生成。

## 6. 待维护者评审确认

1. 固定 1920×1080、左侧栏 360px、世界区 1560px 的整体比例与实际观感（见 `mockups/`）。
2. 状态条底部告警条与提示纸签展开方式、暂停/速度档在世界区的呈现。
3. 设置/存读档以全屏木石面板承载（原版选项在侧栏原位）；是否需要改为侧栏原位。
4. 学堂/兵营底部羊皮纸面板的页签悬出量、卡面占位与文案。
5. 统计/物资分配中示例建筑、队伍与数值占位是否足够支撑后续 M2-05 实现。
6. 其余未决细节（步进 ±10、非法数值夹取、只读/不存在仓库、默认禁用是否可呼出等）见 `docs/design/systems/cheat-console.md` 的 M6 前待细化项。

## 7. 下一步

- 维护者评审通过后：在 #64 签收并冻结本版为 M2-05 HUD 实现基线；按仓库流程推送分支、创建关联 Issue 的 PR、通过 `repo-check` / `issue-link` / `quality` 后 Squash 合并。
- 未通过项拆成新 Issue；正式标题徽记、场景插画、建筑/单位/货物图标与字体在后续美术阶段产出并按素材政策登记。
- 本轮未执行远端推送、PR 创建/合并、issue 关闭或仓库设置变更。
