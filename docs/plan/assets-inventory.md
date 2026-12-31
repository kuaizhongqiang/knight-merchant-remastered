# 首版美术资产逐件清单与计划表

> 状态：实时跟踪（机器可读单一真源：asset-plan.json）· 版本：v1.0 · 更新：2026-12-31
> 关联：Issue `#161`（资产列表整理）、Issue `#19`、Issue `#22`、Issue `#49`、Issue `#51` · 分族依据：[美术方向](../ART_DIRECTION.md)、[路线图](../ROADMAP.md) 美术资产分族
> 本文件由 `node tools/render-asset-plan.mjs` 从 [asset-plan.json](asset-plan.json) 生成，请勿手改；修改计划请改 JSON 后重新运行生成命令。纯计划条目（0 文件）不写入 [assets.json](../../assets/manifest/assets.json)。

美术生产路线：Blender 离线 3D 建模 → 风格化渲染 → 2D 精灵图集（AI 仅用于纹理/静态关键图精修，不用于动画帧）；运行时保留 TypeScript + PixiJS。本表是纯计划；assets.json 仍只登记文件已存在的条目。

## 1. 两级结构与范围

| 一级（层级） | 二级（资产族） | 范围 |
| --- | --- | --- |
| 世界 | 地形与道路 | 地形瓦片、道路自动拼接（规划/施工中/完工）、资源点（充盈/耗尽/生长）、战争迷雾与环境 |
| 世界 | 建筑 | 13 类建筑，固定朝向，5 态（地基/施工/运转/停工原因叠加/损毁） |
| 世界 | 人物 | 9 个职业单位，8 方向不镜像；工人动作集与战斗动作集 |
| 世界 | 货物 | 11 种货物；一条资产两个输出（世界精灵 + UI 图标，形状颜色一致） |
| 界面 | 图标 | 资源图标（5）、建筑 role 图标（13）、命令/控制/状态图标；货物图标随 goods 行双输出 |
| 界面 | 字体与文字样式 | 标题/正文字体与菜单/HUD 文字样式规格；非逐帧资产 |

**明确不进本美术表**

- **面板与控件**：React + DOM/CSS 已实现（src/styles/components.css 与 mockups），不是出图资产，不进入美术表
- **音频**：独立族，由 M8-03 处理，范围与准入见 docs/AUDIO_DIRECTION.md

**内容主键覆盖口径**：从 `src/content` 抽取 terrain 4、buildings 13、goods 11、units 9、资源点 5（地图 resourceNodes 的 goodId）；recipes 7、maps 1、missions 1 不是可渲染资产主键，不进入资产行。共 111 条计划行，覆盖上述全部可渲染内容主键且无重复遗漏；每条有唯一稳定 ID、族、关联 content ID（或显式非内容来源）、变体轴、帧数或显式待确认标记。

## 2. 维度字典（已锁定）

- **方向**：8 方向（N、NE、E、SE、S、SW、W、NW），不镜像；8 方向且不镜像，保证左上暖光/右下冷阴影方向一致；固定朝向资产 directions=1。
- **资源点状态**：充盈（full） / 耗尽（depleted） / 生长（growing）。
- **建筑状态**：地基（foundation） / 施工（construction） / 运转（operational） / 停工（原因叠加）（stopped） / 损毁（damaged）。
- **停工原因叠加**：缺料 / 缺工 / 缺工（用餐） / 缺食物（缺粮） / 断路 / 满仓（对应 UI 状态图标，形状+颜色区分，不只靠颜色）。
- **道路自动拼接**：16 个 4 向掩码（N=1,E=2,S=4,W=8），4 向自动拼接全集；斜向走阶梯式，不直连对角（src/core/roads/autotile.ts）；规划/施工中/完工三态各 16 掩码。

**工人动作（每方向帧数，方向数 8）**

| 动作键 | 中文 | 每方向帧数 |
| --- | --- | --- |
| `idle` | 待机 | 4 |
| `walk` | 行走 | 6 |
| `carryLong` | 扛长条（wood/weapon） | 4 |
| `carryPlank` | 托板捆（plank） | 4 |
| `carryHeavy` | 抱重块（stone/iron） | 4 |
| `carrySack` | 扛麻袋（wheat/flour） | 4 |
| `carrySmall` | 提小件（bread/gold） | 4 |
| `carryOre` | 背负矿石（gold_ore/iron_ore） | 4 |
| `load` | 装载 | 4 |
| `unload` | 卸货 | 4 |
| `eat` | 进食 | 4 |
| `collapse` | 倒地 | 4 |

**职业专属动作（工人动作集之上追加）**

| 动作键 | 中文 | 每方向帧数 |
| --- | --- | --- |
| `workBuild` | 施工/修路（builder） | 6 |
| `workChop` | 伐木（woodcutter） | 6 |
| `workMine` | 采矿（miner） | 6 |
| `sowSeeds` | 撒种子（farmer） | 6 |
| `harvest` | 收割（farmer） | 6 |
| `pickGrapes` | 摘葡萄（farmer） | 6 |
| `harvestGrapes` | 采葡萄（farmer） | 6 |

**战斗动作（每方向帧数，方向数 8）**

| 动作键 | 中文 | 每方向帧数 |
| --- | --- | --- |
| `idle` | 待机 | 4 |
| `walk` | 行走 | 6 |
| `attack` | 攻击 | 6 |
| `hit` | 受击 | 4 |
| `collapse` | 倒地 | 4 |

**6 类搬运体态与货物映射**

| 体态 | 中文 | 对应货物 |
| --- | --- | --- |
| `carryLong` | 扛长条 | `base:wood`、`base:weapon` |
| `carryPlank` | 托板捆 | `base:plank` |
| `carryHeavy` | 抱重块 | `base:stone`、`base:iron` |
| `carrySack` | 扛麻袋 | `base:wheat`、`base:flour` |
| `carrySmall` | 提小件 | `base:bread`、`base:gold` |
| `carryOre` | 背负矿石 | `base:gold_ore`、`base:iron_ore` |

**优先级分期**

| 优先级 | 分期 | 说明 |
| --- | --- | --- |
| P0 | 首批样张 | 1 栋建筑全状态、道路自动拼接全集（含施工中）、carrier+builder、5 个货物图标、菜单与文字样式；评审通过后进入量产 |
| P1 | 首版量产 | 其余首版内容主键资产与 UI 图标 |
| P2 | 后续 | 可选环境氛围与后续变体；不阻塞首版 |

## 3. 命名规则

- **资产 ID**：英文 kebab-case（^[a-z0-9]+(?:-[a-z0-9]+)*$），例 `building-warehouse`；发布后不复用、不静默改义；删除或替换保留历史许可证证据。
- **前缀（按族）**：
  - 地形与道路：`terrain-`、`resource-`、`road-`、`fog-`、`env-`
  - 建筑：`building-`
  - 人物：`unit-`
  - 货物：`good-`
  - 图标：`icon-resource-`、`icon-building-`、`icon-command-`、`icon-control-`、`icon-status-`
  - 字体与文字样式：`font-`、`text-style-`
- **变体**：变体通过 variantAxes 轴值表达（如 state、mask、variation、weight、role），不把变体值写进 contentId。
- **content ID 关联**：计划行 contentId 引用 src/content 的稳定内容主键（base:*）；非内容系统资产 contentId=null；同一内容主键可对应多条资产行（如世界精灵与 UI 图标等不同用途），但每个可渲染内容主键至少有一条计划行。
- **货物双输出**：货物一条资产两个输出：同一源产出世界精灵与 UI 图标，行 outputs=["world-sprite","ui-icon"]，不在世界/界面各建一份。

## 4. 汇总（按族 / 优先级 / 阶段）

**按族（条目数、输出帧数与显存粗算）**

| 层级 | 资产族 | 条目数 | 输出帧数 | 原始 RGBA 显存 | 图集页数（2048²，85%） | 压缩粗算 |
| --- | --- | --- | --- | --- | --- | --- |
| 世界 | 地形与道路 | 14 | 82 | 15.6 MB | 2 | 3.9 MB |
| 世界 | 建筑 | 13 | 65 | 65.0 MB | 5 | 16.3 MB |
| 世界 | 人物 | 9 | 3312 | 621.0 MB | 46 | 155.3 MB |
| 世界 | 货物 | 11 | 22 | 1.4 MB | 1 | 352.0 KB |
| 界面 | 图标 | 60 | 60 | 1.8 MB | 1 | 456.0 KB |
| 界面 | 字体与文字样式 | 4 | 0 | 0 B | 0 | 0 B |
| 合计 | 全部资产族 | 111 | 3541 | 704.8 MB | 52 | 176.2 MB |

**按优先级**

| 优先级 | 分期 | 条目数 | 输出帧数 | 说明 |
| --- | --- | --- | --- | --- |
| P0 | 首批样张 | 14 | 911 | 1 栋建筑全状态、道路自动拼接全集（含施工中）、carrier+builder、5 个货物图标、菜单与文字样式；评审通过后进入量产 |
| P1 | 首版量产 | 96 | 2626 | 其余首版内容主键资产与 UI 图标 |
| P2 | 后续 | 1 | 4 | 可选环境氛围与后续变体；不阻塞首版 |

**按制作阶段**

| 制作阶段 | 条目数 | 输出帧数 | 说明 |
| --- | --- | --- | --- |
| 计划 | 111 | 3541 | 本表全部为纯计划条目（文件尚未产出，不登记 assets.json） |
| 占位 | 0 | 0 | 本表暂无 |
| 样张 | 0 | 0 | 本表暂无 |
| 正式 | 0 | 0 | 本表暂无 |
| 归档 | 0 | 0 | 本表暂无 |

**按状态**

| 状态 | 条目数 | 输出帧数 |
| --- | --- | --- |
| 计划 | 108 | 3537 |
| 待样张校准（可选） | 1 | 4 |
| 待确认（字体未落地） | 2 | 0 |

## 5. 单帧尺寸、图集与显存粗算

- **单帧尺寸基线**：地形/道路/迷雾 256×128（基准 128×64 px/格，2× 源尺寸）；资源点 256×256；建筑 512×512；角色 192×256；货物 128×128（世界精灵与 UI 图标同尺寸，双输出）；资源/建筑图标 128×128；命令/控制/状态图标 64×64；字体与文字样式非逐帧资产（帧数 0）。以上均为估算，待样张校准。

**公式**

- 总帧数 = 变体轴取值数乘积 × 每方向帧数 × 方向数 × 输出数
- 单帧像素 = width × height
- 原始显存（B）= Σ(输出帧数 × 单帧像素 × 4)
- 图集页数 = ceil(Σ(输出帧数 × 单帧像素) / (pageWidth × pageHeight × fillRatio))
- 压缩显存粗算（B）= Σ(输出帧数 × 单帧像素 × 1)

**假设**

- 图集单页 2048×2048（85% 填充率），按族分包；单页尺寸与格式按 Q-15b=A 留 M8-01 锁定；此处以 2048×2048、85% 填充率粗算；图集按族分包组织。
- 显存口径：原始 RGBA8 无压缩按 4 B/px；压缩粗算按 1 B/px；压缩按 Basis/KTX2 约 1 B/px 粗算，实际压缩比与 GPU 格式待 M8-01 实测锁定。
- 标签页显存预算 512.0 MB（536,870,912 B）；1 MB = 1,048,576 B。
- 结果：全部 111 条、3541 输出帧；原始 RGBA 显存约 704.8 MB（精确 739016704 B），已超 512 MB 标签页预算；压缩粗算约 176.2 MB（精确 184754176 B）；图集页数合计 52 页（按族分包向上取整）。角色动画占原始显存约 88.1%。结论：2× 无压缩不可行，M8-01 需采用 2× + Basis/KTX2 压缩 + 按族分包懒加载，具体格式与压缩比在 M8-01 实测锁定。

## 6. P0 首批样张完整明细

范围：1 栋建筑全状态（仓库）、道路自动拼接全集（规划/施工中/完工 × 16 掩码）、搬运工与建筑工、5 个货物图标（世界精灵 + UI 图标双输出）、菜单与文字样式（含字体待确认项）。锚点/挂点/单帧尺寸均为估算，标「待校准」。

| 资产 ID | 族 | content ID | 变体轴与动作明细 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点与挂点（待校准） | 输出 | 帧数合计 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `road-complete` | 地形与道路 | — | mask×16（0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15） | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 16 | 计划 | 计划；待样张校准 |
| `road-constructing` | 地形与道路 | — | mask×16（0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15） | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 16 | 计划 | 计划；待样张校准 |
| `road-planned` | 地形与道路 | — | mask×16（0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15） | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 16 | 计划 | 计划；待样张校准 |
| `building-warehouse` | 建筑 | `base:warehouse` | state×5（foundation/construction/operational/stopped/damaged） | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准；挂点：entrance 入口（content entranceOffset=0,2） (0.5,0.96) 待校准；sign 状态/队伍标识挂点 (0.5,0.35) 待校准 | world-sprite | 5 | 计划 | 计划；待样张校准 |
| `unit-carrier` | 人物 | `base:carrier` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4） | 50 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准；挂点：carry 背负/手持挂点 (0.5,0.48) 待校准；head 头顶（状态标识） (0.5,0.12) 待校准 | world-sprite | 400 | 计划 | 计划；待样张校准 |
| `unit-builder` | 人物 | `base:builder` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4/workBuild6） | 56 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准；挂点：carry 背负/手持挂点 (0.5,0.48) 待校准；head 头顶（状态标识） (0.5,0.12) 待校准 | world-sprite | 448 | 计划 | 计划；待样张校准 |
| `good-wood` | 货物 | `base:wood` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | 计划 | 计划；待样张校准 |
| `good-stone` | 货物 | `base:stone` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | 计划 | 计划；待样张校准 |
| `good-plank` | 货物 | `base:plank` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | 计划 | 计划；待样张校准 |
| `good-wheat` | 货物 | `base:wheat` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | 计划 | 计划；待样张校准 |
| `good-bread` | 货物 | `base:bread` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | 计划 | 计划；待样张校准 |
| `font-noto-serif-sc` | 字体与文字样式 | — | weight×4（regular-400/medium-600/bold-700/black-900） | — | — | — | — | font-file | 0 | 计划 | 待确认（字体未落地）；待确认：许可证与版本；待样张校准 |
| `font-noto-sans-sc` | 字体与文字样式 | — | weight×4（regular-400/medium-600/bold-700/black-900） | — | — | — | — | font-file | 0 | 计划 | 待确认（字体未落地）；待确认：许可证与版本；待样张校准 |
| `text-style-menu` | 字体与文字样式 | — | role×4（menu-title/menu-item/button/caption） | — | — | — | — | style-spec | 0 | 计划 | 计划；待样张校准；待确认：依赖字体落地 |

## 7. 全量计划表（骨架与估算）

### 地形与道路（terrain-road，14 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（待校准） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `terrain-grass` | 地形瓦片：草地 | 地形与道路 | `base:grass` | variation×4 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 4 | P1 | 计划 | 计划；待样张校准 |
| `terrain-rock` | 地形瓦片：石地 | 地形与道路 | `base:rock` | variation×2 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 2 | P1 | 计划 | 计划；待样张校准 |
| `terrain-water` | 地形瓦片：水域 | 地形与道路 | `base:water` | —（单帧） | 4 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 4 | P1 | 计划 | 计划；待样张校准 |
| `terrain-forest` | 地形瓦片：林地 | 地形与道路 | `base:forest` | variation×2 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 2 | P1 | 计划 | 计划；待样张校准 |
| `resource-wood` | 资源点精灵：木材 | 地形与道路 | `base:wood` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 待校准 | world-sprite | 3 | P1 | 计划 | 计划；待样张校准 |
| `resource-wheat` | 资源点精灵：小麦 | 地形与道路 | `base:wheat` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 待校准 | world-sprite | 3 | P1 | 计划 | 计划；待样张校准 |
| `resource-stone` | 资源点精灵：石料 | 地形与道路 | `base:stone` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 待校准 | world-sprite | 3 | P1 | 计划 | 计划；待样张校准 |
| `resource-gold-ore` | 资源点精灵：金矿石 | 地形与道路 | `base:gold_ore` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 待校准 | world-sprite | 3 | P1 | 计划 | 计划；待样张校准；待 P-4 锁定 |
| `resource-iron-ore` | 资源点精灵：铁矿石 | 地形与道路 | `base:iron_ore` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 待校准 | world-sprite | 3 | P1 | 计划 | 计划；待样张校准 |
| `fog-overlay` | 战争迷雾遮罩（未探索/已探索/可见） | 地形与道路 | — | state×3 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 3 | P1 | 计划 | 计划；待样张校准 |
| `road-complete` | 道路（完工）自动拼接 | 地形与道路 | — | mask×16 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 16 | P0 | 计划 | 计划；待样张校准 |
| `road-constructing` | 道路（施工中）自动拼接 | 地形与道路 | — | mask×16 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 16 | P0 | 计划 | 计划；待样张校准 |
| `road-planned` | 道路（规划）自动拼接 | 地形与道路 | — | mask×16 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 16 | P0 | 计划 | 计划；待样张校准 |
| `env-cloud-shadow` | 环境氛围：云影（可选） | 地形与道路 | — | —（单帧） | 4 | 1 | 512×512 | 中心 (0.5,0.5) 待校准 | world-sprite | 4 | P2 | 计划 | 待样张校准（可选）；待样张校准 |

### 建筑（buildings，13 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（待校准） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `building-warehouse` | 建筑：仓库 | 建筑 | `base:warehouse` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P0 | 计划 | 计划；待样张校准 |
| `building-sawmill` | 建筑：锯木厂 | 建筑 | `base:sawmill` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准 |
| `building-mill` | 建筑：磨坊 | 建筑 | `base:mill` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准 |
| `building-bakery` | 建筑：面包房 | 建筑 | `base:bakery` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准 |
| `building-mint` | 建筑：铸币厂 | 建筑 | `base:mint` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待 P-4 锁定 |
| `building-woodcutter` | 建筑：伐木屋 | 建筑 | `base:woodcutter_hut` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准 |
| `building-farm` | 建筑：农舍 | 建筑 | `base:farm` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准 |
| `building-quarry` | 建筑：采石场 | 建筑 | `base:quarry` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准 |
| `building-gold-mine` | 建筑：金矿 | 建筑 | `base:gold_mine` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待 P-4 锁定 |
| `building-school` | 建筑：学堂 | 建筑 | `base:school` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准 |
| `building-smelter` | 建筑：冶炼厂 | 建筑 | `base:smelter` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准 |
| `building-barracks` | 建筑：兵营 | 建筑 | `base:barracks` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准 |
| `building-canteen` | 建筑：食堂 | 建筑 | `base:canteen` | state×5 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准 |

### 人物（characters，9 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（待校准） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `unit-carrier` | 角色：搬运工 | 人物 | `base:carrier` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4） | 50 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 400 | P0 | 计划 | 计划；待样张校准 |
| `unit-builder` | 角色：建筑工 | 人物 | `base:builder` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4/workBuild6） | 56 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 448 | P0 | 计划 | 计划；待样张校准 |
| `unit-woodcutter` | 角色：伐木工 | 人物 | `base:woodcutter` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4/workChop6） | 56 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 448 | P1 | 计划 | 计划；待样张校准 |
| `unit-farmer` | 角色：农夫 | 人物 | `base:farmer` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4/sowSeeds6/harvest6/pickGrapes6/harvestGrapes6） | 74 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 592 | P1 | 计划 | 计划；待样张校准；待确认：葡萄/葡萄园未进入 src/content |
| `unit-miner` | 角色：矿工 | 人物 | `base:miner` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4/workMine6） | 56 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 448 | P1 | 计划 | 计划；待样张校准 |
| `unit-soldier` | 角色：士兵 | 人物 | `base:soldier` | 动作集 combat-base（idle4/walk6/attack6/hit4/collapse4） | 24 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 192 | P1 | 计划 | 计划；待样张校准 |
| `unit-archer` | 角色：弓手 | 人物 | `base:archer` | 动作集 combat-base（idle4/walk6/attack6/hit4/collapse4） | 24 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 192 | P1 | 计划 | 计划；待样张校准 |
| `unit-knight` | 角色：骑士 | 人物 | `base:knight` | 动作集 combat-base（idle4/walk6/attack6/hit4/collapse4） | 24 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 192 | P1 | 计划 | 计划；待样张校准 |
| `unit-recruit` | 角色：新兵 | 人物 | `base:recruit` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4） | 50 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 400 | P1 | 计划 | 计划；待样张校准 |

### 货物（goods，11 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（待校准） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `good-wood` | 货物：木材（世界精灵 + UI 图标） | 货物 | `base:wood` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P0 | 计划 | 计划；待样张校准 |
| `good-stone` | 货物：石料（世界精灵 + UI 图标） | 货物 | `base:stone` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P0 | 计划 | 计划；待样张校准 |
| `good-plank` | 货物：木板（世界精灵 + UI 图标） | 货物 | `base:plank` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P0 | 计划 | 计划；待样张校准 |
| `good-wheat` | 货物：小麦（世界精灵 + UI 图标） | 货物 | `base:wheat` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P0 | 计划 | 计划；待样张校准 |
| `good-flour` | 货物：面粉（世界精灵 + UI 图标） | 货物 | `base:flour` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P1 | 计划 | 计划；待样张校准 |
| `good-bread` | 货物：面包（世界精灵 + UI 图标） | 货物 | `base:bread` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P0 | 计划 | 计划；待样张校准 |
| `good-gold-ore` | 货物：金矿石（世界精灵 + UI 图标） | 货物 | `base:gold_ore` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P1 | 计划 | 计划；待样张校准；待 P-4 锁定；待确认（mockup 未对齐） |
| `good-gold` | 货物：金币（世界精灵 + UI 图标） | 货物 | `base:gold` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P1 | 计划 | 计划；待样张校准 |
| `good-iron-ore` | 货物：铁矿石（世界精灵 + UI 图标） | 货物 | `base:iron_ore` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `good-iron` | 货物：铁锭（世界精灵 + UI 图标） | 货物 | `base:iron` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P1 | 计划 | 计划；待样张校准 |
| `good-weapon` | 货物：武器（世界精灵 + UI 图标） | 货物 | `base:weapon` | —（单帧） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 待校准；ui-icon: 图标中心 (0.5,0.5) 待校准 | world-sprite / ui-icon | 2 | P1 | 计划 | 计划；待样张校准 |

### 图标（icons，60 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（待校准） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `icon-resource-wood` | 资源图标：木材 | 图标 | `base:wood` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-resource-wheat` | 资源图标：小麦 | 图标 | `base:wheat` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-resource-stone` | 资源图标：石料 | 图标 | `base:stone` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-resource-gold-ore` | 资源图标：金矿石 | 图标 | `base:gold_ore` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待 P-4 锁定；待确认（mockup 未对齐） |
| `icon-resource-iron-ore` | 资源图标：铁矿石 | 图标 | `base:iron_ore` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-building-warehouse` | 建筑图标：仓库 | 图标 | `base:warehouse` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-sawmill` | 建筑图标：锯木厂 | 图标 | `base:sawmill` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-mill` | 建筑图标：磨坊 | 图标 | `base:mill` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-bakery` | 建筑图标：面包房 | 图标 | `base:bakery` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-mint` | 建筑图标：铸币厂 | 图标 | `base:mint` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-building-woodcutter` | 建筑图标：伐木屋 | 图标 | `base:woodcutter_hut` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-building-farm` | 建筑图标：农舍 | 图标 | `base:farm` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-building-quarry` | 建筑图标：采石场 | 图标 | `base:quarry` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-gold-mine` | 建筑图标：金矿 | 图标 | `base:gold_mine` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-building-school` | 建筑图标：学堂 | 图标 | `base:school` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-smelter` | 建筑图标：冶炼厂 | 图标 | `base:smelter` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-building-barracks` | 建筑图标：兵营 | 图标 | `base:barracks` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-canteen` | 建筑图标：食堂 | 图标 | `base:canteen` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-control-pointer` | UI 图标：指针/选择 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-hand` | UI 图标：手形/拖动 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-move` | UI 图标：移动 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-eye` | UI 图标：视野/可见 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-search` | UI 图标：搜索 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-pin` | UI 图标：标记/定位 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-build` | UI 图标：建造/施工 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-stock` | UI 图标：库存/权衡 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-ledger` | UI 图标：账本/记录 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-briefing` | UI 图标：任务/文书 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-undo` | UI 图标：撤销 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-redo` | UI 图标：重做 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-attack` | UI 图标：攻击 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-rally` | UI 图标：集结/旗帜 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-group` | UI 图标：编组 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-defend` | UI 图标：防御 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-chop` | UI 图标：伐木 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-sword` | UI 图标：剑/兵种 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-bow` | UI 图标：弓/兵种 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-helm` | UI 图标：盔/军事 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-command-knight` | UI 图标：骑士/兵种 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-lock` | UI 图标：锁定 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-check` | UI 图标：确认 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-info` | UI 图标：信息 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-warning` | UI 图标：警告 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-close` | UI 图标：关闭 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-plus` | UI 图标：增加 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-minus` | UI 图标：减少 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-arrow-left` | UI 图标：左箭头 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-arrow-right` | UI 图标：右箭头 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-arrow-up` | UI 图标：上箭头 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-arrow-down` | UI 图标：下箭头 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-gear` | UI 图标：设置 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-pause` | UI 图标：暂停 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-play` | UI 图标：播放 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-control-scroll` | UI 图标：卷轴/简报 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-status-no-material` | 状态图标：停工·缺料 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-no-worker` | 状态图标：停工·缺工 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-meal` | 状态图标：停工·缺工（用餐） | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-no-food` | 状态图标：停工·缺食物（缺粮） | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-no-road` | 状态图标：停工·断路 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-full` | 状态图标：满仓 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |

### 字体与文字样式（typography，4 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（待校准） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `font-noto-serif-sc` | 字体：Noto Serif SC（标题与数字） | 字体与文字样式 | — | weight×4 | — | — | — | — | font-file | 0 | P0 | 计划 | 待确认（字体未落地）；待确认：许可证与版本；待样张校准 |
| `font-noto-sans-sc` | 字体：Noto Sans SC（正文） | 字体与文字样式 | — | weight×4 | — | — | — | — | font-file | 0 | P0 | 计划 | 待确认（字体未落地）；待确认：许可证与版本；待样张校准 |
| `text-style-menu` | 文字样式：菜单与按钮 | 字体与文字样式 | — | role×4 | — | — | — | — | style-spec | 0 | P0 | 计划 | 计划；待样张校准；待确认：依赖字体落地 |
| `text-style-hud` | 文字样式：HUD 与正文 | 字体与文字样式 | — | role×4 | — | — | — | — | style-spec | 0 | P1 | 计划 | 计划；待样张校准；待确认：依赖字体落地 |

## 8. 计划表与 assets.json 对账规则

- asset-plan.json 是资产计划的单一真源；assets-inventory.md 由 node tools/render-asset-plan.mjs 生成，不手改视图
- assets/manifest/assets.json 继续只登记文件已存在的条目（含临时占位与待评审样张），本计划不向 assets.json 写入 0 文件条目
- 稳定资产 ID 为双向对账主键：计划行 id 与正式登记后的 assets.json id 一一对应（同一 kebab-case）；计划行可先于文件存在
- 任何新增入库文件必须先在 assets.json 登记并通过 tools/validate-assets.mjs；ID 发布后不复用、不静默改义，替换旧条目置 deprecated 并保留许可证证据
- 计划行 contentId 对齐 src/content 主键；非内容系统资产 contentId=null；货物一条资产两个输出只占一行
- 占位替换：旧占位条目保持 planned/placeholder；正式资产以计划 ID 登记后旧占位置 deprecated；发布构建只打包 approved 资产（M2-04 select-runtime-assets.mjs 与 M8-05 verify-release.mjs）

**制作阶段与 assets.json 状态映射**

| 本表制作阶段 | assets.json 状态 | 说明 |
| --- | --- | --- |
| 计划 | `—（不登记 assets.json）` | 尚未产出文件，只在清单跟踪；文件产出后才进入占位/样张并登记 |
| 占位 | `planned + stage: placeholder` | 文件已存在并在引擎内使用但属于临时占位；发布打包过滤排除 |
| 样张 | `planned + stage: sample` | 文件已存在，评审通过前保持 planned；通过后转 approved |
| 正式 | `approved` | 文件已存在、走完 art-pipeline 全部工序并通过可读性/风格评审 |
| 归档 | `deprecated` | 被替换的旧条目，保留历史许可证证据，不静默删除 |

**现有占位条目与计划映射**

| assets.json 条目 ID | kind | status / stage | 覆盖的计划范围 | 说明 |
| --- | --- | --- | --- | --- |
| `ui-mockup-icon-sprite` | ui | `planned / placeholder` | ui/icons 族全部正式图标与 goods 的 ui-icon 输出 | mockups/shared/icons.svg 占位雪碧图；正式图标替换后置 deprecated（保留许可证证据与提示词记录） |
| `placeholder-ground-tile` | image | `planned / placeholder` | terrain-road 族地形/道路/环境占位 | 程序化生成占位；正式地形与道路资产登记后替换 |
| `placeholder-building` | image | `planned / placeholder` | buildings 族建筑占位 | 程序化生成占位；正式建筑资产登记后替换 |
| `placeholder-fog` | image | `planned / placeholder` | fog-overlay | 战争迷雾占位；正式迷雾资产登记后替换 |

**后续校验脚本（本 Issue 不实现）**：归 M8-01 / tools/validate-assets.mjs。本 Issue 不实现校验脚本；M8-01 扩展 tools/validate-assets.mjs 时增加计划表对账：计划 ID 唯一且 kebab-case、contentId 存在于 src/content 且全部可渲染内容主键被覆盖、assets.json 条目与计划 ID 双向对账（占位历史条目除外）、status/stage 映射与文件存在性一致，并与 select-runtime-assets.mjs 输出一致。

## 9. 待确认与发现清单

| 编号 | 标题 | 状态 | 说明 |
| --- | --- | --- | --- |
| F-01 | 字体未落地 | 待确认 | src/styles/token.css 引用 Noto Serif SC（标题/数字）与 Noto Sans SC（正文），仓库无字体文件（未发现 ttf/otf/woff）、无 @font-face、assets.json 无字体登记；计划行为 font-noto-serif-sc 与 font-noto-sans-sc（P0，状态待确认）。需在 M8-01/M8-02 选择 OFL 字体版本、补许可证全文、自托管 @font-face 并登记；涉及 token 改动需单独 Issue/评审。 |
| F-02 | mockups/shared/icons.svg 与当前数据不对齐 | 待确认 | 货物：icons.svg 有 log/plank/stone/wheat/flour/bread/iron/gold 等符号，但缺 gold_ore 与 iron_ore 图标；另有 coal、grapes 等非货物符号（goods.ts 无 base:coal/base:grapes）。建筑 role：13 个建筑内容键中，icons.svg 有明确对应符号的为 7 个（warehouse→icon-storehouse、sawmill、mill、bakery、school、barracks、quarry）；缺 mint、farm、smelter、canteen、gold_mine 的专用符号；woodcutter_hut 在 icons.svg 中存在 icon-woodcutter 符号但未确认用作建筑 role 图标（Issue #161 列为缺 woodcutter 对应图标）。icons.svg 另有 knight、helm、church、tower、tent、cart、workshop、inn、house、barn 等非内容或装饰符号，正式资产以本表 contentId 对齐。 |
| F-03 | 金矿链中间产物命名/数值与配方耗时待 P-4 锁定 | 待确认 | 按 Q-20a=A 两步链（金矿资源点→金矿→铸币厂→金币），当前 src/content 已有 base:gold_ore、base:gold_recipe（gold_ore→gold）；中间产物命名/数值、配方耗时由 P-4 锁定。涉及 good-gold-ore、resource-gold-ore、icon-resource-gold-ore、building-gold-mine、building-mint、icon-building-gold-mine、icon-building-mint 在 pending 中标记待 P-4 锁定。 |
| F-04 | 2× 无压缩显存估算超 512 MB 标签页预算 | 待确认 | 按本表帧数与单帧尺寸估算，原始 RGBA8 无压缩显存超过 512 MB；倾向 M8-01 落 2× + Basis/KTX2 压缩 + 按族分包懒加载，具体压缩格式、压缩比与分包策略在 M8-01 实测锁定。估算公式与结果见本文件汇总章节。 |
| F-05 | 图集单页尺寸/格式与视觉回归阈值分阶段锁定 | 待确认 | 按 Q-15b=A：图集单页尺寸与格式在 M8-01 图集管线接入/首批占位时锁定；视觉回归阈值与基线管理在 M8-02 正式样张评审通过时定，正式基线只建一次、占位不复用；本表估算假设（2048×2048、85% 填充、约 1 B/px 压缩）均为暂定值。 |
| F-06 | 道路活跃度压痕与季节/天气变体未计入首版帧数 | 待确认 | ART_DIRECTION 提到连通道路的轻微压痕/活跃度变化与后续可评估的轻量环境氛围；本表首版帧数只计道路 16 掩码 × 规划/施工中/完工，不含活跃度叠加与季节天气变体；是否纳入由样张评审决定（env-cloud-shadow 仅列 P2 可选）。 |
| F-07 | 队伍色表达方式待样张确认 | 待确认 | ART_DIRECTION 要求用旗帜、盾徽、衣领、屋脊饰带等可替换区域区分阵营（3–4 个高对比低饱和阵营色），不把整个建筑染成队伍色；本表不按 4 阵营重复绘制帧数，默认用可替换区域/染色实现，需在 M8-02 样张确认技术方案。 |
| F-08 | 面板与控件、音频不进本表 | 已确认 | 面板与控件由 React + DOM/CSS 实现（src/styles/components.css 与 mockups），不是出图资产；音频为独立族，由 M8-03 处理（docs/AUDIO_DIRECTION.md）。本表范围不含二者。 |
| F-09 | 农民葡萄作业与 src/content 缺口 | 待确认 | 农民（base:farmer）职业动作已细分为撒种子（sowSeeds）、收割（harvest）、摘葡萄（pickGrapes）、采葡萄（harvestGrapes）；但当前 src/content/goods.ts 无 base:grapes、src/content/buildings.ts 无葡萄园/葡萄架建筑，仅 mockups 有葡萄园/葡萄占位（icons.svg 有 icon-grapes），属于非货物/非内容占位。需由策划/P-4 或后续内容 Issue 决定葡萄与葡萄园是否进入首版内容；进入时同步 goods/buildings 并补充对应货物/建筑/资源资产行，本 Issue 不改 src/content。 |

## 10. 相关文档

- [asset-plan.json](asset-plan.json) · [首版里程碑方案](02-first-release.md) · [验收矩阵](verification-matrix.md) · [开放问题清单](open-questions.md)
- [美术方向](../ART_DIRECTION.md) · [美术与音频资产必经工序手册](art-pipeline.md) · [素材政策](../ASSET_POLICY.md) · [音频方向](../AUDIO_DIRECTION.md) · [路线图](../ROADMAP.md)
- [资产清单登记说明](../../assets/manifest/README.md) · [命名、术语与本地化基线](../design/04-naming-i18n.md) · [共享样式 token](../../src/styles/token.css) · [占位图标雪碧图](../../mockups/shared/icons.svg)
- [美术方向](../ART_DIRECTION.md) · [素材政策](../ASSET_POLICY.md) · [资产清单](../../assets/manifest/README.md) · [资产工序手册](art-pipeline.md)
- [计划审查意见（2026-12-28）](review-2026-12-28.md) · [计划第二轮审查意见（2026-12-28）](review-2026-12-28-round2.md)
