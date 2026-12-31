# 界面风格基线（1920×1080 高清复现）

> 状态：已确认基线 v1.0 · 2026-12-28 · 维护者确认固定 1920 宽度与原版高清复现、资源与告警方案
> 关联：Issue #53、#54、#59–#64 · 上位约束：[美术方向](../ART_DIRECTION.md)、[交互与操作基线](../UX_CONTROLS.md)、[素材政策](../ASSET_POLICY.md)
> 配套：[界面设计系统与 token 规范](06-ui-design-system.md)、[Mockup 目录](../../mockups/README.md)、[首版里程碑方案](../plan/02-first-release.md)

## 1. 目标与硬约束

- **固定 1920px 宽 / 1920×1080 设计画布**，定位为原版 1998《骑士与商人》界面的**高清复现**：
  以原版 800×600 界面为基准约 1.8× 放大。左侧控制栏 360px（原版 200px ×1.8），界面高度
  1080px（原版 600px ×1.8），多出的 480px 宽全部给右侧世界区（1560×1080）。
- 关键尺寸与字号按 1.8× 取整后写入 [token.css](../../src/styles/token.css) 固定下来；
  **不做流式/响应式重排、不做 4K 缩放、不做亮/暗主题变体**。工作台若窄于 1920，仅做整体查看缩放，不改变布局。
- 工程与 Mockup 共用唯一的 `src/styles/token.css`、`base.css`、`components.css`；
  组件类名同名同源，Mockup 为静态 HTML + 共享 CSS + 最小原生 JS（见 [Mockup 说明](../../mockups/README.md)）。
- **原创红线**：原版标题字标、交叉剑/羽毛笔徽记、盾徽、地图、王座厅插画、单位/货物图标与字体
  一律不得复制、描摹或入库；Mockup 中的场景、建筑、单位与图标全部是自绘 CSS/SVG 占位并明确标注，
  最终资产另立并按素材政策登记。

## 2. 考证证据与口径

以下结论来自 2026-12-28 的公开资料考证，原版截图与 PDF 只在本机系统临时目录查阅，未入库。

| 来源 | 类型 | 用途 |
| --- | --- | --- |
| [原版英文手册 PDF（Linux 演示版，28 页）](http://files.holarse-linuxgaming.de/native/Spiele/Knights%20and%20Merchants/Demo/manual.pdf) | 原版一手文字（p.6–10 菜单与建筑，p.20–21 命令） | 菜单名称、功能、仓库/学堂/选项行为 |
| [MobyGames 原版截图（800×600）索引](https://techplay.gg/games/knights-and-merchants-the-shattered-kingdom) | 公开截图（12 张：标题、教学、统计/仓库、故事卷轴、开局、建造、工人、物资分配、工坊、失败结算等） | 侧栏结构、材质、配色、各面板布局 |
| [LaunchBox GamesDB 截图页](https://gamesdb.launchbox-app.com/games/images/151684) | 公开截图（1024×768 与 800×600） | 主菜单、仓库货物格、学堂底部羊皮纸面板、任务地图 |
| [GGDB 画廊](https://ggdb.pro/game/knights-and-merchants-the-shattered-kingdom) | 汇总 Steam / IGDB / RAWG 截图 | 对照宽屏形态与侧栏固定宽度 |
| 百度百科「骑士与商人」操作段 | 二手文字 | 交叉核对「左/下菜单：建筑、运输分配、统计表、功能」 |
| KMR Wiki Controls 快照（b6302ab） | 社区重制对照 | 只作对照，不当作 1998 原版事实 |

**事实类别**：布局语法与结构（已由多张原版截图与手册印证）标「原版考证」；具体图标、
标题字标与插画不复刻。原版没有的界面（F10 官方修改器、现代 tooltip 等）标「原创设计」。
原版精确数值与规则不在本基线范围。完整考证来源与观察记录见 Issue #53 评论
（<https://github.com/kuaizhongqiang/knight-merchant-remastered/issues/53#issuecomment-8150073989>）。

## 3. 已确认的界面架构（原版考证）

1. **总架构**：左侧固定宽度控制侧栏 + 右侧等距世界。800×600 与 1024×768 截图中侧栏均为约
   200px，右侧边缘有深色雕纹分隔条（约 10–14px）。**没有顶部资源栏**，界面以直角与浮雕斜面为主。
2. **侧栏自上而下**：
   - 顶部木框小地图（粗木/绳纹边框、内部地形色、视口白框；左上角偶见纸质小图标，语义未确认）；
   - 垂直空间富余时出现的标题徽记木板（800×600 原版无；1024×768 与 1280×720 原版有）；
   - 4 个石质浮雕菜单按钮一行：**锤子＝建造、天平＝物资分配、账册＝统计、羽毛笔＝选项**；
   - 上下文信息区（选中建筑/单位/工人/仓库时显示，未选中为空木板）；
   - 底部 3 列石质命令格（原版 800×600 单位面板可见 4 行、较低窗口见 2 行，随可用高度/命令集变化）；
   - 侧栏右缘下部的羊皮纸提示纸签（教学提示；手册与社区资料互证）。
3. **菜单形态**：四个主菜单激活后**原位替换侧栏内容**（顶部为白色石质图标 + 白色标题），
   不弹出现代模态窗口。另有横贯世界区底部的**羊皮纸面板**（学堂/职业选择：左缘竖排纸质分类页签、
   3 张插画卡、左右/中央按钮、右侧 3 个石质动作按钮），不覆盖侧栏。
4. **世界交互提示**：建筑选址显示蓝色边框/白色斜格预览，不可用位置显示红叉；入口必须接路；
   选中建筑后自动转入修路模式；悬停建筑名称/说明显示在屏幕下缘（手册 p.6–7）。
5. **交互规则**：点击建筑或人物，其信息显示在控制面板下半部（手册 p.6）。

**1920×1080 实现约定**：固定左侧栏 360px（314px 内容宽 + 14px 雕纹分隔边 + 左右内边距）；
小地图木框 312px 高（内部 282px 方形占位）；原创标题徽记 154px 高（按原版高分辨率形态显示）；
菜单行 64px 高（4 等分）；命令格 82px 见方、3 列网格；底部羊皮纸仅用于消息。
具体 token 见 [token.css](../../src/styles/token.css)。

## 4. 界面与状态矩阵

| 界面 | 原版依据 | 必须覆盖的状态 | Mockup Issue |
| --- | --- | --- | --- |
| 主菜单 | 全屏做旧羊皮纸、中央浮雕标题、竖排石质按钮、左右纹章插画 | 默认、悬停、读档不可用（无存档） | #62 |
| 任务地图/简报 | 全屏地图 + 任务标记 + 右侧卷轴故事/简报与「继续」按钮 | 简报展开、继续按钮 | #62 |
| 游戏内 HUD | 侧栏固定结构（见 §3） | 无选中、建筑运转、建筑停工（缺料/缺工/缺粮/断路/满仓、缺工用餐）、工人、单位、暂停、告警、提示纸签展开 | #59 |
| 仓库 | 金色标题 + 耐久条 + 4 列货物格、点击切换关闭交付角标（手册 p.9） | 正常、空仓、满仓、关闭交付角标 | #61 |
| 建造菜单 | 页头白石图标 + 标题、金色分类标题、成本行、路/耕地/葡萄园/红叉工具行、5 列建筑格与「?」锁定 | 分类切换、选中工具、未解锁、禁用 | #60 |
| 放置/修路 | 蓝框/白格可建、红叉不可建、入口与道路连通、施工中 | 可建、不可建、施工中 | #60 |
| 生产建筑 | 金色标题、状态图标 + 绿色耐久条、库存行、[- 数字 +] 供应行、成本行 | 正常、缺料、缺工、满仓、断路 | #60 |
| 物资分配 | 页头 + 4 材料按钮（铁/煤/木材/小麦）+ 每个消耗建筑一行横条与数字框（手册 p.7） | 选中材料、正常优先级、未确认草案 | #61 |
| 统计 | 建筑数量、右列各职业人数、右下总人数（手册 p.8；未见清晰截图，属按手册推演） | 有数据、空数据 | #61 |
| 学堂/兵营/职业选择 | 左侧栏原位面板：学堂为进度条、5 格队列、箭头选职业、训练按钮；兵营为装备库存、兵种切换、装备按钮（按手册，2026-12-29 维护者决定） | 空闲、排队、队列满、金币不足、缺装备 | #61 |
| 工人/单位 | 卷轴肖像 + 耐力/状态条 + 说明文字 + 底部命令格 | 可选、禁用命令、编组选中 | #59 / #61 |
| 选项/设置/存读档 | 原版在侧栏原位展开（存档、读档、音乐、自动存档、快速滚动、音量；手册 p.8） | 设置、键位重绑定与冲突、存读档空/有/覆盖/损坏 | #62 |
| 教学提示 | 侧栏右缘羊皮纸纸签；底部屏幕说明文字 | 收起、展开 | #59 / #62 |
| 任务结算 | 全屏场景插画 + 标题 + 左侧统计列表 + 底部两枚石质按钮 | 胜利、失败 | #62 |
| 官方修改器 | **原版无对应界面（原创设计）**，沿用木/石/羊皮纸语言 | 默认禁用、已启用、锁定、空列表、拒绝反馈 | #63 |
| 通用浮层 | 原版以屏幕下缘说明文字为主；tooltip/toast/确认框为现代补充 | tooltip、toast、确认、空、错误、加载、禁用 | #60 / #63 |

## 5. 已确认的现代化适配与取舍

1. **资源与告警（维护者 2026-12-28 确认）**：不新增原版没有的顶部资源栏；仓储在选中仓库时显示
   （沿用 4 列货物格），统计走统计菜单。告警/消息使用**世界区底部窄提示条** + 侧栏羊皮纸提示纸签，
   对应原版「屏幕下缘说明文字」与「教学纸签」；不虚构全阵营资源总量（本项目货物存于仓库，金币也是货物）。
2. **键位**：原版用 1/2/3/4 打开四个菜单；本项目沿用 [交互与操作基线](../UX_CONTROLS.md) §6：
   1/2/3 = 速度（1×/2×/4×）、Space 暂停、WASD/方向键平移、Home 重置缩放、F10 修改器。
   Mockup 的键位提示一律按本项目，不显示原版菜单热键。
3. **中文排版**：标题用开源中文宋/楷（金色 + 深色描边/投影、轻微浮雕感），正文用高可读性开源中文黑体
   （米白 + 暗影），数字使用等宽数字字形（`font-variant-numeric: tabular-nums`）。
   字体文件入库前登记来源与许可证；当前 Mockup 使用本地回退字体，不联网加载。
4. **面板承载**：游戏内操作统一在左侧栏原位切换，底部羊皮纸只用于消息；主菜单、任务简报、
   结算保留全屏插画式构图。暂停/选项/设置的具体承载在 #62 页外说明取舍。
5. **原创替代**：所有标题徽记、纹章、场景与图标使用原创占位（CSS/SVG），并明确标注占位；
   最终资产按 [素材政策](../ASSET_POLICY.md) 登记。
6. **官方修改器与通用浮层**：原版没有对应界面，按原创设计沿用原版材质与控件语法（#63）。

## 6. 视觉语言（token 映射）

- **材质**：深棕做旧木板（粗木纹、黑缝、钉孔、边缘磨损）；灰米色石质浮雕方形按钮（左上高光、右下暗槽）；
  羊皮纸卷轴/纸签（暖米黄、毛边、卷轴端）；少量黄铜/金色点缀；绿色耐久/进度条；红色用于否定/
  关闭交付/红叉。控件以直角 + 斜面浮雕为主，不使用现代圆角卡片、毛玻璃或霓虹。
- **色彩（基于 ART_DIRECTION 色板并参考原版截图近似值）**：
  - 木面 `--km-wood-mid #745435` / `--km-wood-base #563c25` / `--km-wood-dark #332315`；
  - 石按钮 `--km-stone-light #d9d2bc` → `--km-stone-dark #706a5b`（图标用深石色 `--km-stone-ink #353029` 刻线）；
  - 羊皮纸 `--km-paper-light #e7d3a9` / `--km-paper-base #d3ba8c` / `--km-paper-dark #8f7049`；
  - 标题 `--km-gold #ecd06c`；正文 `--km-cream #f1e4c8` / 强 `--km-cream-strong #fff6e2`；
  - 状态 `--km-green #44aa3d`、`--km-red #d24c33`、`--km-amber #e3a23c`、`--km-blue #7ca7c4`；
  - 队伍色独立于状态色（红/蓝/绿/金四色），状态必须同时有图标/文字/形状。
- **文字层级**：金色标题 + 深色描边/硬投影；米白正文/标签 + 暗影；小号说明可用 muted 米色；
  羊皮纸上的文字为深墨色（`--km-ink #2b241b`），不使用金光描边。
- **图标**：原创自绘 SVG 线性/浮雕语言（见 `mockups/shared/icons.svg`），货物/建筑/单位用同一笔触与
  透视风格；石质按钮内图标采用深色刻线 + 浅色高光边，保证 3:1 非文本对比度。
- **图标雪碧图与内容键对齐（Issue `#165` / `#163` 同步）**：`mockups/shared/icons.svg` 共 97 个 symbol，均为
  `currentColor` / `none`，不含颜色字面量；`mockups/styleguide/index.html` 展示新增货物、建筑与
  9 类停工原因图标。与 `src/content` 及 `StallReason` 的逐项映射如下（测试见
  `tests/unit/icons.test.ts`，资源集合从地图 `resourceNodes` 的 goodId 派生）：
  - **货物 30**：wood→`icon-log`、stone→`icon-stone`、plank→`icon-plank`、wheat→`icon-wheat`、
    flour→`icon-flour`、bread→`icon-bread`、gold_ore→`icon-gold-ore`、gold→`icon-gold`、
    iron_ore→`icon-iron-ore`、iron→`icon-iron`、weapon→`icon-sword`、coal→`icon-coal`、
    wine→`icon-wine`、leather→`icon-leather`、sausage→`icon-sausage`、pig→`icon-pig`、
    skin→`icon-skin`、wooden_shield→`icon-shield`、long_shield→`icon-shield`、
    leather_armor→`icon-leather-armor`、iron_armament→`icon-iron-armament`、
    handaxe→`icon-axe`、longsword→`icon-sword`、lance→`icon-lance`、pike→`icon-pike`、
    longbow→`icon-bow`、crossbow→`icon-crossbow`、horse→`icon-horse`、fish→`icon-fish`、
    grapes→`icon-grapes`。
  - **资源 8**：wood→`icon-resource-wood`、wheat→`icon-resource-wheat`、stone→`icon-resource-stone`、
    gold_ore→`icon-resource-gold-ore`、iron_ore→`icon-resource-iron-ore`、coal→`icon-resource-coal`、
    grapes→`icon-resource-grapes`、fish→`icon-resource-fish`。
  - **建筑 role 28**：warehouse→`icon-storehouse`、sawmill→`icon-sawmill`、mill→`icon-mill`、
    bakery→`icon-bakery`、woodcutter_hut→`icon-woodcutter`、quarry→`icon-quarry`、
    school→`icon-school`、barracks→`icon-barracks`、canteen→`icon-inn`、mint→`icon-gold`、
    farm→`icon-barn`、gold_mine→`icon-mine`、smelter→`icon-workshop`、iron_smithy→`icon-workshop`、
    weapon_smithy→`icon-sword`、coal_mine→`icon-mine`、iron_mine→`icon-mine`、
    armor_smithy→`icon-shield`、stables→`icon-barn`、metallurgist_shop→`icon-workshop`、
    swine_farm→`icon-barn`、watchtower→`icon-tower`、weapons_workshop→`icon-axe`、
    armory_workshop→`icon-shield`、vineyard→`icon-grapes`、fisherman_hut→`icon-fisherman-hut`、
    butchery→`icon-butchery`、tannery→`icon-tannery`。
  - **停工原因 9**：no_materials→`icon-status-no-materials`、no_road→`icon-status-no-road`、
    no_worker→`icon-status-no-worker`、workers_eating→`icon-status-workers-eating`、
    warehouse_full→`icon-status-warehouse-full`、no_input→`icon-status-no-input`、
    no_food→`icon-status-no-food`、no_equipment→`icon-status-no-equipment`、
    no_recruit→`icon-status-no-recruit`。
  - 非内容装饰符号（`icon-church`、`icon-house`、`icon-knight`、`icon-helm`、`icon-tent` 等）保留供
    Mockup 占位与通用界面使用；正式图标资产另按素材政策登记（`ui-mockup-icon-sprite` 仍为占位）。
- **可读性**：正文/背景 ≥4.5:1、大字 ≥3:1、非文本控件/焦点环 ≥3:1；焦点环统一金色 3px。

## 7. 未知与后续验证

- 统计菜单与选项菜单在原版资料中没有清晰的独立界面截图，当前按手册描述推演（界面形态与文案位置为原创近似）。
- 侧栏右缘提示纸签与学堂底部羊皮纸面板的对应关系，由手册 p.9 与截图互证，具体建筑对应仍属推断。
- 原版 1024×768 与 800×600 的精确像素尺寸为截图目测近似；本基线只要求 1920×1080 下层级与比例关系一致，
  不追求逐像素复刻原版位图。
- 最终字体、标题徽记、场景插画、建筑/单位/货物图标需在后续美术阶段按素材政策登记。

## 8. 来源

- 原版英文手册：<http://files.holarse-linuxgaming.de/native/Spiele/Knights%20and%20Merchants/Demo/manual.pdf>
- MobyGames 截图索引：<https://techplay.gg/games/knights-and-merchants-the-shattered-kingdom>
- LaunchBox：<https://gamesdb.launchbox-app.com/games/details/151684>、<https://gamesdb.launchbox-app.com/games/images/151684>
- GGDB：<https://ggdb.pro/game/knights-and-merchants-the-shattered-kingdom>
- 百度百科：<https://baike.baidu.com/item/%E9%AA%91%E5%A3%AB%E4%B8%8E%E5%95%86%E4%BA%BA>
- 游侠网攻略：<https://3g.ali213.net/gl/html/3045.html>
- Steam 社区指南：<https://steamsolo.com/guide/knights-and-mechants-gameplay-guide-knights-and-merchants/>

## 9. 变更记录

- 2026-12-28：初版。完成公开资料考证与维护者确认（固定 1920×1080 高清复现、资源与告警方案）。
