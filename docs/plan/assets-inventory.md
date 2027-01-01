# 首版美术资产逐件清单与计划表

> 状态：实时跟踪（机器可读单一真源：asset-plan.json）· 版本：v2.1 · 更新：2027-01-01
> 关联：Issue `#161`（资产列表整理）、Issue `#19`、Issue `#22`、Issue `#49`、Issue `#51` · 分族依据：[美术方向](../ART_DIRECTION.md)、[路线图](../ROADMAP.md) 美术资产分族
> 本文件由 `node tools/render-asset-plan.mjs` 从 [asset-plan.json](asset-plan.json) 生成，请勿手改；修改计划请改 JSON 后重新运行生成命令。纯计划条目（0 文件）不写入 [assets.json](../../assets/manifest/assets.json)。

美术生产路线：Blender 离线 3D 建模 → 风格化渲染 → 2D 精灵图集（AI 仅用于纹理/静态关键图精修，不用于动画帧）；运行时保留 TypeScript + PixiJS。本表是纯计划；assets.json 仍只登记文件已存在的条目。v2.1（2026-12-31，Issue #161；复核修复 #174～#181；#163/#165/#162 同步）：首版范围/原创替代/排除逐项锁定（releaseScope）；动作字典以原版 13 动作类型为基线按职业取子集（矿工首版使用 miner 资源点采集动作集）；建筑首版 6 基础贴图态（damaged 与 haFire 经 #164 决定为后续范围、首版不产出不计帧）+ 屋内工作叠加（haWork1..5）+ 旗/烟叠加；重算 236 条计划行 / 6724 帧。

## 1. 两级结构与范围

| 一级（层级） | 二级（资产族） | 范围 |
| --- | --- | --- |
| 世界 | 地形与道路 | 地形瓦片、道路自动拼接（规划/施工中/完工）、资源点（充盈/耗尽/生长）、战争迷雾与环境 |
| 世界 | 建筑 | 28 类内容键（原版 26 栋口径 + 我方 mint/smelter 原创设计）；固定朝向；6 个首版基础贴图态（constructing 拆 hbsWood/hbsStone；damaged/haFire 经 #164 决定为后续范围、首版不产出不计帧）+ 屋内工作叠加（haWork1..5 所需子集）+ 附加叠加（旗/烟） |
| 世界 | 人物 | 25 个职业单位（原版 14 平民 + 9 军事兵种 + 既有 soldier/archer 兼容），8 方向不镜像；以原版 Unit.dat 13 动作类型为基线按职业取子集，load/unload/hit/rout 为原创扩展 |
| 世界 | 货物 | 30 种货物（原版 28 货物表 + 我方 weapon/grapes 原创）；一条资产两个输出（世界精灵 + UI 图标，形状颜色一致） |
| 界面 | 图标 | 资源图标（8，随资源点内容键；含 icon-resource-coal）、建筑 role 图标（28）、命令/控制/状态图标；货物图标随 goods 行双输出 |
| 界面 | 字体与文字样式 | 标题/正文字体与菜单/HUD 文字样式规格；非逐帧资产 |

**明确不进本美术表**

- **面板与控件**：React + DOM/CSS 已实现（src/styles/components.css 与 mockups），不是出图资产，不进入美术表
- **音频**：独立族，由 M8-03 处理，范围与准入见 docs/AUDIO_DIRECTION.md

**内容主键覆盖口径**：从 `src/content` 抽取 terrain 4、buildings 28、goods 30、units 25、资源点 8（地图 resourceNodes 的 goodId）；recipes 24、maps 1、missions 1 不是可渲染资产主键，不进入资产行。共 236 条计划行，覆盖上述全部可渲染内容主键且无重复遗漏；每条有唯一稳定 ID、族、关联 content ID（或显式非内容来源）、变体轴、帧数或显式待确认标记。

## 2. 维度字典（已锁定）

- **方向**：8 方向（N、NE、E、SE、S、SW、W、NW），不镜像；8 方向且不镜像，保证左上暖光/右下冷阴影方向一致；固定朝向资产 directions=1。
- **资源点状态**：充盈（full） / 耗尽（depleted） / 生长（growing）。
- **建筑状态**：地基（foundation；贴图态：`foundation`；core：foundation；原版映射：场地平整完成 / 未立木架（近似 hbsNoGlyph 地基语义）；我方语义态；原版建造阶段映射） / 待料（waiting_materials；贴图态：`waiting_materials`；core：waiting_materials；原版映射：原版无独立待料状态：hbsWood/hbsStone 施工停滞 + 缺料表现；我方设计语义态） / 施工中（constructing；贴图态：`constructing_wood`/`constructing_stone`；core：constructing；原版映射：hbsWood（先木架）→ hbsStone（后石料）→ hbsDone；原版建造阶段映射：core progress 前半 → constructing_wood，后半 → constructing_stone（我方映射，F-19）） / 完工 / 运转（complete；贴图态：`complete`；core：complete；原版映射：hbsDone + hstIdle / hstWork（+ haWork* 叠加）；原版运行态映射；屋内工作/旗/烟为叠加层行（haFire 随 damaged 经 #164 列为后续范围（首版不计帧））） / 停工（原因叠加）（stalled；贴图态：`stalled`；core：stalled 或 complete + stallReason 非空；原版映射：hstEmpty（无工人）/ hstIdle（缺料/满仓等待）+ 停工原因图标；我方设计语义态（9 类停工原因图标，形状+颜色区分）） / 损毁（damaged；贴图态：—；core：无对应状态；原版映射：原版无静态损毁态：haFire1..8 叠加表现受损（haFire 随 damaged 一并不进入首版帧数）；我方设计；#164 已决定首版不纳入、列为后续范围；core 无 damaged 状态（F-10/F-18）；首版不产出、不计帧）。
- **停工原因叠加**：缺料（`no_materials`，施工（waiting_materials）） / 断路（`no_road`，施工/生产（stalled）） / 缺工（`no_worker`，施工/生产（stalled）） / 缺工（用餐）（`workers_eating`，施工/生产（stalled）） / 满仓（`warehouse_full`，生产（complete + stallReason）） / 缺生产原料（`no_input`，生产（complete + stallReason）） / 缺食物（缺粮）（`no_food`，食堂（complete + stallReason）） / 缺装备（`no_equipment`，兵营训练（complete + stallReason）） / 缺新兵（`no_recruit`，兵营训练（complete + stallReason））；对应 UI 状态图标，形状+颜色区分，不只靠颜色。
- **道路自动拼接**：16 个 4 向掩码（N=1,E=2,S=4,W=8），4 向自动拼接全集；斜向走阶梯式，不直连对角（src/core/roads/autotile.ts）；规划/施工中/完工三态各 16 掩码。

**原版动作基线（Unit.dat 13 种动作类型，每方向帧数；方向数 8）**

以原版 Unit.dat 13 种动作类型为基线（键名沿用原版 snake_case）；原创扩展单列并计额外帧；派生动作不单独出帧。逐职业可用子集见 actionSetsByRole 与 professionWorkflows。

| 索引 | 动作键 | 原版名称 | 每方向帧数 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | `walk` | Walk | 6 | 行走；首帧静止被用作待机（idle 派生，不单独出帧） |
| 2 | `work` | Work | 6 | 常规工作；近战/射击复用、渔夫收线、建房/修房锤击、砍树/种树/采石/收割 |
| 3 | `spec` | Spec | 6 | 特殊射击（弩手等远程特殊攻击） |
| 4 | `die` | Die | 4 | 死亡倒地并保持（替代旧键 collapse） |
| 5 | `work1` | Work1 | 6 | 工作第一段：修路/挖地、播玉米、葡萄园挖坑、地基平整、渔夫抛线 |
| 6 | `work2` | Work2 | 6 | 工作第二段：修路找平/种植、采葡萄、种树、渔夫等鱼/钓鱼 |
| 7 | `work_end` | WorkEnd | 6 | 收尾动作；仅渔夫使用 |
| 8 | `eat` | Eat | 4 | 进食（食堂 29×4 tick） |
| 9 | `walk_arm` | WalkArm | 6 | 着甲/持械行军行走，军事兵种使用 |
| 10 | `walk_tool` | WalkTool | 6 | 携带工具行走（斧/镰/镐/竿/石料回程等，第一套） |
| 11 | `walk_booty` | WalkBooty | 4 | 搬运货物行走（第一套姿态：肩扛/手持/轻件；货物世界精灵叠加） |
| 12 | `walk_tool2` | WalkTool2 | 6 | 携带工具/货物行走（第二套：原木回程/采葡萄篮等） |
| 13 | `walk_booty2` | WalkBooty2 | 4 | 搬运货物行走（第二套姿态：背负/双手重物/袋装/矿石；货物世界精灵叠加） |

**派生动作（不单独出帧）**

| 动作键 | 派生来源 | 每方向帧数 | 适用 | 说明 |
| --- | --- | --- | --- | --- |
| `idle` | walk 首帧静止 | 0 | 全部受控人形单位 | 原版 idle 即 Walk 首帧静止；不单独出帧，待机/停留（等树倒 10 tick、等材料、瞭望塔 Stay）引用 walk 第 0 帧 |

**原创扩展动作（非原版 1:1，计额外帧）**

| 动作键 | 每方向帧数 | 适用 | 理由与说明 |
| --- | --- | --- | --- |
| `load` | 4 | 搬运工（carrier） | ART_DIRECTION 要求装卸表现；原版无装卸动作类型；core 在到达时原子取放，表现层按取放瞬间播放（原创扩展，计 4 帧/方向） |
| `unload` | 4 | 搬运工（carrier） | ART_DIRECTION 要求装卸表现；原版无装卸动作类型；core 在到达时原子取放，表现层按取放瞬间播放（原创扩展，计 4 帧/方向） |
| `hit` | 4 | 军事兵种（11） | ART_DIRECTION 要求受击表现；原版无独立受击动画类型（受击在数值层结算）；原创扩展，计 4 帧/方向 |
| `rout` | 4 | 军事兵种（11） | ART_DIRECTION 要求溃退动作；原版无独立溃退动作类型；core 士气 < 25 清除目标，单位无独立 rout 状态字段；原创扩展，计 4 帧/方向 |

**移除 / 替换 / 并入的旧动作键**

| 旧动作键 | 处置 | 替代/去向 | 说明 |
| --- | --- | --- | --- |
| `carryLong / carryPlank / carryHeavy / carrySack / carrySmall / carryOre` | 替换（移除 6 套全身搬运） | walk_booty / walk_booty2 + 货物世界精灵叠加 | 旧 6 套全身搬运各 4 帧×8 方向（每单位 192 帧）；改为原版 2 套搬运行走 + 30 个货物世界精灵（已列入 goods 族）叠加；货物区分由叠加外观表达；若样张可读性不足再追加原创扩展（F-20） |
| `harvestGrapes` | 移除 | work2（采葡萄） | 原版农夫只有采葡萄一套脚本；旧 pickGrapes / harvestGrapes 重复 |
| `attack` | 并入 | work（近战/射箭）与 spec（特殊射击） | 原版无独立 attack 动作类型 |
| `collapse` | 改名 | die | 采用原版名称 Die |
| `workBuild / workChop / workMine / sowSeeds / harvest / pickGrapes / workFish` | 并入 | work / work1 / work2 / work_end（按职业作业脚本映射） | 逐职业可用子集见 actionSetsByRole 与 professionWorkflows |

**职业动作集（按职业取原版动作子集，actionSetsByRole）**

| 动作集 | 适用 | 动作（每方向帧数） | 每方向合计 | 说明 |
| --- | --- | --- | --- | --- |
| `carrier` | 搬运工 | walk 6 / walk_booty 4 / walk_booty2 4 / load 4 / unload 4 / eat 4 / die 4 | 30 | 空手 walk；载货 walk_booty/walk_booty2 + 货物叠加；装卸 load/unload 为原创扩展；idle 派生自 walk 首帧 |
| `builder` | 建筑工 | walk 6 / work 6 / work1 6 / work2 6 / eat 4 / die 4 | 32 | 建房/修房锤击用 work；修路挖地/地基/麦田/葡萄园用 work1、找平/种植用 work2 |
| `woodcutter` | 伐木工 | walk 6 / walk_tool 6 / walk_booty 4 / walk_tool2 6 / work 6 / eat 4 / die 4 | 36 | 砍树 work×15 / 种树 work×12；WalkBooty/WalkTool 去程、WalkTool2 带原木回（原版脚本） |
| `farmer` | 农夫 | walk 6 / walk_tool 6 / walk_booty 4 / walk_tool2 6 / walk_booty2 4 / work 6 / work1 6 / work2 6 / eat 4 / die 4 | 52 | 收玉米 work、播玉米 work1、采葡萄 work2；WalkTool/WalkTool2 去程、WalkBooty/WalkBooty2 回程 |
| `stonemason` | 石匠 | walk 6 / walk_tool 6 / work 6 / eat 4 / die 4 | 26 | 采石 work×8 后带回矿场（WalkTool）；采石场屋内加工由建筑 haWork* 叠加表现 |
| `fisherman` | 渔夫 | walk 6 / walk_tool 6 / work 6 / work1 6 / work2 6 / work_end 6 / eat 4 / die 4 | 44 | 抛线 work1 → 等鱼/钓鱼 work2 → 收线 work → WorkEnd（仅渔夫）；带鱼回 WalkTool |
| `indoorWorker` | 室内职业（木匠/面包师/饲养员/屠夫/冶炼工/铁匠） | walk 6 / eat 4 / die 4 | 14 | 原版完全不出门，作业由房屋 haWork* 叠加动画表现；单位仅需 walk/eat/die（外出用餐/回家/死亡） |
| `recruit` | 新兵 | walk 6 / eat 4 / die 4 | 14 | 学堂训练/兵营换装/瞭望塔投石由建筑动画或投射物表现；单位仅 stay（walk 首帧）/walk/eat/die |
| `militaryMelee` | 军事·近战 | walk 6 / walk_arm 6 / work 6 / hit 4 / rout 4 / eat 4 / die 4 | 34 | 近战攻击复用 work；walk_arm 着甲行军；hit/rout 为原创扩展 |
| `militaryRanged` | 军事·长弓/通用弓 | walk 6 / walk_arm 6 / work 6 / hit 4 / rout 4 / eat 4 / die 4 | 34 | 射箭复用 work；walk_arm 着甲行军；hit/rout 为原创扩展 |
| `militaryCrossbow` | 军事·弩手 | walk 6 / walk_arm 6 / work 6 / spec 6 / hit 4 / rout 4 / eat 4 / die 4 | 40 | 特殊射击复用 spec，基础攻击复用 work；walk_arm 着甲行军；hit/rout 为原创扩展 |
| `miner` | 矿工（首版资源点采集） | walk 6 / walk_tool 6 / walk_booty 4 / walk_booty2 4 / work 6 / eat 4 / die 4 | 34 | 首版 core 使用通用资源点采集（to_node/harvesting/to_warehouse）：walk_tool 去程、work 采掘、walk_booty/walk_booty2 带矿回；原版矿洞 indoorWorker（walk/eat/die）+ 屋内 haWork* 叠加列为后续样张迭代 |

**货物搬运叠加映射（30 货物 → walk_booty / walk_booty2）**

| 货物 content ID | 搬运步态 | 说明 |
| --- | --- | --- |
| `base:wood` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:stone` | `walk_booty2` | WalkBooty2（背负/双手重物/袋装/矿石；货物叠加） |
| `base:plank` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:wheat` | `walk_booty2` | WalkBooty2（背负/双手重物/袋装/矿石；货物叠加） |
| `base:flour` | `walk_booty2` | WalkBooty2（背负/双手重物/袋装/矿石；货物叠加） |
| `base:bread` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:gold_ore` | `walk_booty2` | WalkBooty2（背负/双手重物/袋装/矿石；货物叠加） |
| `base:gold` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:iron_ore` | `walk_booty2` | WalkBooty2（背负/双手重物/袋装/矿石；货物叠加） |
| `base:iron` | `walk_booty2` | WalkBooty2（背负/双手重物/袋装/矿石；货物叠加） |
| `base:weapon` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:coal` | `walk_booty2` | WalkBooty2（背负/双手重物/袋装/矿石；货物叠加） |
| `base:wine` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:leather` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:sausage` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:pig` | `walk_booty2` | WalkBooty2（背负/双手重物/袋装/矿石；货物叠加） |
| `base:skin` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:wooden_shield` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:long_shield` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:leather_armor` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:iron_armament` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:handaxe` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:longsword` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:lance` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:pike` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:longbow` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:crossbow` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:horse` | `walk_booty2` | WalkBooty2（背负/双手重物/袋装/矿石；货物叠加） |
| `base:fish` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |
| `base:grapes` | `walk_booty` | WalkBooty（肩扛/手持/轻件；货物叠加） |

**代码状态/任务阶段 → 动作映射**

| 代码来源 | 状态/阶段 | 映射动作 | 说明 |
| --- | --- | --- | --- |
| UnitStatus | `idle` | idle（walk 首帧静止，派生不单独出帧） | 空闲待机/停留 |
| UnitStatus | `moving` | walk（空手）/ walk_booty / walk_booty2（载货 + 货物叠加）/ walk_tool / walk_tool2（携工具） | 由 carriedGood 与工具状态决定显示哪一种行走（原版 13 动作类型内） |
| UnitStatus | `hauling` | walk_booty / walk_booty2 + load / unload（原创扩展） | core 在到达时原子取放，无独立 load/unload 阶段；表现层按取放瞬间播放，货物外观由 good-* 世界精灵叠加 |
| UnitStatus | `building` | work / work1 / work2（施工/修路按脚本与进度映射） | build/road 任务 phase=constructing 时；麦田/葡萄园/地基/修房 4 类脚本为后续表现迭代（#163 首版仅 build/road 两类） |
| UnitStatus | `gathering` | 按职业动作集：woodcutter→work/walk_booty/walk_tool/walk_tool2；farmer→work/work1/work2/walk_tool/walk_tool2/walk_booty/walk_booty2；stonemason→work/walk_tool；fisherman→work1/work2/work/work_end/walk_tool；miner/室内职业→屋内 haWork* 叠加 | core 当前只有 gather.harvesting 阶段；farmer 可采 base:wheat/base:grapes、stonemason 可采 base:stone（#167 数据层），但无播种/葡萄/捕鱼/矿洞阶段（F-09/F-15） |
| UnitStatus | `eating` | walk（或对应行走）→ eat | Q-24 全部受控人形单位（含士兵/新兵）；军队送粮按 Q-25 由搬运工送粮（core 当前行为见 professionAudit #163） |
| UnitStatus | `dead` | die 末帧静态保持 | 战斗击倒或饿死进入 dead |
| UnitTask | `gather.to_node` | walk / walk_tool / walk_tool2 / walk_booty | 按职业去程（原版脚本） |
| UnitTask | `gather.harvesting` | 按职业：work（砍树/收割/采石）、work1（播玉米）、work2（采葡萄）；渔夫 work1/work2/work/work_end | core 无撒种/葡萄/捕鱼阶段；farmer/fisherman 动作需核心阶段扩展后接入（#163 首版口径） |
| UnitTask | `gather.to_warehouse` | walk_booty / walk_booty2 / walk_tool2（货物叠加） | 原版回程按职业用 WalkBooty/WalkBooty2/WalkTool2 |
| UnitTask | `haul.to_source` | walk（空手） |  |
| UnitTask | `haul.to_destination` | walk_booty / walk_booty2（货物叠加） | 货物搬运步态由 carryPoseByGood 决定 |
| UnitTask | `haul.refunding` | walk_booty / walk_booty2（货物叠加） |  |
| UnitTask | `build.to_site` | walk / walk_tool |  |
| UnitTask | `build.constructing` | work / work1 / work2（按进度映射） | core 无木架/石料分阶段字段，渲染按 progress/requiredTicks 映射 hbsWood/hbsStone |
| UnitTask | `road.to_site` | walk / walk_tool |  |
| UnitTask | `road.constructing` | work1（挖地）→ work2（找平）→ work（铺路收尾） | core 施工阶段共用 constructing，按进度映射 |
| UnitTask | `eat.to_canteen` | walk |  |
| UnitTask | `eat.eating` | eat |  |
| UnitTask | `squad` | military 动作集：walk / walk_arm / work（近战或射箭）/ spec（弩特殊射击）/ hit / rout / eat / die | core 战斗为小队回合结算；morale < 25 触发 routSquad 清除目标，单位无独立 hit/rout 状态字段（hit/rout 为原创扩展） |

**职业作业内容与代码支撑审计（全部职业）**

| 职业 | content ID | 计划动作 | 代码与内容支撑 | 缺口与待确认 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 搬运工（`carrier`） | `base:carrier` | 动作集 carrier：walk / walk_booty / walk_booty2 / load（原创扩展）/ unload（原创扩展）/ eat / die；idle 派生自 walk 首帧；货物由 30 个 good-* 世界精灵叠加 | haul-task.ts + transport-system.ts：取货→沿路→送达→退回（to_source/to_destination/refunding）；每次搬运 1 件；开局预置/学校可训练/AI 可招募；军队送粮按 Q-25 经 meal.ts 派发给小队 | 无内容键缺口；首版口径已定（#163 首版口径）：core 到达时原子取放，load/unload 由表现层按取放瞬间补帧（原创扩展）；原 6 类全身搬运改为 2 套搬运步态 + 货物叠加（F-20） | 基本对齐（首版口径已定） |
| 建筑工（`builder`） | `base:builder` | 动作集 builder：walk / work / work1 / work2 / eat / die（建房/修房 work；修路挖地 work1、找平 work2；地基/麦田/葡萄园 work1/work2） | builder-task.ts（to_site/constructing，吃料推进建筑）、road-task.ts（to_site/constructing，推进道路施工）；开局预置/学校可训练 | 无内容键缺口；首版口径已定（#163 首版口径）：core 仅 build/road 2 类任务（共用 constructing 阶段，表现层按进度映射 work/work1/work2）；麦田/葡萄园/平整地基/修房 4 类脚本列为后续表现迭代 | 基本对齐（首版口径已定） |
| 伐木工（`woodcutter`） | `base:woodcutter` | 动作集 woodcutter：walk / walk_tool / walk_booty / walk_tool2 / work / eat / die | gather-task.ts GATHER_GOODS_BY_ROLE.woodcutter=[base:wood]，阶段 to_node/harvesting/to_warehouse；采集地图树木资源点；学校可训练、AI 会招募 | 无内容键缺口；首版口径已定（#163 首版口径）：采集职业统一使用地图资源点模型，不要求从采集建筑（base:woodcutter_hut）派工；种树脚本与建筑绑定列为后续迭代 | 基本对齐（首版口径已定） |
| 农夫（`farmer`） | `base:farmer` | 动作集 farmer：walk / walk_tool / walk_booty / walk_tool2 / walk_booty2 / work（收玉米）/ work1（播玉米）/ work2（采葡萄）/ eat / die；旧 harvestGrapes 已移除 | gather-task.ts GATHER_GOODS_BY_ROLE.farmer=[base:wheat, base:grapes]；阶段 to_node/harvesting/sowing/to_warehouse（作物耗尽后播种 SOW_TICKS 并补回 SOW_AMOUNT，resourceNodeStage 三态）；versus-01 含葡萄资源点；vineyard base:wine_recipe 可达；学校可训练、AI 会招募 | 已解决（#163 首版口径）：base:grapes 资源点与播种—收割周期已接入并有单测；旧 4 个职业动作键已并入 work/work1/work2（F-09）；表现层将 harvesting 映射 work、sowing/播种阶段映射 work1、采葡萄映射 work2 | 已对齐（#163 首版口径） |
| 矿工（`miner`） | `base:miner` | 动作集 miner：walk / walk_tool / walk_booty / walk_booty2 / work / eat / die（首版资源点采集；原版 indoorWorker 的 walk/eat/die 与矿洞 haWork* 叠加列为后续样张迭代） | gather-task.ts GATHER_GOODS_BY_ROLE.miner=[base:stone, base:gold_ore, base:iron_ore, base:coal]，阶段 to_node/harvesting/to_warehouse；学校可训练、AI 会招募；#178 补 versus-01 煤资源点 | 首版口径已定（#163/#162）：统一使用资源点采集模型与 harvesting 阶段覆盖采石/采金/采铁/采煤；miner 动作集已按 core 可触发的去程/采掘/背矿回补齐（walk_tool/work/walk_booty/walk_booty2），不再与 indoorWorker 冲突；矿洞屋内动画与分工种动作表现列为后续样张迭代 | 基本对齐（首版口径已定） |
| 新兵（`recruit`） | `base:recruit` | 动作集 recruit：walk / eat / die（学堂训练 haWork2..5、兵营换装、瞭望塔 haWork2 投石均为建筑动画） | school.ts 可训练 recruit；training.ts 消耗 recruit+装备进入 trainingQueue（TRAINING_TICKS 倒计时）后生成兵营选定的军事兵种（缺省 base:soldier）；AI 会招募 | 首版口径已定（#163 首版口径）：训练队列倒计时代表兵营换装过程，完成时直接生成目标兵种；不逐 tick 模拟新兵走向兵营；瞭望塔投石仍为后续范围（建筑叠加/投射物） | 基本对齐（首版口径已定） |
| 士兵（`soldier`） | `base:soldier` | 动作集 militaryMelee：walk / walk_arm / work（近战攻击）/ hit（原创扩展）/ rout（原创扩展）/ eat / die | training.ts 兵营默认产出 base:soldier；combat-system.ts 小队回合结算；SquadState.combatStatus（idle/engaged/routed）与 UnitState.lastHitTick 可在快照中观察；hunger.ts 已编入小队单位不再自行去食堂（Q-25 军队送粮） | 已解决（#163 首版口径）：战斗可观察状态、士气/阵型字段与 Q-25 军队送粮口径已接入；短兵器/长枪等外观细分与逐单位移动动画待样张/P-4 | 已对齐（#163 首版口径） |
| 通用弓手（`archer`） | `base:archer` | 动作集 militaryRanged：walk / walk_arm / work（射箭）/ hit（原创扩展）/ rout（原创扩展）/ eat / die | 兵营经 SET_BARRACKS_UNIT 可选择训练 base:archer（消耗 recruit+base:weapon，TRAINING_TICKS 后产出）；combat.ts 远程兵种攻击无视目标阵型防御加成；combatStatus/lastHitTick 可观察；学校白名单仍拒绝军事兵种 | 已解决（#163 首版口径）：正常玩法可达（兵营训练入口 + bootstrap/UI 选择）；远程规则已接入（原创近似）；射击动作/箭矢表现待 #162 渲染映射与样张 | 已对齐（#163 首版口径） |
| 骑士（`knight`） | `base:knight` | 动作集 militaryMelee：walk / walk_arm / work / hit / rout / eat / die（骑兵/坐骑表现待样张） | 兵营经 SET_BARRACKS_UNIT 可选择训练 base:knight（消耗 recruit+base:weapon，TRAINING_TICKS 后产出）；combat.ts 骑兵兵种获得 MOUNTED_CHARGE_BONUS=+1 攻击；combatStatus/lastHitTick 可观察 | 已解决（#163 首版口径）：正常玩法可达（兵营训练入口 + bootstrap/UI 选择）；骑兵冲锋规则已接入（原创近似）；坐骑/骑兵外观与冲锋动画待样张/P-4 | 已对齐（#163 首版口径） |
| 石匠（`stonemason`） | `base:stonemason` | 动作集 stonemason：walk / walk_tool / work / eat / die（采石场屋内加工 haWork1+haWork2×9+haWork5 由 building-quarry-work 叠加表现） | units.ts 已登记；gather-task GATHER_GOODS_BY_ROLE.stonemason=[base:stone]；学校可训练；首版走通用资源点采集 | 首版口径已定（#163 首版口径）：与矿工共用资源点采集模型，不绑定采石场到岗；采石场屋内 haWork 叠加作为表现层，后续样张细化 | 基本对齐（首版口径已定） |
| 木匠（`carpenter`） | `base:carpenter` | 动作集 indoorWorker：walk / eat / die（屋内作业 → 锯木厂/武器工坊/盔甲工坊 haWork* 叠加） | units.ts/buildings.ts 已登记（#167）：锯木厂/武器工坊/盔甲工坊与对应配方；学堂可训练 | 首版口径已定（#163 首版口径）：室内职业由建筑配方生产 + haWork 叠加表现，不绑定个体工人到岗/行走；符合原版“室内职业不出门”设定 | 首版口径已定（室内职业） |
| 面包师（`baker`） | `base:baker` | 动作集 indoorWorker：walk / eat / die（磨坊 haWork2×47 / 面包房 7×(haWork2+haWork3) 建筑叠加） | units.ts/buildings.ts 已登记（#167）：磨坊/面包房与配方；学堂可训练 | 首版口径已定（#163 首版口径）：室内职业由建筑配方生产 + haWork 叠加表现，不绑定个体工人到岗；符合原版设定 | 首版口径已定（室内职业） |
| 饲养员（`animal_breeder`） | `base:animal_breeder` | 动作集 indoorWorker：walk / eat / die（养猪场 9 步 / 马厩 5 步 建筑叠加） | units.ts/buildings.ts 已登记（#167）：养猪场/马厩与配方；学堂可训练 | 首版口径已定（#163 首版口径）：室内职业由建筑配方生产 + haWork 叠加表现，不绑定个体工人到岗；符合原版设定 | 首版口径已定（室内职业） |
| 屠夫（`butcher`） | `base:butcher` | 动作集 indoorWorker：walk / eat / die（屠宰场 19 步 / 制革坊 2 步 建筑叠加） | units.ts/buildings.ts 已登记（#167）：屠宰场/制革坊与配方；学堂可训练 | 首版口径已定（#163 首版口径）：室内职业由建筑配方生产 + haWork 叠加表现，不绑定个体工人到岗；符合原版设定 | 首版口径已定（室内职业） |
| 渔夫（`fisherman`） | `base:fisherman` | 动作集 fisherman：walk / walk_tool / work / work1 / work2 / work_end / eat / die | units.ts/buildings.ts/goods.ts 已登记（#167）；GATHER_GOODS_BY_ROLE.fisherman=[base:fish]；versus-01 新增渔场资源点；gather-task 阶段 to_node/harvesting/to_warehouse 可触发；学堂可训练 | 部分对齐（#163 首版口径）：资源点捕鱼采集与入库已接入；抛线/等鱼/收线（work1/work2/work/work_end）由表现层按采集阶段映射，首版无独立水域/渔夫小屋绑定，列为后续样张迭代 | 基本对齐（首版采集模型） |
| 冶炼工（`metallurgist`） | `base:metallurgist` | 动作集 indoorWorker：walk / eat / die（炼金厂 14 步 / 铁工坊 10 步 建筑叠加；mint/smelter 兼容见 RS-03） | units.ts/buildings.ts 已登记（#167）：炼金厂/炼铁坊与配方；学堂可训练；mint/smelter 兼容保留 | 首版口径已定（#163 首版口径）：室内职业由建筑配方 + haWork 叠加表现，不绑定个体工人到岗；mint/smelter 切换原版链仍待 ADR/P-4 | 首版口径已定（室内职业） |
| 铁匠（`blacksmith`） | `base:blacksmith` | 动作集 indoorWorker：walk / eat / die（武器铁匠铺 11 步 / 盔甲铁匠铺 14 步 建筑叠加） | units.ts/buildings.ts 已登记（#167）：武器/盔甲铁匠铺与配方（含 #178 长枪配方）；学堂可训练；兵营多兵种换装链已接入（#163 SET_BARRACKS_UNIT） | 首版口径已定（#163 首版口径）：室内职业由建筑配方 + haWork 叠加表现，不绑定个体工人到岗；兵营训练目标可在 11 个军事兵种间选择 | 首版口径已定（室内职业） |
| 民兵（`militia`） | `base:militia` | 动作集 militaryMelee：walk / walk_arm / work / hit / rout / eat / die | 兵营经 SET_BARRACKS_UNIT 可选择训练 base:militia（消耗 recruit+base:weapon，TRAINING_TICKS 后产出）；combat-system.ts 小队回合结算，combatStatus/lastHitTick 可观察；近战统一公式；民兵（基础兵种）装备 base:weapon。 | 已解决（#163 首版口径）：正常玩法可达（兵营训练入口 + bootstrap/UI 选择）；近战统一公式；民兵（基础兵种）装备 base:weapon。 装备外观与专属动作待样张/P-4 | 已对齐（#163 首版口径） |
| 斧兵（`axe_fighter`） | `base:axe_fighter` | 动作集 militaryMelee：walk / walk_arm / work / hit / rout / eat / die | 兵营经 SET_BARRACKS_UNIT 可选择训练 base:axe_fighter（消耗 recruit+base:handaxe，TRAINING_TICKS 后产出）；combat-system.ts 小队回合结算，combatStatus/lastHitTick 可观察；近战统一公式；手斧装备 base:handaxe。 | 已解决（#163 首版口径）：正常玩法可达（兵营训练入口 + bootstrap/UI 选择）；近战统一公式；手斧装备 base:handaxe。 装备外观与专属动作待样张/P-4 | 已对齐（#163 首版口径） |
| 剑士（`sword_fighter`） | `base:sword_fighter` | 动作集 militaryMelee：walk / walk_arm / work / hit / rout / eat / die | 兵营经 SET_BARRACKS_UNIT 可选择训练 base:sword_fighter（消耗 recruit+base:longsword，TRAINING_TICKS 后产出）；combat-system.ts 小队回合结算，combatStatus/lastHitTick 可观察；近战统一公式；长剑装备 base:longsword。 | 已解决（#163 首版口径）：正常玩法可达（兵营训练入口 + bootstrap/UI 选择）；近战统一公式；长剑装备 base:longsword。 装备外观与专属动作待样张/P-4 | 已对齐（#163 首版口径） |
| 长弓手（`bowman`） | `base:bowman` | 动作集 militaryRanged：walk / walk_arm / work（射箭）/ hit / rout / eat / die | 兵营经 SET_BARRACKS_UNIT 可选择训练 base:bowman（消耗 recruit+base:longbow，TRAINING_TICKS 后产出）；combat-system.ts 小队回合结算，combatStatus/lastHitTick 可观察；远程兵种攻击无视目标阵型防御；长弓装备 base:longbow。 | 已解决（#163 首版口径）：正常玩法可达（兵营训练入口 + bootstrap/UI 选择）；远程兵种攻击无视目标阵型防御；长弓装备 base:longbow。 装备外观与专属动作待样张/P-4 | 已对齐（#163 首版口径） |
| 弩手（`crossbowman`） | `base:crossbowman` | 动作集 militaryCrossbow：walk / walk_arm / work / spec（特殊射击）/ hit / rout / eat / die | 兵营经 SET_BARRACKS_UNIT 可选择训练 base:crossbowman（消耗 recruit+base:crossbow，TRAINING_TICKS 后产出）；combat-system.ts 小队回合结算，combatStatus/lastHitTick 可观察；远程兵种攻击无视目标阵型防御；弩装备 base:crossbow。 | 已解决（#163 首版口径）：正常玩法可达（兵营训练入口 + bootstrap/UI 选择）；远程兵种攻击无视目标阵型防御；弩装备 base:crossbow。 装备外观与专属动作待样张/P-4 | 已对齐（#163 首版口径） |
| 长矛兵（`lance_carrier`） | `base:lance_carrier` | 动作集 militaryMelee：walk / walk_arm / work / hit / rout / eat / die | 兵营经 SET_BARRACKS_UNIT 可选择训练 base:lance_carrier（消耗 recruit+base:lance，TRAINING_TICKS 后产出）；combat-system.ts 小队回合结算，combatStatus/lastHitTick 可观察；近战统一公式；长矛装备 base:lance。 | 已解决（#163 首版口径）：正常玩法可达（兵营训练入口 + bootstrap/UI 选择）；近战统一公式；长矛装备 base:lance。 装备外观与专属动作待样张/P-4 | 已对齐（#163 首版口径） |
| 长枪兵（`pikeman`） | `base:pikeman` | 动作集 militaryMelee：walk / walk_arm / work / hit / rout / eat / die | 兵营经 SET_BARRACKS_UNIT 可选择训练 base:pikeman（消耗 recruit+base:pike，TRAINING_TICKS 后产出）；combat-system.ts 小队回合结算，combatStatus/lastHitTick 可观察；近战统一公式；长枪装备 base:pike。 | 已解决（#163 首版口径）：正常玩法可达（兵营训练入口 + bootstrap/UI 选择）；近战统一公式；长枪装备 base:pike。 装备外观与专属动作待样张/P-4 | 已对齐（#163 首版口径） |
| 斥候（`scout`） | `base:scout` | 动作集 militaryMelee：walk / walk_arm / work / hit / rout / eat / die（骑兵/坐骑表现待样张） | 兵营经 SET_BARRACKS_UNIT 可选择训练 base:scout（消耗 recruit+base:horse，TRAINING_TICKS 后产出）；combat-system.ts 小队回合结算，combatStatus/lastHitTick 可观察；骑兵冲锋攻击 +1；侦察装备 base:horse。 | 已解决（#163 首版口径）：正常玩法可达（兵营训练入口 + bootstrap/UI 选择）；骑兵冲锋攻击 +1；侦察装备 base:horse。 装备外观与专属动作待样张/P-4 | 已对齐（#163 首版口径） |

### 2.1 原版基线与首版锁定对照

证据口径：1998 原版 TSK/TPR 源码未公开，本节依据仓库 KMR 参考快照（.reference/kam-remake，KMR 5a192b5 / Wiki b6302ab）、KMR Wiki 与 knightsandmerchants.net 公开资料（访问 2026-12-31）互证；原版 vs KMR vs 我方原创分栏标注，Q-18 合法实机核验仍待进行。KMR 改动（Dismiss、Market 等）不当作原版事实。

**原版单位动作类型（Unit.dat，13 种）**

| 索引 | 动作键 | 原版名称 | 每方向帧数 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | `walk` | Walk | 6 | 行走；首帧静止被用作待机（idle 派生，不单独出帧） |
| 2 | `work` | Work | 6 | 常规工作；近战/射击复用、渔夫收线、建房/修房锤击、砍树/种树/采石/收割 |
| 3 | `spec` | Spec | 6 | 特殊射击（弩手等远程特殊攻击） |
| 4 | `die` | Die | 4 | 死亡倒地并保持（替代旧键 collapse） |
| 5 | `work1` | Work1 | 6 | 工作第一段：修路/挖地、播玉米、葡萄园挖坑、地基平整、渔夫抛线 |
| 6 | `work2` | Work2 | 6 | 工作第二段：修路找平/种植、采葡萄、种树、渔夫等鱼/钓鱼 |
| 7 | `work_end` | WorkEnd | 6 | 收尾动作；仅渔夫使用 |
| 8 | `eat` | Eat | 4 | 进食（食堂 29×4 tick） |
| 9 | `walk_arm` | WalkArm | 6 | 着甲/持械行军行走，军事兵种使用 |
| 10 | `walk_tool` | WalkTool | 6 | 携带工具行走（斧/镰/镐/竿/石料回程等，第一套） |
| 11 | `walk_booty` | WalkBooty | 4 | 搬运货物行走（第一套姿态：肩扛/手持/轻件；货物世界精灵叠加） |
| 12 | `walk_tool2` | WalkTool2 | 6 | 携带工具/货物行走（第二套：原木回程/采葡萄篮等） |
| 13 | `walk_booty2` | WalkBooty2 | 4 | 搬运货物行走（第二套姿态：背负/双手重物/袋装/矿石；货物世界精灵叠加） |

**我方动作字典 → 原版基线映射**

| 我方动作键 | 原版基线 | 类型 | 每方向帧数 | 处置 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `walk` | Walk（原版动作类型 #1） | original | 6 | 采用 | 行走；首帧静止被用作待机（idle 派生，不单独出帧） |
| `work` | Work（原版动作类型 #2） | original | 6 | 采用 | 常规工作；近战/射击复用、渔夫收线、建房/修房锤击、砍树/种树/采石/收割 |
| `spec` | Spec（原版动作类型 #3） | original | 6 | 采用 | 特殊射击（弩手等远程特殊攻击） |
| `die` | Die（原版动作类型 #4） | rename | 4 | 采用（改名：旧 collapse → die） | 原版动作名为 Die；旧键 collapse 改名 |
| `work1` | Work1（原版动作类型 #5） | original | 6 | 采用 | 工作第一段：修路/挖地、播玉米、葡萄园挖坑、地基平整、渔夫抛线 |
| `work2` | Work2（原版动作类型 #6） | original | 6 | 采用 | 工作第二段：修路找平/种植、采葡萄、种树、渔夫等鱼/钓鱼 |
| `work_end` | WorkEnd（原版动作类型 #7） | original | 6 | 采用 | 收尾动作；仅渔夫使用 |
| `eat` | Eat（原版动作类型 #8） | original | 4 | 采用 | 进食（食堂 29×4 tick） |
| `walk_arm` | WalkArm（原版动作类型 #9） | original | 6 | 采用 | 着甲/持械行军行走，军事兵种使用 |
| `walk_tool` | WalkTool（原版动作类型 #10） | original | 6 | 采用 | 携带工具行走（斧/镰/镐/竿/石料回程等，第一套） |
| `walk_booty` | WalkBooty（原版动作类型 #11） | original | 4 | 采用 | 搬运货物行走（第一套姿态：肩扛/手持/轻件；货物世界精灵叠加） |
| `walk_tool2` | WalkTool2（原版动作类型 #12） | original | 6 | 采用 | 携带工具/货物行走（第二套：原木回程/采葡萄篮等） |
| `walk_booty2` | WalkBooty2（原版动作类型 #13） | original | 4 | 采用 | 搬运货物行走（第二套姿态：背负/双手重物/袋装/矿石；货物世界精灵叠加） |
| `idle` | Walk 首帧静止 | derive | 0 | 派生（不单独出帧） | 原版 idle 即 Walk 首帧静止；本计划不单列 idle 帧，待机/停留引用 walk 第 0 帧 |
| `load` | 无对应动作类型 | extension | 4 | 保留（原创扩展，计额外帧） | ART_DIRECTION 要求装卸表现；原版无装卸动作类型；core 在到达时原子取放，表现层按取放瞬间播放（原创扩展，计 4 帧/方向） |
| `unload` | 无对应动作类型 | extension | 4 | 保留（原创扩展，计额外帧） | ART_DIRECTION 要求装卸表现；原版无装卸动作类型；core 在到达时原子取放，表现层按取放瞬间播放（原创扩展，计 4 帧/方向） |
| `hit` | 无对应动作类型 | extension | 4 | 保留（原创扩展，计额外帧） | ART_DIRECTION 要求受击表现；原版无独立受击动画类型（受击在数值层结算）；原创扩展，计 4 帧/方向 |
| `rout` | 无对应动作类型 | extension | 4 | 保留（原创扩展，计额外帧） | ART_DIRECTION 要求溃退动作；原版无独立溃退动作类型；core 士气 < 25 清除目标，单位无独立 rout 状态字段；原创扩展，计 4 帧/方向 |
| `carryLong / carryPlank / carryHeavy / carrySack / carrySmall / carryOre` | WalkBooty / WalkBooty2（货物外观叠加） | replace | — | 移除（替换为 walk_booty/walk_booty2 + 货物叠加） | 旧 6 类全身搬运体态各 4 帧×8 方向；改为原版 2 套搬运行走 + 30 个货物世界精灵叠加（F-20） |
| `harvestGrapes` | 无对应原版脚本 | remove | — | 移除 | 原版农夫采葡萄只有一套脚本（work2）；旧 pickGrapes/harvestGrapes 重复 |
| `attack` | Work（近战/射箭）/ Spec（特殊射击） | merge | — | 并入 work / spec | 原版无独立 attack 类型 |
| `workBuild / workChop / workMine / sowSeeds / harvest / pickGrapes / workFish` | Work / Work1 / Work2 / WorkEnd | merge | — | 并入原版工作动作键（按职业脚本映射） | 逐职业子集见 actionSetsByRole 与 professionWorkflows |

**原版可招募平民职业全集（14 种）**

| 职业 | 原版名称 | content ID | 动作集 | 作业建筑 | 作业脚本 | 首版/数据状态 |
| --- | --- | --- | --- | --- | --- | --- |
| `carrier` | Serf | `base:carrier` | `carrier` | 无固定建筑 | 交付任务 Deliver（入库/工地/食堂/军粮/自身取食），9 阶段 | 已登记，按当前 core 基础搬运实现 |
| `builder` | Laborer | `base:builder` | `builder` | 无固定建筑 | 修路/葡萄园/麦田/平整地基/建房/修房 6 类 | 已登记，core 仅 build/road 两类 |
| `stonemason` | Stone Mason | `base:stonemason` | `stonemason` | `base:quarry` | 出屋→走到石头→采石 Work×8→WalkTool 回矿场→haWork1+haWork2×9+haWork5→产石料 | 内容已登记（#167），核心行为待扩展 |
| `woodcutter` | Woodcutter | `base:woodcutter` | `woodcutter` | `base:woodcutter_hut` | 砍树 Work×15 / 种树 Work×12（WalkTool 去程） | 已登记，core 仅采集砍树 |
| `carpenter` | Carpenter | `base:carpenter` | `indoorWorker` | `base:sawmill`、`base:weapons_workshop`、`base:armory_workshop` | 完全不出门；按建筑分支锯木/武器/盔甲 haWork1..5 | 内容已登记（#167），核心行为待扩展 |
| `farmer` | Farmer | `base:farmer` | `farmer` | `base:farm`、`base:vineyard` | 收玉米 Work×6 / 播玉米 Work1×10 / 采葡萄 Work2×5 + 葡萄园加工 11 步 | 已登记；core 仅采小麦，缺播种/葡萄阶段 |
| `baker` | Baker | `base:baker` | `indoorWorker` | `base:mill`、`base:bakery` | 完全不出门；磨坊 haWork2×47 / 面包房 7×(haWork2+haWork3) | 内容已登记（#167），核心行为待扩展 |
| `animal_breeder` | Animal Breeder | `base:animal_breeder` | `indoorWorker` | `base:swine_farm`、`base:stables` | 完全不出门；养猪场 9 步 / 马厩 haWork1..5 | 内容已登记（#167），核心行为待扩展 |
| `butcher` | Butcher | `base:butcher` | `indoorWorker` | `base:butchery`、`base:tannery` | 完全不出门；屠宰场 19 步 / 制革坊 2 步 | 内容已登记（#167），核心行为待扩展 |
| `fisherman` | Fisherman（TPR） | `base:fisherman` | `fisherman` | `base:fisherman_hut` | 出屋→水边→抛线 Work1 13 tick→钓鱼 Work2×10→收线 Work 15 tick→WorkEnd→带鱼回 | 内容已登记（#167），核心行为待扩展 |
| `metallurgist` | Metallurgist | `base:metallurgist` | `indoorWorker` | `base:metallurgist_shop`、`base:iron_smithy` | 完全不出门；炼金厂 14 步 / 铁工坊 10 步 | 内容已登记（#167），核心行为待扩展 |
| `blacksmith` | Blacksmith | `base:blacksmith` | `indoorWorker` | `base:weapon_smithy`、`base:armor_smithy` | 完全不出门；武器铁匠铺 11 步 / 盔甲铁匠铺 14 步 | 内容已登记（#167），核心行为待扩展 |
| `miner` | Miner | `base:miner` | `indoorWorker` | `base:gold_mine`、`base:coal_mine`、`base:iron_mine` | 不出建筑：待命→取工单→矿洞内 haWork1+haWork2×23/24+haWork5→产矿→休息 | 已登记；原版矿洞 indoorWorker 模型，首版 core 为野外资源点采集模型并使用动作集 miner |
| `recruit` | Recruit | `base:recruit` | `recruit` | `base:school`、`base:barracks`、`base:watchtower` | 学堂训练（1 金币/人、队列 1+5、150 步）→兵营凭装备转兵种；瞭望塔投石 | 已登记；core 无学堂内训练/兵营站位/投石表现 |

**原版军事兵种全集（TSK 9 种 + 我方兼容兵种）**

| 角色 | 原版名称 | content ID | 动作集 | 说明 |
| --- | --- | --- | --- | --- |
| `militia` | Militia | `base:militia` | `militaryMelee` | TSK 兵营转化兵种；装备/数值占位待 P-4 |
| `axe_fighter` | Axe Fighter | `base:axe_fighter` | `militaryMelee` | 手斧 |
| `sword_fighter` | Sword Fighter | `base:sword_fighter` | `militaryMelee` | 长剑 |
| `bowman` | Bowman | `base:bowman` | `militaryRanged` | 长弓；原版射箭复用 Work |
| `crossbowman` | Crossbowman | `base:crossbowman` | `militaryCrossbow` | 弩；原版特殊射击复用 Spec |
| `lance_carrier` | Lance Carrier | `base:lance_carrier` | `militaryMelee` | 长矛（反骑兵） |
| `pikeman` | Pikeman | `base:pikeman` | `militaryMelee` | 长枪 |
| `scout` | Scout | `base:scout` | `militaryMelee` | 骑兵/侦察，装备马 |
| `knight` | Knight | `base:knight` | `militaryMelee` | 既有内容；原版 TSK 兵种 |
| `soldier` | （非原版，我方通用兵种） | `base:soldier` | `militaryMelee` | 保留兼容（兵营当前产物） |
| `archer` | （非原版，我方通用兵种） | `base:archer` | `militaryRanged` | 保留兼容 |

**原版建筑全集（26 栋首版口径，排除项见下）**

| 原版索引 | 原版名称 | content ID | 工人 | 屋内动画/表现序列 | 输入→产出 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | Sawmill | `base:sawmill` | carpenter | haWork1+haWork2×25+haWork5（3 步） | 原木×1→木板×1 | 已登记（原版同名） |
| 1 | Iron Smithy | `base:iron_smithy` | metallurgist | 4×(haWork2+haWork3)+haWork2+haWork3×0.25（10 步） | 铁矿石×1+煤×1→铁×1 | 内容已登记（#167） |
| 2 | Weapon Smithy | `base:weapon_smithy` | blacksmith | haWork1+3×(haWork2+haWork3+haWork4)+haWork5（11 步） | 铁×1+煤×1→长剑/长枪/弩 | 内容已登记（#167） |
| 3 | Coal Mine | `base:coal_mine` | miner | haWork1+haWork2×23+haWork5（3 步） | 矿藏→煤 | 内容已登记（#167） |
| 4 | Iron Mine | `base:iron_mine` | miner | haWork1+haWork2×24+haWork5（3 步） | 矿藏→铁矿石 | 内容已登记（#167） |
| 5 | Gold Mine | `base:gold_mine` | miner | haWork1+haWork2×24+haWork5（3 步） | 矿藏→金矿石 | 已登记（原版同名） |
| 6 | Fisherman's Hut | `base:fisherman_hut` | fisherman | 无屋内工作动画（外部捕鱼 Work1/Work2/Work/WorkEnd） | 水域→鱼 | 内容已登记（#167）；TPR 建筑 |
| 7 | Bakery | `base:bakery` | baker | 7×(haWork2+haWork3)（14 步） | 面粉×1→面包×1 | 已登记（原版同名） |
| 8 | Farm | `base:farm` | farmer | 外部种植/收割（Work1×10 播种 / Work×6 收割） | 小麦（玉米） | 已登记（原版同名） |
| 9 | Woodcutter's | `base:woodcutter_hut` | woodcutter | 外部砍/种树（Work×15 / Work×12） | 原木 | 已登记（原版同名） |
| 10 | Armor Smithy | `base:armor_smithy` | blacksmith | 4×(haWork2+haWork3+haWork4)+haWork2+haWork5（14 步） | 铁×1+煤×1→长盾/铁甲 | 内容已登记（#167） |
| 11 | Storehouse | `base:warehouse` | 无工人 | 无工作动画（仓储/运输节点） | 仓储 | 已登记（原版同名） |
| 12 | Stables | `base:stables` | animal_breeder | haWork1..haWork5（5 步） | 小麦（玉米）×1→马×1 | 内容已登记（#167） |
| 13 | School House | `base:school` | 无工人 | haWork2..haWork5 累计 150 步训练进度 | 1 金币→训练职业（队列 1+5） | 已登记（原版同名） |
| 14 | Quarry | `base:quarry` | stonemason | haWork1+haWork2×9+haWork5（3 步） | 石料 | 已登记（原版同名） |
| 15 | Metallurgist's | `base:metallurgist_shop` | metallurgist | 4×(haWork2+haWork3+haWork4)+haWork2+haWork3×0.1（14 步） | 金矿石×1+煤×1→金币×1 | 内容已登记（#167） |
| 16 | Swine farm | `base:swine_farm` | animal_breeder | 4×(haWork2+haWork3)+haWork2（9 步） | 小麦（玉米）×1→猪×1+生皮×1 | 内容已登记（#167） |
| 17 | Watch Tower | `base:watchtower` | recruit | haWork2（露出新兵背影，投射物表现投石） | 射程内敌人→投石 | 内容已登记（#167） |
| 19 | Weapons Workshop | `base:weapons_workshop` | carpenter | haWork1+3×(haWork2+haWork3+haWork4)+haWork5（11 步） | 木板×2→手斧/长矛/弓 | 内容已登记（#167） |
| 20 | Armory Workshop | `base:armory_workshop` | carpenter | 4×(haWork2+haWork3+haWork4)+haWork2×0.25（13 步） | 木板×1→木盾；皮革×1→皮甲 | 内容已登记（#167） |
| 21 | Barracks | `base:barracks` | 新兵/士兵 | 换装/训练表现待定义（当前内容/文档未定义） | 新兵+装备→军事兵种 | 已登记（原版同名）；兵种链待 P-4/核心扩展 |
| 22 | Mill | `base:mill` | baker | haWork2×47（1 步长循环） | 小麦×1→面粉×1 | 已登记（原版同名） |
| 24 | Butcher's | `base:butchery` | butcher | haWork1+6×(haWork2+haWork4+haWork3)（19 步） | 猪×1→香肠 | 内容已登记（#167） |
| 25 | Tannery | `base:tannery` | butcher | haWork1+haWork2×29（2 步） | 生皮×1→皮革×1 | 内容已登记（#167） |
| 27 | Inn | `base:canteen` | 无工人（6 就餐位） | 无工作动画；Eat 是单位动作 | 4 种食物：面包/香肠/葡萄酒/鱼 | 已登记（内容 ID 为 canteen） |
| 28 | Vineyard | `base:vineyard` | farmer | haWork1+haWork2×11+haWork5（3 步） | 葡萄×1→葡萄酒×1 | 内容已登记（#167） |

**原版货物表（Ware Types，28 种）**

| 索引 | 原版名称 | content ID |
| --- | --- | --- |
| 0 | Tree trunk | `base:wood` |
| 1 | Stone | `base:stone` |
| 2 | Timber | `base:plank` |
| 3 | Iron ore | `base:iron_ore` |
| 4 | Gold ore | `base:gold_ore` |
| 5 | Coal | `base:coal` |
| 6 | Iron | `base:iron` |
| 7 | Gold | `base:gold` |
| 8 | Wine | `base:wine` |
| 9 | Corn | `base:wheat` |
| 10 | Loaves | `base:bread` |
| 11 | Flour | `base:flour` |
| 12 | Leather | `base:leather` |
| 13 | Sausages | `base:sausage` |
| 14 | Pig | `base:pig` |
| 15 | Skin | `base:skin` |
| 16 | Wooden Shield | `base:wooden_shield` |
| 17 | Long Shield | `base:long_shield` |
| 18 | Leather Armor | `base:leather_armor` |
| 19 | Iron Armament | `base:iron_armament` |
| 20 | Handaxe | `base:handaxe` |
| 21 | Longsword | `base:longsword` |
| 22 | Lance | `base:lance` |
| 23 | Pike | `base:pike` |
| 24 | Longbow | `base:longbow` |
| 25 | Crossbow | `base:crossbow` |
| 26 | Horse | `base:horse` |
| 27 | Fish | `base:fish` |

**排除的原版项**

- TPR 佣兵（Barbarian/Rebel/Rogue/Warrior/Vagabond）：2026-12-29 决定排除市政厅与佣兵
- TPR 攻城器械：2026-12-29 决定排除车辆工坊与攻城器械
- Town Hall（House 18）：2026-12-29 决定首版排除
- Vehicles Workshop（House 23）：2026-12-29 决定首版排除
- Market（House 29）：KMR 新增非原版，首版排除
- _Unused_（House 26）：原版房屋索引 26 为空槽（_Unused_），非可用建筑，首版排除

**我方原创替代与偏离（非原版 1:1）**

- `base:mint`：我方原创建筑（铸币厂）：原版金币由 Metallurgist's 用金矿石+煤直接炼成，无铸币厂；按 Q-20a=A 与 releaseScope RS-03 保留首版（我方原创替代），core/AI/黄金场景仍依赖 mint；切换原版链需 ADR/P-4
- `base:smelter`：我方原创合并冶炼厂：原版 Iron Smithy（炼铁）与 Weapon Smithy（造武器）为独立建筑且需煤输入；当前 smelter 无煤输入，按 releaseScope RS-03 保留首版兼容；原版独立建筑已在计划内，切换待 ADR/P-4
- `base:weapon`：我方通用武器货物：原版为手斧/长剑/长矛/长枪/长弓/弩等独立货物，保留兼容
- `base:grapes`：我方原创原料货物（原版仓库货物表无葡萄，葡萄园由农夫外部采摘直接加工）；用于串联葡萄园配方
- `base:soldier / base:archer`：我方通用兵种（非原版兵种名），按 releaseScope RS-01 保留首版兼容；原版九兵种已登记，兵营多兵种换装链待样张/P-4

**首版范围锁定（资产范围/动作基线/建筑首版贴图态与叠加计帧已锁定（见 releaseScope，v2.1，2026-12-31）；#164 损毁/火叠加已决定列为后续范围（不阻塞首版），#163 职业核心行为与 #166 字体已解决；仅数值/耗时与样张校准（F-03/F-04/F-05/F-06/F-07/F-14/F-19/F-20）及地形扩展（F-11）列于 items）**

RS-01～RS-07 已逐项给出首版纳入/原创替代/排除与原因/Issue 链接；以下 items 覆盖全部未决 finding/资产 pending 阻塞项，与 releaseScope.status、findings 及资产行 pending 口径一致。

- 已锁定 · 首版职业/兵种/建筑/货物范围与原创替代：见 releaseScope（RS-01、RS-03、RS-05、RS-07）
- 已锁定 · 原版 13 动作基线与原创扩展取舍：见 dimensions.actionBaseline（RS-02）
- 已锁定 · 建筑屋内工作动画/旗/烟是否计帧（damaged/haFire 延后）：首版基底 6 态 + 屋内工作叠加 + 旗/烟叠加计入帧数；damaged 与 haFire 经 #164 决定列为后续范围，首版不产出、不计帧（RS-04、F-10、F-18）
- 已锁定 · #164 建筑损毁/火叠加与 #163 职业审计处置：damaged（28 帧）与 haFire（224 帧）经 #164 决定不进入首版、列为后续范围；#163 职业核心行为（葡萄/播种收割、兵营 11 兵种、远程/骑兵、Q-25 送粮、combatStatus）与矿工首版动作集 miner 已落地；#162 渲染接入与 #165 图标同步（含 grapes/fish 资源）已完成
- 已锁定 · #166 自托管字体与 #165 图标覆盖：Noto Sans/Serif SC 中文 + latin 子集自托管并按 unicode-range 组合；icons.svg 97 symbols 覆盖 30 货物 / 8 资源 / 28 建筑 role / 9 类停工原因
- 已锁定 · M8-02-0 等距比例标定灰盒（#193）：锁定 2× 源 1 格 = 256×128 px（1× 基准导出 128×64 px）、正交 2:1 固定相机（仰角 30°/方位角 45°）、建筑画布 512×512 与 2×2 逻辑占地菱形 512×256（锚点 (256,448)px=(0.5,0.875)，入口共享边中点 (64,352)px=(0.125,0.6875)）、仓库/农舍门高 1.23/1.12 角色高、角色画布 192×256 与身高 1.10 单位（脚底 (96,236)px=(0.5,0.921875)、carry (96,123.1)px=(0.5,0.4810)、head (96,48)px=(0.5,0.1875)）、左上暖光/右下冷阴影（地面 +X，阴影长 = 1.0 × 高度）；数值与复现命令见 docs/plan/art-pipeline.md §4.1，源文件与参考图见 assets/source/reference/
- 已锁定 · M8-02-0 复审补充参考包（#202-#207）：全建筑 28 栋按 KMR HOUSE_DAT_X.PlanYX 占格掩码交付草模/占地图（占格 2×1 至 4×4 不等；KMR 事实，原版实机核验待 Q-18；运行时 content 仍 2×2 占位，核心迁移另列）；风格探索交付 13 张原创程序贴图 + 真实 Shader 节点树 + A/B 风格方向；25 单位全部静态草模与比例对照（骑乘 knight/scout 画布 256×384，其余 192×256，身高 1.10 单位）；4 内容地形+8 扩展地形提案+道路 3 态×16 掩码；8 资源点×3 态（4 类矿产特写）；30 货物单件/堆叠/世界精灵/搬运叠加；参考资产均为 planned/sample、不进入运行时，过程资产与数值见 docs/plan/art-pipeline.md §4.2-§4.7 与 assets/source/reference/
- 仍待锁定：数值/耗时（P-4 / M0-01）：配方投入产出数量与耗时、建造成本/耗时、解锁顺序、单位攻防/装备数值、训练周期与比例、金币链数值（F-03）、资源点采集/生长数值（F-14）；兵种装备外观与轮廓的 P-4 确认（F-12）（#163 已提供三态/播种循环，速率数值待 P-4）
- 仍待锁定：样张校准（M8-02 / 样张评审）：M8-02-0 灰盒（#193）已锁定像素/格映射、仓库/农舍/搬运工/建筑工/士兵/草地与完工道路的画布锚点与挂点（§4.1）；仍待样张校准：风格样张/质感（#202-#207 仅灰模与参考风格探索）、叠加层 256×256 与帧数（haWork 子动作 4 帧、旗 4 帧、烟 4 帧）等；原其余计划行说明：叠加层 256×256 与帧数（haWork 子动作 4 帧、旗 4 帧、烟 4 帧）、constructing 的 progress 切分阈值（F-19）；6 类搬运体态改为 WalkBooty/WalkBooty2 + 货物叠加的取舍（F-20）；队伍色表达（F-07）；道路活跃度压痕/季节天气（F-06）；图集单页尺寸与视觉回归阈值（F-05）、2× 无压缩显存估算超 512 MB 预算与图集压缩格式/压缩比/分族分包策略（F-04，M8-01 实测锁定）
- 仍待锁定：兼容项回退：mint/smelter/weapon/grapes/soldier/archer 若经 ADR/P-4 切回原版链（Metallurgist's/Iron Smithy/Weapon Smithy/Armor Smithy/9 兵种），同步降级对应兼容资产行
- 仍待锁定：地形与资源范围（F-11，待确认）：地形键与资源点扩展按内容/地图后续更新（当前 versus-01 全为 base:grass，资源点 8 类已同步计划与图标）

**首版范围锁定清单（releaseScope 逐项处置）**

> 状态：已锁定（2026-12-31，asset-plan v2.1，Issue #161；经 #174/#175/#181 复核修订，#162/#163/#164/#165/#166 已处置）：首版范围、动作基线与建筑首版贴图态/叠加动画计帧已锁定；#164 损毁/火叠加已决定为后续范围、#163 职业核心行为与 #166 字体已解决、#165 图标已同步 8 资源、#162 渲染接入已完成；仅数值/耗时与样张校准（F-03/F-04/F-05/F-06/F-07/F-14/F-19/F-20）及地形扩展（F-11）等待确认，统一列于 originalBaseline.lockDecisions.items；资产行 pending 仅保留具体剩余项，不再使用旧的统一 P-4 首版锁定文案
>
> 本表逐项给出原版 14 平民 + 9 军事 + 2 兼容、26 建筑 + 2 原创建筑、28 货物 + 2 原创货物、8 类资源点的首版处置（纳入/原创替代/排除）与原因/Issue 链接；资产行 pending 只保留具体剩余项（样张校准、金矿链数值待 P-4）；#162 渲染接入（F-13）、#163 职业行为（F-09/F-12/F-15）、#164 损毁/火叠加后续范围决策（F-10/F-18）、#165 mockup 图标对齐（F-02）、#166 字体（F-01）已解决/已处置。原版事实 vs KMR 事实 vs 我方原创扩展的证据口径见 originalBaseline.evidence。

**锁定决定（RS-*）**

| 编号 | 议题 | 决定 | 原因 | Issue |
| --- | --- | --- | --- | --- |
| RS-01 | 首版职业/兵种范围 | 原版 14 平民与 TSK 9 军事兵种全部纳入首版数据层与资产计划；我方兼容兵种 base:soldier（兵营当前产物）与 base:archer 保留兼容；TPR 佣兵 5 种按 2026-12-29 决定排除。 | 2026-12-29 手册 14 职业口径 + #167 数据层已登记 25 单位；8 个新增平民与 9 兵种的核心行为/换装链已随 #163 落地，不阻塞资产计划。 | #161、#163、#167 |
| RS-02 | 动作基线与扩展取舍 | 以原版 Unit.dat 13 动作类型为基线；6 类全身搬运体态替换为 walk_booty/walk_booty2 + 货物世界精灵叠加；idle 派生自 walk 首帧（0 帧）；load/unload/hit/rout 作为原创扩展保留并计帧；harvestGrapes 移除、attack 并入 work/spec、collapse 改名 die。 | 原版仅有 13 动作类型；旧 6 套全身搬运占 24 帧/方向/单位；ART_DIRECTION 要求的区分货物/装卸/等待/受击/溃退由货物叠加、walk 首帧与扩展动作满足（#163 已落地核心状态支撑）。 | #161、F-16、F-20 |
| RS-03 | 首版建筑范围与原创替代 | 原版 26 栋（排除市政厅/车辆工坊/市场）全部纳入首版；我方原创 base:mint（Q-20a=A 铸币厂）与 base:smelter（合并冶炼厂，兼容既有存档/配方链）单列“我方设计”保留；排除项不进资产行。 | Q-20a=A 已拍板铸币厂进首版；#167 已登记 28 建筑；smelter 仍被 core/AI/黄金场景依赖；切回原版 Metallurgist's/Iron Smithy/Weapon Smithy/Armor Smithy 链需 ADR/P-4。 | #51、#161、#163、#167 |
| RS-04 | 建筑动画计帧 | 计入首版：基底 6 贴图态（foundation/waiting_materials/constructing_wood/constructing_stone/complete/stalled，512×512×1）、屋内工作叠加（haWork1..5 所需子集，每子动作 4 帧、256×256）、附加叠加（旗杆 1 帧+旗 4 帧+烟 4 帧〔仅 9 栋烟囱/炉火建筑〕，256×256）；haIdle 不单列（由旗/烟循环承载）；施工阶段 hbsWood/hbsStone 映射为 constructing_wood/constructing_stone（progress 前半/后半）。damaged（损毁）与 haFire（火 8 帧）已由 #164 决定列为后续范围：core 无 damaged 状态与修复/废弃规则，首版不产出、不计帧；若后续纳入需先补 core 状态/规则并加回 28 状态帧 + 224 火帧重算。 | 原版房屋动画是运转可读性的核心；叠加层独立成行避免整栋 512×512 重绘导致显存爆炸；6 语义态与 9 停工图标为我方设计，原版以 hstEmpty/hstIdle/hstWork + ha* 叠加表达；damaged/haFire 已由 #164 决定列为后续范围、不预分配首版美术量（#175/#164）。 | #161、#164、F-18、F-19 |
| RS-05 | 首版货物与图标 | 原版 28 货物全部纳入首版（世界精灵 + UI 图标双输出）；我方原创 base:weapon 与 base:grapes 保留兼容；9 类停工原因图标与 28 建筑 role 图标随表纳入。 | #167 已登记 30 货物；mockup 图标对齐已随 #165 完成。 | #161、#165、#167 |
| RS-06 | 数值与耗时（未锁定，不阻塞资产计划） | 配方投入产出数量与耗时、建造成本/耗时、解锁顺序、单位攻防/装备数值、训练周期、资源点采集/生长数值（F-14）、兵种装备外观与轮廓（F-12）、样张帧尺寸/锚点/挂点校准（F-19/F-20）以及 #164 损毁/火叠加已决定列为后续范围、不再阻塞首版；其余项仍待 P-4（M0-01）或样张评审锁定，均显式列于 lockDecisions.items。 | 属数值/平衡、样张校准范围（#164 已决定列为后续范围），不影响已锁定的资产条目与动作/建筑首版维度清单。 | P-4、M0-01、F-03、F-19 |
| RS-07 | 首版排除项 | 首版排除 Town Hall（House 18）、Vehicles Workshop（House 23）、TPR 佣兵 5 种、TPR 攻城器械、Market（House 29，KMR 新增）与 _Unused_（House 26）。 | 2026-12-29 维护者决定不纳入市政厅/车辆工坊/攻城器械；Market 非原版；_Unused_ 为空槽。 | 2026-12-29 决定、#161 |

**职业逐项处置（原版 14 平民 + TSK 9 军事 + 2 兼容 = 25 单位）**

| 职业 | content ID | 分组 | 原版名称 | 首版处置 | 原因 | Issue |
| --- | --- | --- | --- | --- | --- | --- |
| 搬运工（`carrier`） | `base:carrier` | civilian | Serf | 首版纳入 | 开局预置/学校可训练；交付/送粮/自身取食已接入；load/unload 为表现层补帧（#163 口径确认） | #161、#163 |
| 建筑工（`builder`） | `base:builder` | civilian | Laborer | 首版纳入（核心部分接入） | 开局预置/学校可训练；build/road 两类任务已接入（work/work1/work2 表现映射）；麦田/葡萄园/平整/修房表现脚本列后续样张 | #161、#163 |
| 石匠（`stonemason`） | `base:stonemason` | civilian | Stone Mason | 首版纳入（核心行为待扩展） | 学校可训练；首版走通用资源点采集 base:stone（与矿工同一采集模型）；采石场屋内叠加为表现层，不绑定工人（#163 口径） | #161、#163、#167 |
| 伐木工（`woodcutter`） | `base:woodcutter` | civilian | Woodcutter | 首版纳入（核心部分接入） | 学校/AI 可训练；采集 base:wood 已接入通用资源点采集；首版不绑定采集建筑，种树脚本列后续表现（#163 口径） | #161、#163 |
| 木匠（`carpenter`） | `base:carpenter` | civilian | Carpenter | 首版纳入（核心行为待扩展） | 学校可训练；室内职业由建筑配方 + haWork 叠加表现，不绑定个体工人到岗（#163 口径） | #161、#163、#167 |
| 农夫（`farmer`） | `base:farmer` | civilian | Farmer | 首版纳入（核心部分接入） | 学校/AI 可训练；base:wheat/base:grapes 采集、葡萄资源点与播种—收割周期已接入（#163 首版口径）；vineyard base:wine_recipe 可达；work/work1/work2 映射采集/播种阶段 | #161、#163 |
| 面包师（`baker`） | `base:baker` | civilian | Baker | 首版纳入（核心行为待扩展） | 学校可训练；室内职业由磨坊/面包房配方 + haWork 叠加表现，不绑定个体工人（#163 口径） | #161、#163、#167 |
| 饲养员（`animal_breeder`） | `base:animal_breeder` | civilian | Animal Breeder | 首版纳入（核心行为待扩展） | 学校可训练；室内职业由养猪场/马厩配方 + haWork 叠加表现，不绑定个体工人（#163 口径） | #161、#163、#167 |
| 屠夫（`butcher`） | `base:butcher` | civilian | Butcher | 首版纳入（核心行为待扩展） | 学校可训练；室内职业由屠宰场/制革坊配方 + haWork 叠加表现，不绑定个体工人（#163 口径） | #161、#163、#167 |
| 渔夫（`fisherman`） | `base:fisherman` | civilian | Fisherman（TPR） | 首版纳入（核心行为待扩展） | 学校可训练；base:fish 资源点采集已接入 versus-01 渔场（#163 首版口径）；抛线/等鱼/收线由表现层按采集阶段映射，水域模型列后续样张 | #161、#163、#167 |
| 冶炼工（`metallurgist`） | `base:metallurgist` | civilian | Metallurgist | 首版纳入（核心行为待扩展） | 学校可训练；室内职业由炼金厂/炼铁坊配方 + haWork 叠加表现（#163 口径）；mint/smelter 兼容见 RS-03 | #161、#163、#167 |
| 铁匠（`blacksmith`） | `base:blacksmith` | civilian | Blacksmith | 首版纳入（核心行为待扩展） | 学校可训练；室内职业由武器/盔甲铁匠铺配方 + haWork 叠加表现（#163 口径）；兵营多兵种换装链已接入 | #161、#163、#167 |
| 矿工（`miner`） | `base:miner` | civilian | Miner | 首版纳入（首版资源点采集口径） | 学校/AI 可训练；base:stone/gold_ore/iron_ore/coal 采集已接入统一采集模型（#163 口径），动作集 miner 与 core 阶段映射对齐（#162）；分矿种/矿洞屋内表现列后续样张 | #161、#163 |
| 新兵（`recruit`） | `base:recruit` | civilian | Recruit | 首版纳入（核心部分接入） | 学校可训练；兵营消耗新兵+装备经 trainingQueue（TRAINING_TICKS）产出选定军事兵种；首版以队列倒计时表现训练，不逐 tick 模拟走向兵营（#163 口径） | #161、#163 |
| 民兵（`militia`） | `base:militia` | military | Militia | 首版纳入（数据层已登记，核心待扩展） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:militia（消耗新兵+对应装备，训练队列产出，#163）；近战统一公式；民兵（基础兵种）装备 base:weapon。；已编入小队由搬运工送粮（Q-25） | #161、#163、#167 |
| 斧兵（`axe_fighter`） | `base:axe_fighter` | military | Axe Fighter | 首版纳入（数据层已登记，核心待扩展） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:axe_fighter（消耗新兵+对应装备，训练队列产出，#163）；近战统一公式；手斧装备 base:handaxe。；已编入小队由搬运工送粮（Q-25） | #161、#163、#167 |
| 剑士（`sword_fighter`） | `base:sword_fighter` | military | Sword Fighter | 首版纳入（数据层已登记，核心待扩展） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:sword_fighter（消耗新兵+对应装备，训练队列产出，#163）；近战统一公式；长剑装备 base:longsword。；已编入小队由搬运工送粮（Q-25） | #161、#163、#167 |
| 长弓手（`bowman`） | `base:bowman` | military | Bowman | 首版纳入（数据层已登记，核心待扩展） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:bowman（消耗新兵+对应装备，训练队列产出，#163）；远程兵种攻击无视目标阵型防御；长弓装备 base:longbow。；已编入小队由搬运工送粮（Q-25） | #161、#163、#167 |
| 弩手（`crossbowman`） | `base:crossbowman` | military | Crossbowman | 首版纳入（数据层已登记，核心待扩展） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:crossbowman（消耗新兵+对应装备，训练队列产出，#163）；远程兵种攻击无视目标阵型防御；弩装备 base:crossbow。；已编入小队由搬运工送粮（Q-25） | #161、#163、#167 |
| 长矛兵（`lance_carrier`） | `base:lance_carrier` | military | Lance Carrier | 首版纳入（数据层已登记，核心待扩展） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:lance_carrier（消耗新兵+对应装备，训练队列产出，#163）；近战统一公式；长矛装备 base:lance。；已编入小队由搬运工送粮（Q-25） | #161、#163、#167 |
| 长枪兵（`pikeman`） | `base:pikeman` | military | Pikeman | 首版纳入（数据层已登记，核心待扩展） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:pikeman（消耗新兵+对应装备，训练队列产出，#163）；近战统一公式；长枪装备 base:pike。；已编入小队由搬运工送粮（Q-25） | #161、#163、#167 |
| 斥候（`scout`） | `base:scout` | military | Scout | 首版纳入（数据层已登记，核心待扩展） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:scout（消耗新兵+对应装备，训练队列产出，#163）；骑兵冲锋攻击 +1；侦察装备 base:horse。；已编入小队由搬运工送粮（Q-25） | #161、#163、#167 |
| 骑士（`knight`） | `base:knight` | military | Knight | 首版纳入（数据层已登记，核心待扩展） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:knight（消耗新兵+对应装备，训练队列产出，#163）；骑兵冲锋攻击 +1；已编入小队由搬运工送粮（Q-25） | #161、#163 |
| 士兵（`soldier`） | `base:soldier` | compat | （非原版，我方通用兵种） | 首版纳入（我方原创兼容） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:soldier（消耗新兵+对应装备，训练队列产出，#163）；近战统一公式；已编入小队由搬运工送粮（Q-25） | #161、#163 |
| 通用弓手（`archer`） | `base:archer` | compat | （非原版，我方通用兵种） | 首版纳入（我方原创兼容） | 兵营可经 SET_BARRACKS_UNIT 选择训练 base:archer（消耗新兵+对应装备，训练队列产出，#163）；远程攻击无视目标阵型防御；已编入小队由搬运工送粮（Q-25） | #161、#163 |

**建筑逐项处置（原版 26 栋 + 我方设计 2 栋 = 28 栋）**

| 索引 | 建筑 | content ID | 资产 ID | 首版处置 | 原因 | Issue |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | Sawmill | `base:sawmill` | `building-sawmill` | 首版纳入（原版同名） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 1 | Iron Smithy | `base:iron_smithy` | `building-iron-smithy` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 2 | Weapon Smithy | `base:weapon_smithy` | `building-weapon-smithy` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 3 | Coal Mine | `base:coal_mine` | `building-coal-mine` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 4 | Iron Mine | `base:iron_mine` | `building-iron-mine` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 5 | Gold Mine | `base:gold_mine` | `building-gold-mine` | 首版纳入（原版同名） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 6 | Fisherman's Hut | `base:fisherman_hut` | `building-fisherman-hut` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 7 | Bakery | `base:bakery` | `building-bakery` | 首版纳入（原版同名） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 8 | Farm | `base:farm` | `building-farm` | 首版纳入（原版同名） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 9 | Woodcutter's | `base:woodcutter_hut` | `building-woodcutter` | 首版纳入（原版同名） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 10 | Armor Smithy | `base:armor_smithy` | `building-armor-smithy` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 11 | Storehouse | `base:warehouse` | `building-warehouse` | 首版纳入（原版同名） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 12 | Stables | `base:stables` | `building-stables` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 13 | School House | `base:school` | `building-school` | 首版纳入（原版同名） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 14 | Quarry | `base:quarry` | `building-quarry` | 首版纳入（原版同名） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 15 | Metallurgist's | `base:metallurgist_shop` | `building-metallurgist-shop` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 16 | Swine farm | `base:swine_farm` | `building-swine-farm` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 17 | Watch Tower | `base:watchtower` | `building-watchtower` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 19 | Weapons Workshop | `base:weapons_workshop` | `building-weapons-workshop` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 20 | Armory Workshop | `base:armory_workshop` | `building-armory-workshop` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 21 | Barracks | `base:barracks` | `building-barracks` | 首版纳入（原版同名） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 22 | Mill | `base:mill` | `building-mill` | 首版纳入（原版同名） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 24 | Butcher's | `base:butchery` | `building-butchery` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 25 | Tannery | `base:tannery` | `building-tannery` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| 27 | Inn | `base:canteen` | `building-canteen` | 首版纳入（原版同名；内容 ID 为 canteen，对应原版 Inn） | 既有内容与核心（配方/施工）已接入；资产见对应 building-* 行 | #161、#163 |
| 28 | Vineyard | `base:vineyard` | `building-vineyard` | 首版纳入（原版同名） | 首版口径（#163 首版口径）：由该建筑配方 + haWork 叠加表现，不绑定个体工人到岗；资产见对应 building-* 行 | #161、#163、#167 |
| — | （原版无；我方设计：铸币厂） | `base:mint` | `building-mint` | 首版纳入（我方原创替代） | Q-20a=A 金币两步链铸币厂；原版金币由 Metallurgist's 用金矿石+煤直接炼成（无铸币厂）；保留，偏离见 customDeviations 与 F-03 | #51、#161、F-03 |
| — | （原版无；我方设计：合并冶炼厂） | `base:smelter` | `building-smelter` | 首版纳入（我方原创替代/兼容） | 合并原版 Iron Smithy/Weapon Smithy 等角色且无煤输入；core/AI/黄金场景依赖保留；是否切换原版独立铁工坊/铁匠铺链待 ADR/P-4 | #161、#163 |

**货物逐项处置（原版 28 货物 + 我方原创 2 货物 = 30 货物）**

| 索引 | 货物 | content ID | 首版处置 | 原因 | Issue |
| --- | --- | --- | --- | --- | --- |
| 0 | Tree trunk | `base:wood` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 1 | Stone | `base:stone` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 2 | Timber | `base:plank` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 3 | Iron ore | `base:iron_ore` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 4 | Gold ore | `base:gold_ore` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 5 | Coal | `base:coal` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 6 | Iron | `base:iron` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 7 | Gold | `base:gold` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 8 | Wine | `base:wine` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 9 | Corn | `base:wheat` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 10 | Loaves | `base:bread` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 11 | Flour | `base:flour` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 12 | Leather | `base:leather` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 13 | Sausages | `base:sausage` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 14 | Pig | `base:pig` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 15 | Skin | `base:skin` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 16 | Wooden Shield | `base:wooden_shield` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 17 | Long Shield | `base:long_shield` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 18 | Leather Armor | `base:leather_armor` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 19 | Iron Armament | `base:iron_armament` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 20 | Handaxe | `base:handaxe` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 21 | Longsword | `base:longsword` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 22 | Lance | `base:lance` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 23 | Pike | `base:pike` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 24 | Longbow | `base:longbow` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 25 | Crossbow | `base:crossbow` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 26 | Horse | `base:horse` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| 27 | Fish | `base:fish` | 首版纳入（原版货物表） | #167 已登记（原版 28 货物表）；图标对齐归 #165 | #161、#165、#167 |
| — | （我方原创替代通用武器货物） | `base:weapon` | 首版纳入（我方原创替代） | 原版 handaxe/longsword/lance/pike/longbow/crossbow 等独立货物已全部登记；我方保留通用武器货物兼容训练链，若 P-4 切换独立装备则降为兼容 | #161、#163 |
| — | （我方原创原料货物） | `base:grapes` | 首版纳入（我方原创扩展） | 原版无葡萄货物（葡萄园由农夫外部采摘直接加工）；我方新增原料货物串联葡萄园→葡萄酒配方；核心链已接入（#163：葡萄资源点采集 + base:vineyard wine_recipe） | #161、#163 |

**逐职业动作子集与作业脚本（professionWorkflows，25 单位）**

| 职业 | 分组 | 动作集 | 动作键 | 作业脚本（状态序列→动作；core 可触发） | 触发状态 | 备注与 core 支撑 |
| --- | --- | --- | --- | --- | --- | --- |
| 搬运工（`carrier`） | civilian | `carrier` | walk / walk_booty / walk_booty2 / load / unload / eat / die | 交付任务 Deliver（入库/送建材到工地/送食物到食堂/送军粮/自身取食）〔多节点（仓库/生产建筑/工地/食堂/军队）〕：空手走到来源 walk → 取货 load（停 5 tick）→ 载货走到目标 walk_booty/walk_booty2 + 货物叠加 → 到达/进屋 → 放下 unload（停 5 tick）→ 出屋/下一单；给士兵送饭显示 Feed（动作：walk/load/walk_booty/walk_booty2/unload；core：to_source/to_destination/refunding 可触发（haul-task.ts）；load/unload 属表现层原创扩展）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 基本对齐（#163 首版口径：load/unload 表现层补帧） | 搬运由 walk_booty/walk_booty2 + 货物世界精灵叠加表达（原 6 类全身搬运改为 2 套搬运步态 + 货物叠加，F-20）；load/unload 为原创扩展；core：haul-task.ts + transport-system.ts：to_source/to_destination/refunding 可触发；每次 1 件；load/unload 为表现层补帧（原创扩展）；送军粮/食堂补货按 Q-25 已核对（#163 首版口径） |
| 建筑工（`builder`） | civilian | `builder` | walk / work / work1 / work2 / eat / die | 修路 BuildRoad（9 阶段）：走到场 walk → 挖地 work1×2 → 等石料（walk 首帧静止，由搬运工交货推进）→ 确认/再挖/平整 work2 → 铺路收尾 work → 完工（动作：walk/work1/work2/work；core：road-task.ts 已接入，constructing 阶段按进度映射 work1/work2/work）；葡萄园 BuildWine（8 阶段）〔base:vineyard〕：挖坑 work1 → 等木板（walk 首帧静止）→ 种植 work2（动作：walk/work1/work2；core：未接入（#163 首版口径））；麦田 BuildField（4 阶段）〔base:farm〕：翻地/播种 work1（最多 11 次循环）（动作：walk/work1；core：未接入（#163 首版口径））；平整地基 BuildHouseArea（8+ 阶段）：逐格平整 work1；完成后才立建筑（动作：walk/work1；core：未接入（#163 首版口径）；core 无地基平整阶段）；建房 BuildHouse（5 阶段循环）：选点 → 走到位 walk → 转身 → 锤击 work×N → 换位循环，累计到完工（hbsWood→hbsStone→hbsDone）（动作：walk/work；core：build 任务可触发（builder-task.ts，constructing 阶段映射 work））；修房 BuildHouseRepair（5 阶段循环）：同建房循环：走到位 walk → 锤击 work×N → 换位，累计到修复（动作：walk/work；core：未接入（#163 首版口径））；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 基本对齐（#163 首版口径：build/road 两类任务） | 施工/修路共用 work/work1/work2（按进度与脚本映射）；core 目前仅 build/road 2 类（#163 首版口径）；core：builder-task.ts/road-task.ts：to_site/constructing 可触发；施工与修路按进度映射 work/work1/work2；麦田/葡萄园/平整/修房脚本列为后续表现迭代（#163 首版口径） |
| 石匠（`stonemason`） | civilian | `stonemason` | walk / walk_tool / work / eat / die | 采石 Mining/gsStoneCutter〔base:quarry〕：出屋 → 走到石头 walk → 采石 work×8 周期 → 带石回矿场 walk_tool → 进屋 → 采石场屋内 haWork1+haWork2×9+haWork5 → 产石料 → 休息（动作：walk/work/walk_tool；core：通用采集可触发（to_node/harvesting/to_warehouse）；采石场绑定/屋内加工未接入）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 基本对齐（#163 首版口径：通用资源点采集） | 采石 work×8 + 带石回矿场 walk_tool；采石场屋内加工 haWork1+haWork2×9+haWork5 由建筑叠加表现；core：gather-task.ts GATHER_GOODS_BY_ROLE.stonemason=[base:stone]；to_node/harvesting/to_warehouse 可触发；采石场屋内叠加为表现层（#163 首版口径） |
| 伐木工（`woodcutter`） | civilian | `woodcutter` | walk / walk_tool / walk_booty / walk_tool2 / work / eat / die | 砍树 gsWoodCutterCut〔base:woodcutter_hut〕：出屋 → 走到树 walk_booty → 砍 work×15 周期 → 等树倒（walk 首帧静止 10 tick）→ 带原木回 walk_tool2 → 进屋 → 产原木 → 休息（动作：walk/walk_booty/work/walk_tool2；core：core gather 可采 base:wood（映射 walk/work/walk_booty））；种树 gsWoodCutterPlant〔base:woodcutter_hut〕：走到点 walk_tool → 种 work×12 周期 → 空手回 walk → 进屋 → 无产出 → 休息（动作：walk_tool/work/walk；core：未接入（#163 首版口径））；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 基本对齐（#163 首版口径：通用资源点采集，不绑定采集建筑） | 砍树 work×15 / 种树 work×12；WalkBooty/WalkTool 去程、WalkTool2 带回原木；core：gather-task.ts GATHER_GOODS_BY_ROLE.woodcutter=[base:wood]；to_node/harvesting/to_warehouse 可触发；首版统一资源点模型（#163 首版口径），种树脚本与建筑绑定列后续 |
| 木匠（`carpenter`） | civilian | `indoorWorker` | walk / eat / die | 室内加工（不出门）〔base:sawmill、base:weapons_workshop、base:armory_workshop〕：待命 → 房屋 hstWork → 屋内加工序列（锯木厂 haWork1+haWork2×25+haWork5；武器工坊 haWork1+3×(haWork2+haWork3+haWork4)+haWork5；盔甲工坊 4×(haWork2+haWork3+haWork4)+haWork2×0.25）→ 扣输入/产出入库 → hstIdle → 休息（动作：walk/eat/die；core：生产可跑（通用配方）；职业到岗与屋内动画未接入（#163 首版口径））；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 首版口径已定（#163：室内职业由建筑配方 + haWork 叠加表现，不绑定个体工人） | 原版完全不出门，作业由锯木厂/武器工坊/盔甲工坊 haWork* 叠加表现；单位仅需 walk/eat/die；core：core production-system 按建筑配方生产；单位可经学堂训练并通过生产/建筑叠加表现作业；首版不模拟个体工人到岗与行走（#163 口径决策） |
| 农夫（`farmer`） | civilian | `farmer` | walk / walk_tool / walk_booty / walk_tool2 / walk_booty2 / work / work1 / work2 / eat / die | 收玉米 gsFarmerCorn〔base:farm〕：出屋 → 带镰刀走 walk_tool → 收割 work×6 → 扛玉米回 walk_booty → 进屋 → 产玉米（动作：walk_tool/work/walk_booty；core：to_node/harvesting/to_warehouse 可触发（#163 首版口径））；播玉米 gsFarmerSow〔base:farm〕：空手走 walk → 播 work1×10 → 空手回 walk → 进屋 → 无产出（动作：walk/work1；core：已接入：作物耗尽后 harvesting→sowing（SOW_TICKS，SOW_AMOUNT）→harvesting（#163 首版口径））；采葡萄 gsFarmerWine〔base:vineyard〕：带篮走 walk_tool2 → 摘 work2×5 → 背葡萄回 walk_booty2 → 进屋 → 葡萄园加工 haWork1+haWork2×11+haWork5 → 产酒（动作：walk_tool2/work2/walk_booty2；core：已接入：base:grapes 资源点通用 gather + vineyard base:wine_recipe（#163 首版口径））；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：采集 + 播种—收割周期 + 葡萄资源点） | 收玉米 work / 播玉米 work1 / 采葡萄 work2；旧 harvestGrapes 已移除；core：gather-task.ts GATHER_GOODS_BY_ROLE.farmer=[base:wheat, base:grapes]；阶段 to_node → harvesting ↔ sowing（作物耗尽后等待 SOW_TICKS 并补回 SOW_AMOUNT）→ to_warehouse；versus-01 含 base:grapes 资源点；葡萄→葡萄酒经 base:wine_recipe；采葡萄=work2，旧 harvestGrapes 已移除 |
| 面包师（`baker`） | civilian | `indoorWorker` | walk / eat / die | 磨坊加工〔base:mill〕：完全不出门；待命 → hstWork → 磨坊 haWork2×47（小麦→面粉）→ 扣输入/产出入库 → hstIdle（动作：walk/eat/die；core：通用配方可产面粉；面包师到岗与屋内动画未接入（#163 首版口径））；烤面包〔base:bakery〕：完全不出门；hstWork → 面包房 7×(haWork2+haWork3)（14 步）→ 扣输入/产出入库 → hstIdle（动作：walk/eat/die；core：同上）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 首版口径已定（#163：室内职业由建筑配方 + haWork 叠加表现，不绑定个体工人） | 原版完全不出门，作业由磨坊/面包房 haWork* 叠加表现；单位仅需 walk/eat/die；core：core production-system 按建筑配方生产；单位可经学堂训练并通过生产/建筑叠加表现作业；首版不模拟个体工人到岗与行走（#163 口径决策） |
| 饲养员（`animal_breeder`） | civilian | `indoorWorker` | walk / eat / die | 养猪场〔base:swine_farm〕：完全不出门；hstWork → 4×(haWork2+haWork3)+haWork2（9 步）→ 玉米×1→猪+生皮 → hstIdle（动作：walk/eat/die；core：通用配方/内容已登记；饲养员到岗与屋内动画未接入（#163 首版口径））；马厩〔base:stables〕：完全不出门；hstWork → haWork1..haWork5（5 步）→ 玉米×1→马 → hstIdle（动作：walk/eat/die；core：同上）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 首版口径已定（#163：室内职业由建筑配方 + haWork 叠加表现，不绑定个体工人） | 原版完全不出门，作业由养猪场/马厩 haWork* 叠加表现；单位仅需 walk/eat/die；core：core production-system 按建筑配方生产；单位可经学堂训练并通过生产/建筑叠加表现作业；首版不模拟个体工人到岗与行走（#163 口径决策） |
| 屠夫（`butcher`） | civilian | `indoorWorker` | walk / eat / die | 屠宰场〔base:butchery〕：完全不出门；hstWork → haWork1+6×(haWork2+haWork4+haWork3)（19 步）→ 猪×1→香肠 → hstIdle（动作：walk/eat/die；core：通用配方/内容已登记；屠夫到岗与屋内动画未接入（#163 首版口径））；制革坊〔base:tannery〕：完全不出门；hstWork → haWork1+haWork2×29（2 步）→ 生皮×1→皮革 → hstIdle（动作：walk/eat/die；core：同上）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 首版口径已定（#163：室内职业由建筑配方 + haWork 叠加表现，不绑定个体工人） | 原版完全不出门，作业由屠宰场/制革坊 haWork* 叠加表现；单位仅需 walk/eat/die；core：core production-system 按建筑配方生产；单位可经学堂训练并通过生产/建筑叠加表现作业；首版不模拟个体工人到岗与行走（#163 口径决策） |
| 渔夫（`fisherman`） | civilian | `fisherman` | walk / walk_tool / work / work1 / work2 / work_end / eat / die | 捕鱼 gsFisherCatch〔base:fisherman_hut〕：出屋 → 走到水边 walk → 抛线 work1（13 tick）→ 等鱼/钓鱼 work2×10 周期 → 收线 work（15 tick）→ WorkEnd 收尾 → 带鱼回 walk_tool → 进屋 → 产鱼 → 休息（动作：walk/work1/work2/work/work_end/walk_tool；core：to_node/harvesting/to_warehouse 可触发（#163 首版口径）；水域/抛线分阶段表现留样张）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 部分接入（#163：资源点采集已接入；抛线/等鱼/收线表现留样张） | WorkEnd 仅渔夫使用；work1 抛线 / work2 等鱼钓鱼 / work 收线；core：gather-task.ts GATHER_GOODS_BY_ROLE.fisherman=[base:fish]；阶段 to_node/harvesting/to_warehouse；versus-01 含渔场资源点；work/work1/work2/work_end 由表现层按采集阶段映射，首版不做独立水域模型 |
| 冶炼工（`metallurgist`） | civilian | `indoorWorker` | walk / eat / die | 炼金厂（金币）〔base:metallurgist_shop〕：完全不出门；hstWork → 4×(haWork2+haWork3+haWork4)+haWork2+haWork3×0.1（14 步）→ 金矿石×1+煤×1→金币×1 → hstIdle（动作：walk/eat/die；core：未接入；当前金币链走 mint（Q-20a=A，RS-03））；铁工坊〔base:iron_smithy〕：完全不出门；hstWork → 4×(haWork2+haWork3)+haWork2+haWork3×0.25（10 步）→ 铁矿石×1+煤×1→铁×1 → hstIdle（动作：walk/eat/die；core：未接入；当前走 smelter 兼容）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 首版口径已定（#163：室内职业由建筑配方 + haWork 叠加表现，不绑定个体工人） | 原版完全不出门，作业由炼金厂/铁工坊 haWork* 叠加表现；单位仅需 walk/eat/die；mint/smelter 兼容见 RS-03；core：core production-system 按建筑配方生产；单位可经学堂训练并通过生产/建筑叠加表现作业；首版不模拟个体工人到岗与行走（#163 口径决策） |
| 铁匠（`blacksmith`） | civilian | `indoorWorker` | walk / eat / die | 武器铁匠铺〔base:weapon_smithy〕：完全不出门；hstWork → haWork1+3×(haWork2+haWork3+haWork4)+haWork5（11 步）→ 铁×1+煤×1→长剑/长枪/弩（含 #178 新增 base:pike_recipe） → hstIdle（动作：walk/eat/die；core：未接入（#163 首版口径））；盔甲铁匠铺〔base:armor_smithy〕：完全不出门；hstWork → 4×(haWork2+haWork3+haWork4)+haWork2+haWork5（14 步）→ 铁×1+煤×1→铁盾/铁甲 → hstIdle（动作：walk/eat/die；core：未接入（#163 首版口径））；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 首版口径已定（#163：室内职业由建筑配方 + haWork 叠加表现，不绑定个体工人） | 原版完全不出门，作业由武器/盔甲铁匠铺 haWork* 叠加表现；单位仅需 walk/eat/die；兵营多兵种换装链已接入（#163）；core：core production-system 按建筑配方生产；单位可经学堂训练并通过生产/建筑叠加表现作业；首版不模拟个体工人到岗与行走（#163 口径决策） |
| 矿工（`miner`） | civilian | `miner` | walk / walk_tool / walk_booty / walk_booty2 / work / eat / die | 资源点采集（首版）：走到矿点 walk_tool → 采掘 work → 背矿回仓库 walk_booty2 → 入库 → 休息（动作：walk_tool/work/walk_booty2；core：已接入（gather-task.ts 通用资源点采集，#163/#162））；矿洞作业（不出建筑）〔base:gold_mine、base:iron_mine、base:coal_mine〕：待命 → 取工单 → 矿洞内房屋动作序列：金矿/铁矿 haWork1+haWork2×24+haWork5；煤矿 haWork1+haWork2×23+haWork5 → 消耗矿藏存量 → 产出对应矿石 → 休息（动作：walk/eat/die；core：首版使用 miner 资源点采集动作集；原版矿洞 indoorWorker 模型列为后续样张迭代（与 professionAudit 一致））；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 基本对齐（#163 首版口径：统一资源点采集） | 首版资源点采集动作集 miner（walk/walk_tool/walk_booty/walk_booty2/work/eat/die）；原版矿工不走出建筑，作业由金矿/铁矿/煤矿屋内 haWork* 叠加表现（indoorWorker walk/eat/die）列为后续样张迭代；core：gather-task.ts GATHER_GOODS_BY_ROLE.miner=[base:stone, base:gold_ore, base:iron_ore, base:coal]；to_node/harvesting/to_warehouse 可触发；分工种/矿洞表现列后续样张（#163 首版口径） |
| 新兵（`recruit`） | civilian | `recruit` | walk / eat / die | 学堂训练〔base:school〕：留在学堂内（不走出门）；训练进度由学堂房屋动作 haWork2..haWork5 累计 150 步推进；1 金币/人、队列 1+5（1 训练中 + 5 候补）（动作：walk/eat/die；core：训练入口/扣费/队列可触发（#163 首版口径））；兵营换装〔base:barracks〕：新兵 + 装备 → 对应军事兵种并走出兵营；具体换装/训练表现原版资料未定义（兵营动画为我方设计模板）（动作：walk/eat/die；core：training.ts 已支持 11 个军事兵种经 SET_BARRACKS_UNIT 选择训练（#163 首版口径）；训练中以队列倒计时表现）；瞭望塔投石〔base:watchtower〕：瞭望塔 hstWork + haWork2（露出新兵背影）→ 投射物从塔发出；单位 stay（walk 首帧）/walk，无独立投掷动作（动作：walk/eat/die；core：瞭望塔投石列为后续范围（#163 首版口径））；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 基本对齐（#163：训练队列倒计时表现换装） | 学堂训练/兵营换装/瞭望塔投石由建筑动画或投射物表现；单位仅 stay（walk 首帧）/walk/eat/die；core：school.ts 可训练 recruit；training.ts 消耗 recruit+装备进入 trainingQueue（TRAINING_TICKS 倒计时）后生成兵营选定的军事兵种；首版不逐 tick 模拟走向兵营/换装动作（#163 口径决策） |
| 民兵（`militia`） | military | `militaryMelee` | walk / walk_arm / work / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 攻击 work（近战/射箭，弓手射箭复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:militia；combatStatus/lastHitTick 可观察；近战统一公式；民兵（基础兵种）装备 base:weapon。）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；数据层已登记（#167）；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:militia 完成训练队列产出；近战统一公式；民兵（基础兵种）装备 base:weapon。；已编入小队由搬运工送粮（Q-25） |
| 斧兵（`axe_fighter`） | military | `militaryMelee` | walk / walk_arm / work / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 攻击 work（近战/射箭，弓手射箭复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:axe_fighter；combatStatus/lastHitTick 可观察；近战统一公式；手斧装备 base:handaxe。）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；数据层已登记（#167）；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:axe_fighter 完成训练队列产出；近战统一公式；手斧装备 base:handaxe。；已编入小队由搬运工送粮（Q-25） |
| 剑士（`sword_fighter`） | military | `militaryMelee` | walk / walk_arm / work / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 攻击 work（近战/射箭，弓手射箭复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:sword_fighter；combatStatus/lastHitTick 可观察；近战统一公式；长剑装备 base:longsword。）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；数据层已登记（#167）；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:sword_fighter 完成训练队列产出；近战统一公式；长剑装备 base:longsword。；已编入小队由搬运工送粮（Q-25） |
| 长弓手（`bowman`） | military | `militaryRanged` | walk / walk_arm / work / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 攻击 work（近战/射箭，弓手射箭复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:bowman；combatStatus/lastHitTick 可观察；远程兵种攻击无视目标阵型防御；长弓装备 base:longbow。）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；数据层已登记（#167）；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:bowman 完成训练队列产出；远程兵种攻击无视目标阵型防御；长弓装备 base:longbow。；已编入小队由搬运工送粮（Q-25） |
| 弩手（`crossbowman`） | military | `militaryCrossbow` | walk / walk_arm / work / spec / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 特殊射击/攻击 spec（基础攻击复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/spec/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:crossbowman；combatStatus/lastHitTick 可观察；远程兵种攻击无视目标阵型防御；弩装备 base:crossbow。）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；数据层已登记（#167）；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:crossbowman 完成训练队列产出；远程兵种攻击无视目标阵型防御；弩装备 base:crossbow。；已编入小队由搬运工送粮（Q-25） |
| 长矛兵（`lance_carrier`） | military | `militaryMelee` | walk / walk_arm / work / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 攻击 work（近战/射箭，弓手射箭复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:lance_carrier；combatStatus/lastHitTick 可观察；近战统一公式；长矛装备 base:lance。）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；数据层已登记（#167）；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:lance_carrier 完成训练队列产出；近战统一公式；长矛装备 base:lance。；已编入小队由搬运工送粮（Q-25） |
| 长枪兵（`pikeman`） | military | `militaryMelee` | walk / walk_arm / work / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 攻击 work（近战/射箭，弓手射箭复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:pikeman；combatStatus/lastHitTick 可观察；近战统一公式；长枪装备 base:pike。）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；数据层已登记（#167）；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:pikeman 完成训练队列产出；近战统一公式；长枪装备 base:pike。；已编入小队由搬运工送粮（Q-25） |
| 斥候（`scout`） | military | `militaryMelee` | walk / walk_arm / work / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 攻击 work（近战/射箭，弓手射箭复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:scout；combatStatus/lastHitTick 可观察；骑兵冲锋攻击 +1；侦察装备 base:horse。）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；坐骑/骑兵表现待样张校准；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:scout 完成训练队列产出；骑兵冲锋攻击 +1；侦察装备 base:horse。；已编入小队由搬运工送粮（Q-25） |
| 骑士（`knight`） | military | `militaryMelee` | walk / walk_arm / work / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 攻击 work（近战/射箭，弓手射箭复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:knight；combatStatus/lastHitTick 可观察；骑兵冲锋攻击 +1）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；坐骑/骑兵表现待样张校准；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:knight 完成训练队列产出；骑兵冲锋攻击 +1；已编入小队由搬运工送粮（Q-25） |
| 士兵（`soldier`） | compat | `militaryMelee` | walk / walk_arm / work / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 攻击 work（近战/射箭，弓手射箭复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:soldier；combatStatus/lastHitTick 可观察；近战统一公式）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；我方通用兵种，保留兼容（RS-01）；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:soldier 完成训练队列产出；近战统一公式；已编入小队由搬运工送粮（Q-25） |
| 通用弓手（`archer`） | compat | `militaryRanged` | walk / walk_arm / work / hit / rout / eat / die | 战斗与行军〔野外/编组（小队）〕：待命（walk 首帧静止）→ 行军 walk / 着甲 walk_arm → 攻击 work（近战/射箭，弓手射箭复用 work）→ 受击 hit（原创扩展）→ 溃退 rout（原创扩展）→ 死亡 die（倒地保持）→ 进食 eat（Q-24）（动作：walk/walk_arm/work/hit/rout/eat/die；core：核心已接入（#163 首版口径）：兵营可训练 base:archer；combatStatus/lastHitTick 可观察；远程攻击无视目标阵型防御）；用餐：GoEat 9 阶段：出屋 walk → 走到食堂 walk → 进食堂 → 找空位 → 吃面包 eat 29×4 tick → 吃香肠 → 喝葡萄酒 → 吃鱼（按面包/香肠/葡萄酒/鱼顺序，每次最多 2 份，饱食恢复到 90% 以上）→ 出食堂；GoHome：walk 回家；GoOutShowHungry：饥饿且食堂无粮/无位时出来示饿。Q-24 全部受控人形单位（含在训/士兵）；军队送粮按 Q-25 由搬运工送粮（已按 Q-25 核对：编入小队由搬运工送粮，未编组按平民规则（#163 首版口径）） | 已接入（#163：兵营 SET_BARRACKS_UNIT 可选训练；combatStatus/lastHitTick 可观察） | 着甲行军 walk_arm；攻击复用 work（弓手射箭用 work，弩手特殊射击用 spec）；hit/rout 为原创扩展；我方通用兵种，保留兼容（RS-01）；core：combat-system.ts 小队回合结算；formSquad/setSquadTarget/routSquad 维护 combatStatus（idle/engaged/routed）与 morale；resolveAttack 写入 lastHitTick；training.ts 经 SET_BARRACKS_UNIT 选择 base:archer 完成训练队列产出；远程攻击无视目标阵型防御；已编入小队由搬运工送粮（Q-25） |

**建筑作业与动画模型（buildingWorkModel，28 栋）**

> 步数规则：作业步数按序列公式复核：小数步数向上取整（ceil，如 4×(haWork2+haWork3)+haWork2+haWork3×0.25=9.25→10、4×(haWork2+haWork3+haWork4)+haWork2×0.25=12.25→13、4×(haWork2+haWork3+haWork4)+haWork2+haWork3×0.1=13.1→14）；单个 haWork×大整数（如 haWork2×47、haWork2×25）按 1 步长循环计；学堂训练按累计 150 步；兵营我方模板 haWork2×N 的步数为 N+2，N 待样张/P-4，workSteps=null（待定）。render-asset-plan.mjs 生成时逐栋校验 workSteps 与 workSequence 一致。

| 索引 | 原版/建筑名 | content ID | 来源 | 工人 | 运行态映射 | 建造阶段 | 屋内工作序列 | 子动作（步数） | 帧数（基底+工作+附加） | 附加动画叠加 | 偏离/备注 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 11 | Storehouse | `base:warehouse` | 原版基线 | 无工人 | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 无屋内工作动画（仓储/运输节点） | — | 6+0+5=11 | 旗；叠加行：`building-warehouse-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版 Storehouse；无工作动画/仓储运输节点 |
| 0 | Sawmill | `base:sawmill` | 原版基线 | 木匠（carpenter） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1+haWork2×25+haWork5（3 步） | haWork1+haWork2+haWork5（3 步） | 6+12+5=23 | 旗；叠加行：`building-sawmill-work` + `building-sawmill-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 22 | Mill | `base:mill` | 原版基线 | 面包师（baker） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork2×47（1 步长循环） | haWork2（1 步） | 6+4+5=15 | 旗；叠加行：`building-mill-work` + `building-mill-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 7 | Bakery | `base:bakery` | 原版基线 | 面包师（baker） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 7×(haWork2+haWork3)（14 步） | haWork2+haWork3（14 步） | 6+8+9=23 | 旗/烟；叠加行：`building-bakery-work` + `building-bakery-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| — | （我方设计：铸币厂） | `base:mint` | 我方设计 | 无工人绑定（我方设计） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 我方设计：haWork1 + 4×(haWork2+haWork3) + haWork5（占位模板，待样张校准） | haWork1+haWork2+haWork3+haWork5（10 步，我方模板） | 6+16+9=31 | 旗/烟；叠加行：`building-mint-work` + `building-mint-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 我方原创替代：原版无铸币厂（金币由 Metallurgist's 用金矿石+煤炼成）；按 Q-20a=A 保留并单列我方设计屋内动画模板；去留/切换见 releaseScope RS-03 |
| 9 | Woodcutter's | `base:woodcutter_hut` | 原版基线 | 伐木工（woodcutter） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 无屋内工作动画（外部作业由单位动作表现） | — | 6+0+5=11 | 旗；叠加行：`building-woodcutter-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 外部作业由单位动作表现，无屋内工作动画 |
| 8 | Farm | `base:farm` | 原版基线 | 农夫（farmer） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 无屋内工作动画（外部作业由单位动作表现） | — | 6+0+5=11 | 旗；叠加行：`building-farm-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 外部作业由单位动作表现，无屋内工作动画 |
| 14 | Quarry | `base:quarry` | 原版基线 | 石匠（stonemason） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1+haWork2×9+haWork5（3 步） | haWork1+haWork2+haWork5（3 步） | 6+12+5=23 | 旗；叠加行：`building-quarry-work` + `building-quarry-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 5 | Gold Mine | `base:gold_mine` | 原版基线 | 矿工（miner） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1+haWork2×24+haWork5（3 步） | haWork1+haWork2+haWork5（3 步） | 6+12+5=23 | 旗；叠加行：`building-gold-mine-work` + `building-gold-mine-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 13 | School House | `base:school` | 原版基线 | 无工人（训练队列） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork2..haWork5 累计 150 步训练进度 | haWork2+haWork3+haWork4+haWork5（150 步） | 6+16+5=27 | 旗；叠加行：`building-school-work` + `building-school-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| — | （我方设计：合并冶炼厂） | `base:smelter` | 我方设计 | 无工人绑定（我方设计） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 我方设计：haWork1 + 4×(haWork2+haWork3+haWork4) + haWork5（占位模板，待样张校准） | haWork1+haWork2+haWork3+haWork4+haWork5（14 步，我方模板） | 6+20+9=35 | 旗/烟；叠加行：`building-smelter-work` + `building-smelter-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 我方原创替代/兼容：合并 Iron Smithy/Weapon Smithy 等角色且无煤输入；屋内动画为我方设计模板；原版独立铁工坊/铁匠铺已在计划内 |
| 21 | Barracks | `base:barracks` | 原版基线 | 新兵/士兵 | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 我方设计：haWork1（整队/新兵入场）+ haWork2×N（换装训练）+ haWork5（完成出营）；N 待样张/P-4，占位模板待样张校准 | haWork1+haWork2+haWork5（N+2（待定）） | 6+12+5=23 | 旗；叠加行：`building-barracks-work` + `building-barracks-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版建筑，训练/换装动画原版未定义资料 → 我方设计模板（haWork1+haWork2×N+haWork5） |
| 27 | Inn | `base:canteen` | 原版基线 | 无工人（6 就餐位） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 无屋内工作动画（食堂无工作动画；Eat 是单位动作） | — | 6+0+9=15 | 旗/烟；叠加行：`building-canteen-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版 Inn（索引 27），内容 ID 为 base:canteen；无工作动画，Eat 是单位动作；6 个就餐位 |
| 1 | Iron Smithy | `base:iron_smithy` | 原版基线 | 冶炼工（metallurgist） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 4×(haWork2+haWork3)+haWork2+haWork3×0.25（10 步） | haWork2+haWork3（10 步） | 6+8+9=23 | 旗/烟；叠加行：`building-iron-smithy-work` + `building-iron-smithy-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 2 | Weapon Smithy | `base:weapon_smithy` | 原版基线 | 铁匠（blacksmith） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1+3×(haWork2+haWork3+haWork4)+haWork5（11 步） | haWork1+haWork2+haWork3+haWork4+haWork5（11 步） | 6+20+9=35 | 旗/烟；叠加行：`building-weapon-smithy-work` + `building-weapon-smithy-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 3 | Coal Mine | `base:coal_mine` | 原版基线 | 矿工（miner） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1+haWork2×23+haWork5（3 步） | haWork1+haWork2+haWork5（3 步） | 6+12+5=23 | 旗；叠加行：`building-coal-mine-work` + `building-coal-mine-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 4 | Iron Mine | `base:iron_mine` | 原版基线 | 矿工（miner） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1+haWork2×24+haWork5（3 步） | haWork1+haWork2+haWork5（3 步） | 6+12+5=23 | 旗；叠加行：`building-iron-mine-work` + `building-iron-mine-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 6 | Fisherman's Hut | `base:fisherman_hut` | 原版基线 | 渔夫（fisherman） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 无屋内工作动画（外部作业由单位动作表现） | — | 6+0+5=11 | 旗；叠加行：`building-fisherman-hut-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 外部作业由单位动作表现，无屋内工作动画 |
| 10 | Armor Smithy | `base:armor_smithy` | 原版基线 | 铁匠（blacksmith） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 4×(haWork2+haWork3+haWork4)+haWork2+haWork5（14 步） | haWork2+haWork3+haWork4+haWork5（14 步） | 6+16+9=31 | 旗/烟；叠加行：`building-armor-smithy-work` + `building-armor-smithy-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 12 | Stables | `base:stables` | 原版基线 | 饲养员（animal_breeder） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1..haWork5（5 步） | haWork1+haWork2+haWork3+haWork4+haWork5（5 步） | 6+20+5=31 | 旗；叠加行：`building-stables-work` + `building-stables-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 15 | Metallurgist's | `base:metallurgist_shop` | 原版基线 | 冶炼工（metallurgist） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 4×(haWork2+haWork3+haWork4)+haWork2+haWork3×0.1（14 步） | haWork2+haWork3+haWork4（14 步） | 6+12+9=27 | 旗/烟；叠加行：`building-metallurgist-shop-work` + `building-metallurgist-shop-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 16 | Swine farm | `base:swine_farm` | 原版基线 | 饲养员（animal_breeder） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 4×(haWork2+haWork3)+haWork2（9 步） | haWork2+haWork3（9 步） | 6+8+5=19 | 旗；叠加行：`building-swine-farm-work` + `building-swine-farm-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 17 | Watch Tower | `base:watchtower` | 原版基线 | 新兵（recruit） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork2（露出新兵背影，投射物表现投石） | haWork2（1 步） | 6+4+5=15 | 旗；叠加行：`building-watchtower-work` + `building-watchtower-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 19 | Weapons Workshop | `base:weapons_workshop` | 原版基线 | 木匠（carpenter） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1+3×(haWork2+haWork3+haWork4)+haWork5（11 步） | haWork1+haWork2+haWork3+haWork4+haWork5（11 步） | 6+20+5=31 | 旗；叠加行：`building-weapons-workshop-work` + `building-weapons-workshop-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 20 | Armory Workshop | `base:armory_workshop` | 原版基线 | 木匠（carpenter） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | 4×(haWork2+haWork3+haWork4)+haWork2×0.25（13 步） | haWork2+haWork3+haWork4（13 步） | 6+12+5=23 | 旗；叠加行：`building-armory-workshop-work` + `building-armory-workshop-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 24 | Butcher's | `base:butchery` | 原版基线 | 屠夫（butcher） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1+6×(haWork2+haWork4+haWork3)（19 步） | haWork1+haWork2+haWork3+haWork4（19 步） | 6+16+9=31 | 旗/烟；叠加行：`building-butchery-work` + `building-butchery-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 25 | Tannery | `base:tannery` | 原版基线 | 屠夫（butcher） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1+haWork2×29（2 步） | haWork1+haWork2（2 步） | 6+8+5=19 | 旗；叠加行：`building-tannery-work` + `building-tannery-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |
| 28 | Vineyard | `base:vineyard` | 原版基线 | 农夫（farmer） | hstEmpty（无工人/空置） / hstIdle（有工人待命） / hstWork（作业中）+ ha* 叠加 | hbsNoGlyph（规划/地基）→ hbsWood（木架）→ hbsStone（石料）→ hbsDone（完工） | haWork1+haWork2×11+haWork5（3 步） | haWork1+haWork2+haWork5（3 步） | 6+12+5=23 | 旗；叠加行：`building-vineyard-work` + `building-vineyard-fx`（haFire/damaged 经 #164 列为后续范围、不计首版帧） | 原版同名 |

建筑族帧数构成：基底 28 行（每栋 6 贴图态，512×512）168 帧 + 屋内工作叠加 23 行（256×256）292 帧 + 附加叠加（旗/烟）28 行（256×256）176 帧 = 合计 636 帧；damaged（28 帧）与 haFire（28×8=224 帧）经 #164 决定列为后续范围、首版不产出、不计入首版帧数。

**优先级分期**

| 优先级 | 分期 | 说明 |
| --- | --- | --- |
| P0 | 首批样张 | 1 栋建筑全状态（仓库 6 基础贴图态 + 旗叠加 5 帧；damaged/haFire 经 #164 决定为后续范围、首版不计帧）、道路自动拼接全集（含施工中）、搬运工与建筑工（按 v2.1 动作集 30/32 帧每方向）、5 个货物图标、菜单与文字样式；评审通过后进入量产 |
| P1 | 首版量产 | 其余首版内容主键资产与 UI 图标（含屋内工作/附加叠加层、其他职业与建筑） |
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
| 世界 | 地形与道路 | 17 | 91 | 17.9 MB | 2 | 4.5 MB |
| 世界 | 建筑 | 79 | 636 | 478.5 MB | 36 | 119.6 MB |
| 世界 | 人物 | 25 | 5856 | 1200.0 MB | 89 | 300.0 MB |
| 世界 | 货物 | 30 | 60 | 3.8 MB | 1 | 960.0 KB |
| 界面 | 图标 | 81 | 81 | 3.0 MB | 1 | 756.0 KB |
| 界面 | 字体与文字样式 | 4 | 0 | 0 B | 0 | 0 B |
| 合计 | 全部资产族 | 236 | 6724 | 1703.1 MB | 129 | 425.8 MB |

**按优先级**

| 优先级 | 分期 | 条目数 | 输出帧数 | 说明 |
| --- | --- | --- | --- | --- |
| P0 | 首批样张 | 15 | 565 | 1 栋建筑全状态（仓库 6 基础贴图态 + 旗叠加 5 帧；damaged/haFire 经 #164 决定为后续范围、首版不计帧）、道路自动拼接全集（含施工中）、搬运工与建筑工（按 v2.1 动作集 30/32 帧每方向）、5 个货物图标、菜单与文字样式；评审通过后进入量产 |
| P1 | 首版量产 | 220 | 6155 | 其余首版内容主键资产与 UI 图标（含屋内工作/附加叠加层、其他职业与建筑） |
| P2 | 后续 | 1 | 4 | 可选环境氛围与后续变体；不阻塞首版 |

**按制作阶段**

| 制作阶段 | 条目数 | 输出帧数 | 说明 |
| --- | --- | --- | --- |
| 计划 | 234 | 6724 | 本表全部为纯计划条目（文件尚未产出，不登记 assets.json） |
| 占位 | 0 | 0 | 本表暂无 |
| 样张 | 0 | 0 | 本表暂无 |
| 正式 | 0 | 0 | 本表暂无 |
| 归档 | 0 | 0 | 本表暂无 |

**按状态**

| 状态 | 条目数 | 输出帧数 |
| --- | --- | --- |
| 计划 | 231 | 6720 |
| 待样张校准（可选） | 1 | 4 |
| 已落地（Issue #166：自托管 woff2 + OFL 1.1 登记） | 2 | 0 |
| 待样张校准 | 2 | 0 |

## 5. 单帧尺寸、图集与显存粗算

- **单帧尺寸基线（由计划行 frameSize 动态汇总）**：地形与道路 256×128、256×256、512×512（地形基准 128×64 px/格、2× 源尺寸 256×128）；建筑基底 1024×1024、512×512、640×640、768×768、896×896；建筑叠加层（屋内工作/旗/烟）256×256；角色 192×256、256×384；货物 128×128（世界精灵与 UI 图标同尺寸，双输出）；图标 128×128、64×64；字体与文字样式非逐帧资产（帧数 0）。像素/格与建筑、角色画布基线已由 M8-02-0 灰盒（#193）标定，其余明细与风格样张仍待样张校准。

**公式**

- 总帧数 = 变体轴取值数乘积 × 每方向帧数 × 方向数 × 输出数
- 单帧像素 = width × height
- 原始显存（B）= Σ(输出帧数 × 单帧像素 × 4)
- 图集页数（按族分包）= Σ_族 ceil(族输出帧像素 / (pageWidth × pageHeight × fillRatio))（各族页数向上取整后求和，§4 分项之和等于合计）
- 压缩显存粗算（B）= Σ(输出帧数 × 单帧像素 × 1)

**假设**

- 图集单页 2048×2048（85% 填充率），按族分包；单页尺寸与格式按 Q-15b=A 留 M8-01 锁定；此处以 2048×2048、85% 填充率粗算；图集按族分包组织。
- 显存口径：原始 RGBA8 无压缩按 4 B/px；压缩粗算按 1 B/px；压缩按 Basis/KTX2 约 1 B/px 粗算，实际压缩比与 GPU 格式待 M8-01 实测锁定。
- 标签页显存预算 512.0 MB（536,870,912 B）；1 MB = 1,048,576 B。
- 结果：全部 236 条、6724 输出帧；原始 RGBA 显存约 1703.1 MB（精确 1785806848 B），已超 512.0 MB 标签页预算；压缩粗算约 425.8 MB（精确 446451712 B）；图集页数合计 129 页（按族分包向上取整求和，各族分项之和见 §4）。角色动画占原始显存约 70.5%。结论：2× 无压缩不可行，M8-01 需采用 2× + Basis/KTX2 压缩 + 按族分包懒加载，具体格式与压缩比在 M8-01 实测锁定。

## 6. P0 首批样张完整明细

范围（由 P0 资产行动态推导）：共 15 行 / 565 帧：地形与道路 3 行（48 帧）、建筑 2 行（11 帧）、人物 2 行（496 帧）、货物 5 行（10 帧）、字体与文字样式 3 行（0 帧）。锚点/挂点/单帧尺寸以行内状态为准（「已校准（#193）」为 M8-02-0 灰盒标定；「待校准」为仍待样张校准）。

| 资产 ID | 族 | content ID | 变体轴与动作明细 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点与挂点（状态见行） | 输出 | 帧数合计 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `road-complete` | 地形与道路 | — | mask×16（0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15） | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 已校准（#205） | world-sprite | 16 | 计划 | 计划 |
| `road-constructing` | 地形与道路 | — | mask×16（0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15） | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 已校准（#205） | world-sprite | 16 | 计划 | 计划 |
| `road-planned` | 地形与道路 | — | mask×16（0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15） | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 已校准（#205） | world-sprite | 16 | 计划 | 计划 |
| `building-warehouse` | 建筑 | `base:warehouse` | state×6（foundation/waiting_materials/constructing_wood/constructing_stone/complete/stalled） | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202）；挂点：entrance 入口（content entranceOffset 逻辑入口格共享边中点；KMR doorCell 参考） (0.25,0.75) 已校准（#202）；sign 状态/队伍标识挂点（屋脊顶点上方 18px） (0.5,0.1219) 已校准（#202） | world-sprite | 6 | 计划 | 计划 |
| `building-warehouse-fx` | 建筑 | `base:warehouse` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `unit-carrier` | 人物 | `base:carrier` | 动作集 carrier（walk×6/walk_booty×4/walk_booty2×4/load×4/unload×4/eat×4/die×4） | 30 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204）；挂点：carry 背负/手持挂点（肩背高度 0.72 世界单位） (0.5,0.481) 已校准（#204）；head 头顶（状态标识） (0.5,0.1875) 已校准（#204） | world-sprite | 240 | 计划 | 计划；待确认：货物叠加替代 6 类全身搬运（F-20） |
| `unit-builder` | 人物 | `base:builder` | 动作集 builder（walk×6/work×6/work1×6/work2×6/eat×4/die×4） | 32 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204）；挂点：carry 背负/手持挂点（肩背高度 0.72 世界单位） (0.5,0.481) 已校准（#204）；head 头顶（状态标识） (0.5,0.1875) 已校准（#204） | world-sprite | 256 | 计划 | 计划 |
| `good-wood` | 货物 | `base:wood` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | 计划 | 计划 |
| `good-stone` | 货物 | `base:stone` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | 计划 | 计划 |
| `good-plank` | 货物 | `base:plank` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | 计划 | 计划 |
| `good-wheat` | 货物 | `base:wheat` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | 计划 | 计划 |
| `good-bread` | 货物 | `base:bread` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | 计划 | 计划 |
| `font-noto-serif-sc` | 字体与文字样式 | — | weight×4（regular-400/medium-600/bold-700/black-900） | — | — | — | — | font-file | 0 | 已落地 | 已落地（Issue #166：自托管 woff2 + OFL 1.1 登记）；待样张校准 |
| `font-noto-sans-sc` | 字体与文字样式 | — | weight×4（regular-400/medium-600/bold-700/black-900） | — | — | — | — | font-file | 0 | 已落地 | 已落地（Issue #166：自托管 woff2 + OFL 1.1 登记）；待样张校准 |
| `text-style-menu` | 字体与文字样式 | — | role×4（menu-title/menu-item/button/caption） | — | — | — | — | style-spec | 0 | 计划 | 待样张校准；待样张校准 |

## 7. 全量计划表（骨架与估算）

### 地形与道路（terrain-road，17 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（状态见行） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `terrain-grass` | 地形瓦片：草地 | 地形与道路 | `base:grass` | variation×4 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 已校准（#205） | world-sprite | 4 | P1 | 计划 | 计划 |
| `terrain-rock` | 地形瓦片：石地 | 地形与道路 | `base:rock` | variation×2 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 已校准（#205） | world-sprite | 2 | P1 | 计划 | 计划 |
| `terrain-water` | 地形瓦片：水域 | 地形与道路 | `base:water` | 逐帧动画×4 | 4 | 1 | 256×128 | 菱形中心 (0.5,0.5) 已校准（#205） | world-sprite | 4 | P1 | 计划 | 计划 |
| `terrain-forest` | 地形瓦片：林地 | 地形与道路 | `base:forest` | variation×2 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 已校准（#205） | world-sprite | 2 | P1 | 计划 | 计划 |
| `resource-wood` | 资源点精灵：木材 | 地形与道路 | `base:wood` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 已校准（#206） | world-sprite | 3 | P1 | 计划 | 计划 |
| `resource-wheat` | 资源点精灵：小麦 | 地形与道路 | `base:wheat` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 已校准（#206） | world-sprite | 3 | P1 | 计划 | 计划 |
| `resource-stone` | 资源点精灵：石料 | 地形与道路 | `base:stone` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 已校准（#206） | world-sprite | 3 | P1 | 计划 | 计划 |
| `resource-gold-ore` | 资源点精灵：金矿石 | 地形与道路 | `base:gold_ore` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 已校准（#206） | world-sprite | 3 | P1 | 计划 | 计划 |
| `resource-iron-ore` | 资源点精灵：铁矿石 | 地形与道路 | `base:iron_ore` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 已校准（#206） | world-sprite | 3 | P1 | 计划 | 计划 |
| `resource-coal` | 资源点精灵：煤 | 地形与道路 | `base:coal` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 已校准（#206） | world-sprite | 3 | P1 | 计划 | 计划 |
| `resource-grapes` | 资源点精灵：葡萄 | 地形与道路 | `base:grapes` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 已校准（#206） | world-sprite | 3 | P1 | 计划 | 计划 |
| `resource-fish` | 资源点精灵：鱼 | 地形与道路 | `base:fish` | state×3 | 1 | 1 | 256×256 | 底部居中（资源点落点） (0.5,0.9) 已校准（#206） | world-sprite | 3 | P1 | 计划 | 计划 |
| `fog-overlay` | 战争迷雾遮罩（未探索/已探索/可见） | 地形与道路 | — | state×3 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 3 | P1 | 计划 | 计划；待样张校准 |
| `road-complete` | 道路（完工）自动拼接 | 地形与道路 | — | mask×16 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 已校准（#205） | world-sprite | 16 | P0 | 计划 | 计划 |
| `road-constructing` | 道路（施工中）自动拼接 | 地形与道路 | — | mask×16 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 已校准（#205） | world-sprite | 16 | P0 | 计划 | 计划 |
| `road-planned` | 道路（规划）自动拼接 | 地形与道路 | — | mask×16 | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 已校准（#205） | world-sprite | 16 | P0 | 计划 | 计划 |
| `env-cloud-shadow` | 环境氛围：云影（可选） | 地形与道路 | — | 逐帧动画×4 | 4 | 1 | 512×512 | 中心 (0.5,0.5) 待校准 | world-sprite | 4 | P2 | 计划 | 待样张校准（可选）；待样张校准 |

### 建筑（buildings，79 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（状态见行） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `building-warehouse` | 建筑：仓库 | 建筑 | `base:warehouse` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P0 | 计划 | 计划 |
| `building-warehouse-fx` | 建筑叠加动画：仓库旗 | 建筑 | `base:warehouse` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P0 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-sawmill` | 建筑：锯木厂 | 建筑 | `base:sawmill` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-sawmill-work` | 建筑叠加动画：锯木厂屋内工作（haWork1/haWork2/haWork5） | 建筑 | `base:sawmill` | 动作（haWork1×4/haWork2×4/haWork5×4） | 12 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 12 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-sawmill-fx` | 建筑叠加动画：锯木厂旗 | 建筑 | `base:sawmill` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-mill` | 建筑：磨坊 | 建筑 | `base:mill` | state×6 | 1 | 1 | 640×640 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-mill-work` | 建筑叠加动画：磨坊屋内工作（haWork2） | 建筑 | `base:mill` | 动作（haWork2×4） | 4 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 4 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-mill-fx` | 建筑叠加动画：磨坊旗 | 建筑 | `base:mill` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-bakery` | 建筑：面包房 | 建筑 | `base:bakery` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-bakery-work` | 建筑叠加动画：面包房屋内工作（haWork2/haWork3） | 建筑 | `base:bakery` | 动作（haWork2×4/haWork3×4） | 8 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 8 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-bakery-fx` | 建筑叠加动画：面包房旗/烟 | 建筑 | `base:bakery` | 动作（haFlagpole×1/haFlag×4/haSmoke×4） | 9 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 9 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-mint` | 建筑：铸币厂 | 建筑 | `base:mint` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划；待确认：我方原创替代（Q-20a=A 保留；切换原版链需 ADR/P-4，F-03） |
| `building-mint-work` | 建筑叠加动画：铸币厂屋内工作（haWork1/haWork2/haWork3/haWork5） | 建筑 | `base:mint` | 动作（haWork1×4/haWork2×4/haWork3×4/haWork5×4） | 16 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 16 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-mint-fx` | 建筑叠加动画：铸币厂旗/烟 | 建筑 | `base:mint` | 动作（haFlagpole×1/haFlag×4/haSmoke×4） | 9 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 9 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-woodcutter` | 建筑：伐木屋 | 建筑 | `base:woodcutter_hut` | state×6 | 1 | 1 | 640×640 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-woodcutter-fx` | 建筑叠加动画：伐木屋旗 | 建筑 | `base:woodcutter_hut` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-farm` | 建筑：农舍 | 建筑 | `base:farm` | state×6 | 1 | 1 | 896×896 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-farm-fx` | 建筑叠加动画：农舍旗 | 建筑 | `base:farm` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-quarry` | 建筑：采石场 | 建筑 | `base:quarry` | state×6 | 1 | 1 | 640×640 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-quarry-work` | 建筑叠加动画：采石场屋内工作（haWork1/haWork2/haWork5） | 建筑 | `base:quarry` | 动作（haWork1×4/haWork2×4/haWork5×4） | 12 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 12 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-quarry-fx` | 建筑叠加动画：采石场旗 | 建筑 | `base:quarry` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-gold-mine` | 建筑：金矿 | 建筑 | `base:gold_mine` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-gold-mine-work` | 建筑叠加动画：金矿屋内工作（haWork1/haWork2/haWork5） | 建筑 | `base:gold_mine` | 动作（haWork1×4/haWork2×4/haWork5×4） | 12 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 12 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-gold-mine-fx` | 建筑叠加动画：金矿旗 | 建筑 | `base:gold_mine` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-school` | 建筑：学堂 | 建筑 | `base:school` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-school-work` | 建筑叠加动画：学堂屋内工作（haWork2/haWork3/haWork4/haWork5） | 建筑 | `base:school` | 动作（haWork2×4/haWork3×4/haWork4×4/haWork5×4） | 16 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 16 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-school-fx` | 建筑叠加动画：学堂旗 | 建筑 | `base:school` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-smelter` | 建筑：冶炼厂 | 建筑 | `base:smelter` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划；待确认：我方原创替代（Q-20a=A 保留；切换原版链需 ADR/P-4，F-03） |
| `building-smelter-work` | 建筑叠加动画：冶炼厂屋内工作（haWork1/haWork2/haWork3/haWork4/haWork5） | 建筑 | `base:smelter` | 动作（haWork1×4/haWork2×4/haWork3×4/haWork4×4/haWork5×4） | 20 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 20 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-smelter-fx` | 建筑叠加动画：冶炼厂旗/烟 | 建筑 | `base:smelter` | 动作（haFlagpole×1/haFlag×4/haSmoke×4） | 9 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 9 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-barracks` | 建筑：兵营 | 建筑 | `base:barracks` | state×6 | 1 | 1 | 1024×1024 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-barracks-work` | 建筑叠加动画：兵营屋内工作（haWork1/haWork2/haWork5） | 建筑 | `base:barracks` | 动作（haWork1×4/haWork2×4/haWork5×4） | 12 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 12 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-barracks-fx` | 建筑叠加动画：兵营旗 | 建筑 | `base:barracks` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-canteen` | 建筑：食堂 | 建筑 | `base:canteen` | state×6 | 1 | 1 | 896×896 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-canteen-fx` | 建筑叠加动画：食堂旗/烟 | 建筑 | `base:canteen` | 动作（haFlagpole×1/haFlag×4/haSmoke×4） | 9 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 9 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-iron-smithy` | 建筑：炼铁坊 | 建筑 | `base:iron_smithy` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-iron-smithy-work` | 建筑叠加动画：炼铁坊屋内工作（haWork2/haWork3） | 建筑 | `base:iron_smithy` | 动作（haWork2×4/haWork3×4） | 8 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 8 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-iron-smithy-fx` | 建筑叠加动画：炼铁坊旗/烟 | 建筑 | `base:iron_smithy` | 动作（haFlagpole×1/haFlag×4/haSmoke×4） | 9 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 9 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-weapon-smithy` | 建筑：武器铁匠铺 | 建筑 | `base:weapon_smithy` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-weapon-smithy-work` | 建筑叠加动画：武器铁匠铺屋内工作（haWork1/haWork2/haWork3/haWork4/haWork5） | 建筑 | `base:weapon_smithy` | 动作（haWork1×4/haWork2×4/haWork3×4/haWork4×4/haWork5×4） | 20 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 20 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-weapon-smithy-fx` | 建筑叠加动画：武器铁匠铺旗/烟 | 建筑 | `base:weapon_smithy` | 动作（haFlagpole×1/haFlag×4/haSmoke×4） | 9 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 9 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-coal-mine` | 建筑：煤矿 | 建筑 | `base:coal_mine` | state×6 | 1 | 1 | 640×640 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-coal-mine-work` | 建筑叠加动画：煤矿屋内工作（haWork1/haWork2/haWork5） | 建筑 | `base:coal_mine` | 动作（haWork1×4/haWork2×4/haWork5×4） | 12 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 12 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-coal-mine-fx` | 建筑叠加动画：煤矿旗 | 建筑 | `base:coal_mine` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-iron-mine` | 建筑：铁矿 | 建筑 | `base:iron_mine` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-iron-mine-work` | 建筑叠加动画：铁矿屋内工作（haWork1/haWork2/haWork5） | 建筑 | `base:iron_mine` | 动作（haWork1×4/haWork2×4/haWork5×4） | 12 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 12 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-iron-mine-fx` | 建筑叠加动画：铁矿旗 | 建筑 | `base:iron_mine` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-fisherman-hut` | 建筑：渔夫小屋 | 建筑 | `base:fisherman_hut` | state×6 | 1 | 1 | 640×640 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-fisherman-hut-fx` | 建筑叠加动画：渔夫小屋旗 | 建筑 | `base:fisherman_hut` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-armor-smithy` | 建筑：盔甲铁匠铺 | 建筑 | `base:armor_smithy` | state×6 | 1 | 1 | 896×896 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-armor-smithy-work` | 建筑叠加动画：盔甲铁匠铺屋内工作（haWork2/haWork3/haWork4/haWork5） | 建筑 | `base:armor_smithy` | 动作（haWork2×4/haWork3×4/haWork4×4/haWork5×4） | 16 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 16 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-armor-smithy-fx` | 建筑叠加动画：盔甲铁匠铺旗/烟 | 建筑 | `base:armor_smithy` | 动作（haFlagpole×1/haFlag×4/haSmoke×4） | 9 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 9 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-stables` | 建筑：马厩 | 建筑 | `base:stables` | state×6 | 1 | 1 | 896×896 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-stables-work` | 建筑叠加动画：马厩屋内工作（haWork1/haWork2/haWork3/haWork4/haWork5） | 建筑 | `base:stables` | 动作（haWork1×4/haWork2×4/haWork3×4/haWork4×4/haWork5×4） | 20 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 20 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-stables-fx` | 建筑叠加动画：马厩旗 | 建筑 | `base:stables` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-metallurgist-shop` | 建筑：炼金厂 | 建筑 | `base:metallurgist_shop` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-metallurgist-shop-work` | 建筑叠加动画：炼金厂屋内工作（haWork2/haWork3/haWork4） | 建筑 | `base:metallurgist_shop` | 动作（haWork2×4/haWork3×4/haWork4×4） | 12 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 12 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-metallurgist-shop-fx` | 建筑叠加动画：炼金厂旗/烟 | 建筑 | `base:metallurgist_shop` | 动作（haFlagpole×1/haFlag×4/haSmoke×4） | 9 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 9 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-swine-farm` | 建筑：养猪场 | 建筑 | `base:swine_farm` | state×6 | 1 | 1 | 896×896 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-swine-farm-work` | 建筑叠加动画：养猪场屋内工作（haWork2/haWork3） | 建筑 | `base:swine_farm` | 动作（haWork2×4/haWork3×4） | 8 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 8 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-swine-farm-fx` | 建筑叠加动画：养猪场旗 | 建筑 | `base:swine_farm` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-watchtower` | 建筑：瞭望塔 | 建筑 | `base:watchtower` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-watchtower-work` | 建筑叠加动画：瞭望塔屋内工作（haWork2） | 建筑 | `base:watchtower` | 动作（haWork2×4） | 4 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 4 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-watchtower-fx` | 建筑叠加动画：瞭望塔旗 | 建筑 | `base:watchtower` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-weapons-workshop` | 建筑：武器工坊 | 建筑 | `base:weapons_workshop` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-weapons-workshop-work` | 建筑叠加动画：武器工坊屋内工作（haWork1/haWork2/haWork3/haWork4/haWork5） | 建筑 | `base:weapons_workshop` | 动作（haWork1×4/haWork2×4/haWork3×4/haWork4×4/haWork5×4） | 20 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 20 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-weapons-workshop-fx` | 建筑叠加动画：武器工坊旗 | 建筑 | `base:weapons_workshop` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-armory-workshop` | 建筑：盔甲工坊 | 建筑 | `base:armory_workshop` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-armory-workshop-work` | 建筑叠加动画：盔甲工坊屋内工作（haWork2/haWork3/haWork4） | 建筑 | `base:armory_workshop` | 动作（haWork2×4/haWork3×4/haWork4×4） | 12 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 12 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-armory-workshop-fx` | 建筑叠加动画：盔甲工坊旗 | 建筑 | `base:armory_workshop` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-butchery` | 建筑：屠宰场 | 建筑 | `base:butchery` | state×6 | 1 | 1 | 768×768 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-butchery-work` | 建筑叠加动画：屠宰场屋内工作（haWork1/haWork2/haWork3/haWork4） | 建筑 | `base:butchery` | 动作（haWork1×4/haWork2×4/haWork3×4/haWork4×4） | 16 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 16 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-butchery-fx` | 建筑叠加动画：屠宰场旗/烟 | 建筑 | `base:butchery` | 动作（haFlagpole×1/haFlag×4/haSmoke×4） | 9 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 9 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-tannery` | 建筑：制革坊 | 建筑 | `base:tannery` | state×6 | 1 | 1 | 640×640 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-tannery-work` | 建筑叠加动画：制革坊屋内工作（haWork1/haWork2） | 建筑 | `base:tannery` | 动作（haWork1×4/haWork2×4） | 8 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 8 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-tannery-fx` | 建筑叠加动画：制革坊旗 | 建筑 | `base:tannery` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-vineyard` | 建筑：葡萄园 | 建筑 | `base:vineyard` | state×6 | 1 | 1 | 640×640 | 占地底部中心 (0.5,0.875) 已校准（#202） | world-sprite | 6 | P1 | 计划 | 计划 |
| `building-vineyard-work` | 建筑叠加动画：葡萄园屋内工作（haWork1/haWork2/haWork5） | 建筑 | `base:vineyard` | 动作（haWork1×4/haWork2×4/haWork5×4） | 12 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 12 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |
| `building-vineyard-fx` | 建筑叠加动画：葡萄园旗 | 建筑 | `base:vineyard` | 动作（haFlagpole×1/haFlag×4） | 5 | 1 | 256×256 | 叠加层中心（覆盖建筑画布） (0.5,0.5) 待校准 | world-sprite | 5 | P1 | 计划 | 计划；待样张校准；待确认：叠加层帧尺寸/帧数为本计划估算（F-19） |

### 人物（characters，25 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（状态见行） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `unit-carrier` | 角色：搬运工 | 人物 | `base:carrier` | 动作集 carrier（walk×6/walk_booty×4/walk_booty2×4/load×4/unload×4/eat×4/die×4） | 30 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 240 | P0 | 计划 | 计划；待确认：货物叠加替代 6 类全身搬运（F-20） |
| `unit-builder` | 角色：建筑工 | 人物 | `base:builder` | 动作集 builder（walk×6/work×6/work1×6/work2×6/eat×4/die×4） | 32 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 256 | P0 | 计划 | 计划 |
| `unit-woodcutter` | 角色：伐木工 | 人物 | `base:woodcutter` | 动作集 woodcutter（walk×6/walk_tool×6/walk_booty×4/walk_tool2×6/work×6/eat×4/die×4） | 36 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 288 | P1 | 计划 | 计划 |
| `unit-farmer` | 角色：农夫 | 人物 | `base:farmer` | 动作集 farmer（walk×6/walk_tool×6/walk_booty×4/walk_tool2×6/walk_booty2×4/work×6/work1×6/work2×6/eat×4/die×4） | 52 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 416 | P1 | 计划 | 计划 |
| `unit-miner` | 角色：矿工 | 人物 | `base:miner` | 动作集 miner（walk×6/walk_tool×6/walk_booty×4/walk_booty2×4/work×6/eat×4/die×4） | 34 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |
| `unit-soldier` | 角色：士兵 | 人物 | `base:soldier` | 动作集 militaryMelee（walk×6/walk_arm×6/work×6/hit×4/rout×4/eat×4/die×4） | 34 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |
| `unit-archer` | 角色：通用弓手 | 人物 | `base:archer` | 动作集 militaryRanged（walk×6/walk_arm×6/work×6/hit×4/rout×4/eat×4/die×4） | 34 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |
| `unit-knight` | 角色：骑士 | 人物 | `base:knight` | 动作集 militaryMelee（walk×6/walk_arm×6/work×6/hit×4/rout×4/eat×4/die×4） | 34 | 8 | 256×384 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |
| `unit-recruit` | 角色：新兵 | 人物 | `base:recruit` | 动作集 recruit（walk×6/eat×4/die×4） | 14 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 112 | P1 | 计划 | 计划 |
| `unit-stonemason` | 角色：石匠 | 人物 | `base:stonemason` | 动作集 stonemason（walk×6/walk_tool×6/work×6/eat×4/die×4） | 26 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 208 | P1 | 计划 | 计划 |
| `unit-carpenter` | 角色：木匠 | 人物 | `base:carpenter` | 动作集 indoorWorker（walk×6/eat×4/die×4） | 14 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 112 | P1 | 计划 | 计划 |
| `unit-baker` | 角色：面包师 | 人物 | `base:baker` | 动作集 indoorWorker（walk×6/eat×4/die×4） | 14 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 112 | P1 | 计划 | 计划 |
| `unit-animal-breeder` | 角色：饲养员 | 人物 | `base:animal_breeder` | 动作集 indoorWorker（walk×6/eat×4/die×4） | 14 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 112 | P1 | 计划 | 计划 |
| `unit-butcher` | 角色：屠夫 | 人物 | `base:butcher` | 动作集 indoorWorker（walk×6/eat×4/die×4） | 14 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 112 | P1 | 计划 | 计划 |
| `unit-fisherman` | 角色：渔夫 | 人物 | `base:fisherman` | 动作集 fisherman（walk×6/walk_tool×6/work×6/work1×6/work2×6/work_end×6/eat×4/die×4） | 44 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 352 | P1 | 计划 | 计划 |
| `unit-metallurgist` | 角色：冶炼工 | 人物 | `base:metallurgist` | 动作集 indoorWorker（walk×6/eat×4/die×4） | 14 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 112 | P1 | 计划 | 计划 |
| `unit-blacksmith` | 角色：铁匠 | 人物 | `base:blacksmith` | 动作集 indoorWorker（walk×6/eat×4/die×4） | 14 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 112 | P1 | 计划 | 计划 |
| `unit-militia` | 角色：民兵 | 人物 | `base:militia` | 动作集 militaryMelee（walk×6/walk_arm×6/work×6/hit×4/rout×4/eat×4/die×4） | 34 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |
| `unit-axe-fighter` | 角色：斧兵 | 人物 | `base:axe_fighter` | 动作集 militaryMelee（walk×6/walk_arm×6/work×6/hit×4/rout×4/eat×4/die×4） | 34 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |
| `unit-sword-fighter` | 角色：剑士 | 人物 | `base:sword_fighter` | 动作集 militaryMelee（walk×6/walk_arm×6/work×6/hit×4/rout×4/eat×4/die×4） | 34 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |
| `unit-bowman` | 角色：长弓手 | 人物 | `base:bowman` | 动作集 militaryRanged（walk×6/walk_arm×6/work×6/hit×4/rout×4/eat×4/die×4） | 34 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |
| `unit-crossbowman` | 角色：弩手 | 人物 | `base:crossbowman` | 动作集 militaryCrossbow（walk×6/walk_arm×6/work×6/spec×6/hit×4/rout×4/eat×4/die×4） | 40 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 320 | P1 | 计划 | 计划 |
| `unit-lance-carrier` | 角色：长矛兵 | 人物 | `base:lance_carrier` | 动作集 militaryMelee（walk×6/walk_arm×6/work×6/hit×4/rout×4/eat×4/die×4） | 34 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |
| `unit-pikeman` | 角色：长枪兵 | 人物 | `base:pikeman` | 动作集 militaryMelee（walk×6/walk_arm×6/work×6/hit×4/rout×4/eat×4/die×4） | 34 | 8 | 192×256 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |
| `unit-scout` | 角色：斥候 | 人物 | `base:scout` | 动作集 militaryMelee（walk×6/walk_arm×6/work×6/hit×4/rout×4/eat×4/die×4） | 34 | 8 | 256×384 | 脚底中心 (0.5,0.921875) 已校准（#204） | world-sprite | 272 | P1 | 计划 | 计划 |

### 货物（goods，30 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（状态见行） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `good-wood` | 货物：木材（世界精灵 + UI 图标） | 货物 | `base:wood` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P0 | 计划 | 计划 |
| `good-stone` | 货物：石料（世界精灵 + UI 图标） | 货物 | `base:stone` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P0 | 计划 | 计划 |
| `good-plank` | 货物：木板（世界精灵 + UI 图标） | 货物 | `base:plank` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P0 | 计划 | 计划 |
| `good-wheat` | 货物：小麦（世界精灵 + UI 图标） | 货物 | `base:wheat` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P0 | 计划 | 计划 |
| `good-flour` | 货物：面粉（世界精灵 + UI 图标） | 货物 | `base:flour` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-bread` | 货物：面包（世界精灵 + UI 图标） | 货物 | `base:bread` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P0 | 计划 | 计划 |
| `good-gold-ore` | 货物：金矿石（世界精灵 + UI 图标） | 货物 | `base:gold_ore` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划；待 P-4 锁定 |
| `good-gold` | 货物：金币（世界精灵 + UI 图标） | 货物 | `base:gold` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-iron-ore` | 货物：铁矿石（世界精灵 + UI 图标） | 货物 | `base:iron_ore` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-iron` | 货物：铁锭（世界精灵 + UI 图标） | 货物 | `base:iron` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-weapon` | 货物：武器（世界精灵 + UI 图标） | 货物 | `base:weapon` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-coal` | 货物：煤（世界精灵 + UI 图标） | 货物 | `base:coal` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-wine` | 货物：葡萄酒（世界精灵 + UI 图标） | 货物 | `base:wine` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-leather` | 货物：皮革（世界精灵 + UI 图标） | 货物 | `base:leather` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-sausage` | 货物：香肠（世界精灵 + UI 图标） | 货物 | `base:sausage` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-pig` | 货物：猪（世界精灵 + UI 图标） | 货物 | `base:pig` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-skin` | 货物：生皮（世界精灵 + UI 图标） | 货物 | `base:skin` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-wooden-shield` | 货物：木盾（世界精灵 + UI 图标） | 货物 | `base:wooden_shield` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-long-shield` | 货物：长盾（世界精灵 + UI 图标） | 货物 | `base:long_shield` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-leather-armor` | 货物：皮甲（世界精灵 + UI 图标） | 货物 | `base:leather_armor` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-iron-armament` | 货物：铁甲（世界精灵 + UI 图标） | 货物 | `base:iron_armament` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-handaxe` | 货物：手斧（世界精灵 + UI 图标） | 货物 | `base:handaxe` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-longsword` | 货物：长剑（世界精灵 + UI 图标） | 货物 | `base:longsword` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-lance` | 货物：长矛（世界精灵 + UI 图标） | 货物 | `base:lance` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-pike` | 货物：长枪（世界精灵 + UI 图标） | 货物 | `base:pike` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-longbow` | 货物：长弓（世界精灵 + UI 图标） | 货物 | `base:longbow` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-crossbow` | 货物：弩（世界精灵 + UI 图标） | 货物 | `base:crossbow` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-horse` | 货物：马（世界精灵 + UI 图标） | 货物 | `base:horse` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-fish` | 货物：鱼（世界精灵 + UI 图标） | 货物 | `base:fish` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |
| `good-grapes` | 货物：葡萄（原创原料）（世界精灵 + UI 图标） | 货物 | `base:grapes` | 单帧（2 输出） | 1 | 1 | 128×128 | 世界精灵底部居中 (0.45,0.82) 已校准（#207）；ui-icon: 图标中心 (0.5,0.5) 已校准（#207） | world-sprite / ui-icon | 2 | P1 | 计划 | 计划 |

### 图标（icons，81 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（状态见行） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `icon-resource-wood` | 资源图标：木材 | 图标 | `base:wood` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-resource-wheat` | 资源图标：小麦 | 图标 | `base:wheat` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-resource-stone` | 资源图标：石料 | 图标 | `base:stone` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-resource-gold-ore` | 资源图标：金矿石 | 图标 | `base:gold_ore` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待 P-4 锁定 |
| `icon-resource-iron-ore` | 资源图标：铁矿石 | 图标 | `base:iron_ore` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-resource-coal` | 资源图标：煤 | 图标 | `base:coal` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-resource-grapes` | 资源图标：葡萄 | 图标 | `base:grapes` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-resource-fish` | 资源图标：鱼 | 图标 | `base:fish` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-warehouse` | 建筑图标：仓库 | 图标 | `base:warehouse` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-sawmill` | 建筑图标：锯木厂 | 图标 | `base:sawmill` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-mill` | 建筑图标：磨坊 | 图标 | `base:mill` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-bakery` | 建筑图标：面包房 | 图标 | `base:bakery` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-mint` | 建筑图标：铸币厂 | 图标 | `base:mint` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-woodcutter` | 建筑图标：伐木屋 | 图标 | `base:woodcutter_hut` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-farm` | 建筑图标：农舍 | 图标 | `base:farm` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-quarry` | 建筑图标：采石场 | 图标 | `base:quarry` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-gold-mine` | 建筑图标：金矿 | 图标 | `base:gold_mine` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-school` | 建筑图标：学堂 | 图标 | `base:school` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-smelter` | 建筑图标：冶炼厂 | 图标 | `base:smelter` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-barracks` | 建筑图标：兵营 | 图标 | `base:barracks` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-canteen` | 建筑图标：食堂 | 图标 | `base:canteen` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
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
| `icon-status-no-materials` | 状态图标：停工·缺料 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-status-no-road` | 状态图标：停工·断路 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-status-no-worker` | 状态图标：停工·缺工 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-status-workers-eating` | 状态图标：停工·缺工（用餐） | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-status-warehouse-full` | 状态图标：停工·满仓 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-status-no-input` | 状态图标：停工·缺生产原料 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-status-no-food` | 状态图标：停工·缺食物（缺粮） | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-status-no-equipment` | 状态图标：停工·缺装备 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-status-no-recruit` | 状态图标：停工·缺新兵 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-iron-smithy` | 建筑图标：炼铁坊 | 图标 | `base:iron_smithy` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-weapon-smithy` | 建筑图标：武器铁匠铺 | 图标 | `base:weapon_smithy` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-coal-mine` | 建筑图标：煤矿 | 图标 | `base:coal_mine` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-iron-mine` | 建筑图标：铁矿 | 图标 | `base:iron_mine` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-fisherman-hut` | 建筑图标：渔夫小屋 | 图标 | `base:fisherman_hut` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-armor-smithy` | 建筑图标：盔甲铁匠铺 | 图标 | `base:armor_smithy` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-stables` | 建筑图标：马厩 | 图标 | `base:stables` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-metallurgist-shop` | 建筑图标：炼金厂 | 图标 | `base:metallurgist_shop` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-swine-farm` | 建筑图标：养猪场 | 图标 | `base:swine_farm` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-watchtower` | 建筑图标：瞭望塔 | 图标 | `base:watchtower` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-weapons-workshop` | 建筑图标：武器工坊 | 图标 | `base:weapons_workshop` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-armory-workshop` | 建筑图标：盔甲工坊 | 图标 | `base:armory_workshop` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-butchery` | 建筑图标：屠宰场 | 图标 | `base:butchery` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-tannery` | 建筑图标：制革坊 | 图标 | `base:tannery` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |
| `icon-building-vineyard` | 建筑图标：葡萄园 | 图标 | `base:vineyard` | —（单帧） | 1 | 1 | 128×128 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准 |

### 字体与文字样式（typography，4 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（状态见行） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `font-noto-serif-sc` | 字体：Noto Serif SC（标题与数字） | 字体与文字样式 | — | weight×4 | — | — | — | — | font-file | 0 | P0 | 已落地 | 已落地（Issue #166：自托管 woff2 + OFL 1.1 登记）；待样张校准 |
| `font-noto-sans-sc` | 字体：Noto Sans SC（正文） | 字体与文字样式 | — | weight×4 | — | — | — | — | font-file | 0 | P0 | 已落地 | 已落地（Issue #166：自托管 woff2 + OFL 1.1 登记）；待样张校准 |
| `text-style-menu` | 文字样式：菜单与按钮 | 字体与文字样式 | — | role×4 | — | — | — | — | style-spec | 0 | P0 | 计划 | 待样张校准；待样张校准 |
| `text-style-hud` | 文字样式：HUD 与正文 | 字体与文字样式 | — | role×4 | — | — | — | — | style-spec | 0 | P1 | 计划 | 待样张校准；待样张校准 |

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

**后续校验脚本（本 Issue 不实现）**：归 M8-01 / tools/validate-assets.mjs。本 Issue 不实现校验脚本；M8-01 扩展 tools/validate-assets.mjs 时增加计划表对账：计划 ID 唯一且 kebab-case、contentId 存在于 src/content 且全部可渲染内容主键被覆盖、assets.json 条目与计划 ID 双向对账（占位历史条目除外）、status/stage 映射与文件存在性一致，并与 select-runtime-assets.mjs 输出一致；另校验 releaseScope/professionWorkflows/buildingWorkModel 与 assets 行一致（动作键落在 dimensions 动作字典内、行 actions 合计等于 framesPerDirection、buildingWorkModel.workActions 与对应 -work 叠加行 actions 一致、全部 25 职业/28 建筑/30 货物在 releaseScope 有显式处置）。render-asset-plan.mjs 已在生成时强制 actions 合计校验。

## 9. 待确认与发现清单

| 编号 | 标题 | 状态 | 说明 |
| --- | --- | --- | --- |
| F-01 | 字体未落地 | 已解决（#166） | Issue #166 已落地：选择 SIL OFL 1.1 的 Noto Sans SC / Noto Serif SC 可变字体（@fontsource-variable/noto-*@6.0.2），中文字体子集 + 拉丁/数字子集（latin-wght-normal，unicode-range 与上游一致）源文件与运行时 woff2 存入 assets/source/fonts/ 与 assets/runtime/fonts/（Git LFS），许可证全文与来源记录见 assets/manifest/licenses/noto-{sans,serif}-sc-OFL.txt 与 noto-fonts-source.md；assets.json 登记 font-noto-sans-sc/font-noto-serif-sc（kind=font，status=approved，含中文与拉丁运行时路径）；src/styles/token.css 自托管 @font-face（不联网加载），中文子集与 latin 子集按 unicode-range 组合，避免 ASCII 回退系统字体；生产构建不重复发射字体条目（仅由 CSS 哈希引用一次）；新增 tests/unit/fonts.test.ts 与 tests/e2e/fonts.spec.ts（CDP 实际平台字体校验中英文+数字）。font-noto-serif-sc/font-noto-sans-sc 行状态改为已落地，text-style-menu/text-style-hud 仅剩样张校准。 |
| F-02 | mockups/shared/icons.svg 与当前数据不对齐 | 已解决（#165/#163：icons.svg 97 symbols 对齐 30 货物 / 8 资源 / 28 建筑 role / 9 类停工原因） | Issue #165 已补齐 mockups/shared/icons.svg 并完成逐项对齐（#163 新增资源点后同步）：symbol 由 63 增至 95，再随葡萄/渔场资源点补至 97。新增货物专用符号 14（gold-ore、iron-ore、wine、leather、sausage、pig、skin、leather-armor、iron-armament、lance、pike、crossbow、horse、fish）；确认复用 6（weapon→icon-sword、handaxe→icon-axe、longsword→icon-sword、longbow→icon-bow、wooden_shield/long_shield→icon-shield）；新增建筑 role 专用符号 3（fisherman-hut、butchery、tannery），确认复用 16（mint→icon-gold、farm/swine_farm/stables→icon-barn、gold_mine/coal_mine/iron_mine→icon-mine、smelter/iron_smithy/metallurgist_shop→icon-workshop、weapon_smithy→icon-sword、armor_smithy/armory_workshop→icon-shield、watchtower→icon-tower、weapons_workshop→icon-axe、vineyard→icon-grapes）；原有 9 栋专用符号保留；新增 9 个停工原因状态图标 icon-status-*；新增 8 个资源图标 icon-resource-*（wood/wheat/stone/gold-ore/iron-ore/coal/grapes/fish）。完整映射见 docs/design/05-ui-style-baseline.md §6，逐项测试见 tests/unit/icons.test.ts；styleguide 已展示新图标，提示词记录与 mockup 说明同步更新。 |
| F-03 | 金矿链中间产物命名/数值与配方耗时待 P-4 锁定 | 待确认 | 按 Q-20a=A 两步链（金矿资源点→金矿→铸币厂→金币），当前 src/content 已有 base:gold_ore、base:gold_recipe（gold_ore→gold）；中间产物命名/数值、配方耗时由 P-4 锁定（已列入 lockDecisions.items 数值项）。mint 按 Q-20a=A 与 releaseScope RS-03 保留首版（我方原创替代）；涉及 good-gold-ore、resource-gold-ore、icon-resource-gold-ore、building-gold-mine、building-mint、icon-building-gold-mine、icon-building-mint 在 pending 中标记待样张校准/金矿链数值待 P-4。 |
| F-04 | 2× 无压缩显存估算超 512 MB 标签页预算 | 待确认 | 按本表 v2.1 帧数与单帧尺寸估算：全部 236 条、6724 输出帧；原始 RGBA8 无压缩约 1407.6 MB，超过 512 MB 标签页预算；1 B/px 压缩粗算约 351.9 MB（低于 512 MB 预算）；图集页数按族分包向上取整求和 = 106 页（§4 分项之和；各族 ceil 后相加）。倾向 M8-01 落 2× + Basis/KTX2 压缩 + 按族分包懒加载，具体压缩格式、压缩比与分包策略在 M8-01 实测锁定。 |
| F-05 | 图集单页尺寸/格式与视觉回归阈值分阶段锁定 | 待确认 | 按 Q-15b=A：图集单页尺寸与格式在 M8-01 图集管线接入/首批占位时锁定；视觉回归阈值与基线管理在 M8-02 正式样张评审通过时定，正式基线只建一次、占位不复用；本表估算假设（2048×2048、85% 填充、约 1 B/px 压缩）均为暂定值。 |
| F-06 | 道路活跃度压痕与季节/天气变体未计入首版帧数 | 待确认 | ART_DIRECTION 提到连通道路的轻微压痕/活跃度变化与后续可评估的轻量环境氛围；本表首版帧数只计道路 16 掩码 × 规划/施工中/完工，不含活跃度叠加与季节天气变体；是否纳入由样张评审决定（env-cloud-shadow 仅列 P2 可选）。 |
| F-07 | 队伍色表达方式待样张确认 | 待确认 | ART_DIRECTION 要求用旗帜、盾徽、衣领、屋脊饰带等可替换区域区分阵营（3–4 个高对比低饱和阵营色），不把整个建筑染成队伍色；本表不按 4 阵营重复绘制帧数，默认用可替换区域/染色实现，需在 M8-02 样张确认技术方案。 |
| F-08 | 面板与控件、音频不进本表 | 已确认 | 面板与控件由 React + DOM/CSS 实现（src/styles/components.css 与 mockups），不是出图资产；音频为独立族，由 M8-03 处理（docs/AUDIO_DIRECTION.md）。本表范围不含二者。 |
| F-09 | 农民葡萄作业与 src/content 缺口 | 已解决（#163：葡萄资源点、vineyard 酿酒链与播种—收割周期已接入） | Issue #163 已解决：versus-01 加入玩家/AI 葡萄资源点（base:grapes）与渔场资源点（base:fish）；gather-task.ts 的 farmer 可采集 base:wheat/base:grapes，作物耗尽后进入 sowing 阶段（SOW_TICKS=10、SOW_AMOUNT=5）补回存量后继续收割，resourceNodeStage 提供 full/growing/depleted 三态；base:vineyard 的 base:wine_recipe 可由采集葡萄加工；新增 tests/unit/profession-audit.test.ts 覆盖。旧 harvestGrapes 已移除，动作按 work/work1/work2 表现映射。 |
| F-10 | 建筑状态与停工原因映射（core / 文档 / 资产表） | 已解决（#164：首版 6 基础贴图态 + 9 类停工原因与图标对齐；damaged/haFire 后续范围） | Issue #164 已决策并同步：首版建筑状态与贴图态为 6 个基础态（foundation/waiting_materials/constructing_wood/constructing_stone/complete/stalled；constructing 按 progress 前半/后半拆 hbsWood/hbsStone；waiting_materials/stalled 为我方语义槽），core 以 stalled 或 complete + stallReason 表达停工；核心 BuildingStatus 保持 5 值，不加入 damaged，受损/废弃与 haFire 列为后续范围（首版不产出、不计帧；若后续纳入需补核心状态/规则并重算 +28 状态帧 +224 火帧）。9 类 StallReason 已写入 docs/ART_DIRECTION.md、docs/design/systems/construction.md 与 docs/UX_CONTROLS.md §3.1，并全部由 mockups/shared/icons.svg 的 icon-status-* 覆盖（#165 落地）。 |
| F-11 | 地形瓦片视觉范围与 src/content 不一致 | 待确认（#205 已覆盖全地形/道路视觉示意；内容键扩展仍待拍板） | Issue #205 已交付地形/道路参考图版：4 个内容键（grass/rock/water/forest）全部变异 + 道路 3 态×16 掩码 + 文档列出的扩展提案（麦田/翻耕土/水岸/树篱/果园/菜畦/土路/碎石路，均标注无内容键、待 F-11 拍板）；扩展地形不新增 src/content 键。ROADMAP 与 ART_DIRECTION 提到草甸、麦田、翻耕土、水岸、树篱、果园等地面表现，但 src/content/terrain.ts 只有 4 个地形键（base:grass/rock/water/forest），versus-01 全部铺 base:grass，且无麦田/翻耕土/水岸/树篱/果园内容键与地形边角/自动拼接规则。本表按内容键覆盖 4 类地形瓦片（含水域 4 帧循环、草地/石地/林地变化）；其余地面类型待内容扩展后再补资产行，不凭空编造内容键。 |
| F-12 | 装备与兵种视觉范围待 P-4 锁定 | 已解决（#163：兵营多兵种训练入口 + 弓手远程/骑士冲锋核心规则与可观察状态；装备外观待样张） | Issue #163 已实现：新增 SET_BARRACKS_UNIT 命令（契约/命令队列校验/存档校验/bootstrap 与 CommandPanel 复用招募入口），兵营可经 setBarracksUnit 选择 11 个军事兵种（含 base:archer/base:knight），训练时按目标兵种消耗对应装备并经 TRAINING_TICKS 队列产出；combat.ts 中远程兵种（archer/bowman/crossbowman）攻击无视目标阵型防御，骑兵（knight/scout）获得 MOUNTED_CHARGE_BONUS=+1 攻击（原创近似，待 P-4/样张核验）；SquadState.combatStatus（idle/engaged/routed）与 UnitState.lastHitTick 写入核心状态与存档校验，供 #162 快照/渲染观察；具体装备外观与专属动画仍待样张/P-4。 |
| F-13 | 渲染层与快照未接入权威世界状态，正式资产无法使用 | 已解决（#162：WorldSnapshot.world 权威视图 + 分层实体 + 资产 ID 选择与占位回退） | Issue #162 已实现：src/contracts/snapshot.ts 的 WorldSnapshot 新增 world 只读视图（本地玩家可见的 tiles/visibility/roads（16 掩码+3 态）/buildings（6 基础贴图态 visualState + stallReason + progress）/units（8 方向、动作、携货、装备、squadId）/resourceNodes（full/growing/depleted 三态）/squads）；核心 buildSnapshot 从 world.domain 与 LOCAL_PLAYER_HAND_ID 权威可见性构建并冻结，不再由起始建筑距离推导。src/render/fog.ts 改为 createFogFromVisibility；场景逻辑层仍为 ground/road/building/unit/fog/overlay；renderer.ts 将道路置于地面层，建筑/单位/资源点/世界内叠加（工作/旗/烟/携带货物）进入统一按深度排序的 world 容器，fog 覆盖世界实体，overlay 只保留选中光标等 UI；按视口与迷雾剔除、精灵池复用，并优先按资产计划 assetId 取纹理、缺失正式资产时回退占位纹理；地面按 terrain-* 资产 ID 选择（当前 grass 变化）。src/app/world-entities.ts 将快照映射为道路（road-<status>-<mask>）、建筑（building-<slug>-<visualState> + work/fx 叠加）、资源点（resource-<good>-<stage>）、单位（unit-<slug>-<action>-<direction> + 携带货物叠加）实体，动作映射按资产计划 actionSetsByRole 对齐（builder walk；stonemason/fisherman 携货 walk_tool；miner 使用 miner 动作集）；world-view 改用快照驱动并暴露世界数据属性供 e2e 断言。resource-grapes/fish 与 icon-resource-grapes/fish 计划行同步补齐。与 M8-01/M8-02 关系：本 Issue 仅完成渲染消费侧接入，不产出正式美术；M8-01 图集元数据/校验与 M8-02 首批样张仍按原计划产出正式纹理并以 assetId 替换占位回退，不阻塞本 Issue。新增 tests/unit/snapshot-world.test.ts 与更新 tests/unit/fog.test.ts、tests/e2e/render-smoke.spec.ts。 |
| F-14 | 资源点生长态当前不可达 | 待确认（#163 已提供三态与播种循环；采集/生长速率数值仍待 P-4） | Issue #163 已新增 resourceNodeStage（full/growing/depleted）与农夫播种—收割周期（SOW_TICKS/SOW_AMOUNT），versus-01 新增葡萄与渔场资源点；采集/生长速率数值（regrowPerTick、SOW 参数）仍为原创占位并保留在 lockDecisions.items 数值项待 P-4 锁定。 |
| F-15 | 全部职业作业内容与代码/内容支撑审计 | 已解决（#163：逐职业首版口径与核心缺口修复完成；剩余外观/动作细化归样张与 #162） | Issue #163 逐职业明确首版口径并修复核心缺口：农夫葡萄采集与播种—收割周期、渔夫 base:fish 采集接入 versus-01 渔场资源点；兵营支持 11 个军事兵种经 SET_BARRACKS_UNIT 选择训练（archer/knight 等正常玩法可达），民兵与全部 11 兵种装备消耗对齐（base:weapon 等），远程无视阵型防御/骑兵冲锋 +1 规则落地；小队 combatStatus（含被攻击方 engaged）与单位 lastHitTick 可观察；Q-25 已编组小队士兵不再自行去食堂，军队送粮支持小队附近道路格并在无法送达时回退平民进食规则，避免离路/分散小队饿死；搬运工 load/unload 为表现层补帧；建筑工首版只接 build/road，采集职业统一资源点模型不绑定采集建筑；室内职业由建筑配方 + haWork 叠加表现；矿工首版使用 miner 动作集，矿洞屋内/渔夫分阶段表现与装备外观列为后续样张迭代。professionAudit/professionWorkflows/releaseScope 已同步回写。 |
| F-16 | 原版动作字典与我方动作字典差异（A3） | 已确认（v2.0 动作基线已锁定，2026-12-31） | v2.0 以原版 Unit.dat 13 种动作类型（walk/work/spec/die/work1/work2/work_end/eat/walk_arm/walk_tool/walk_booty/walk_tool2/walk_booty2）为基线，按职业取 11 个动作子集；6 类全身搬运体态（carryLong/Plank/Heavy/Sack/Small/Ore）替换为 walk_booty/walk_booty2 + 30 个货物世界精灵叠加；idle 派生自 walk 首帧（0 帧）；load/unload/hit/rout 作为原创扩展保留并计额外帧（各 4 帧/方向）；harvestGrapes 移除、attack 并入 work/spec、collapse 改名 die。逐项映射见 originalBaseline.dictionaryMapping 与 dimensions.actionBaseline。 |
| F-17 | 首版范围锁定与 P-4 数值待定（A1/A6/A7） | 已锁定（v2.1，2026-12-31；待确认项见 lockDecisions.items） | releaseScope 已逐项锁定首版处置：原版 14 平民 + TSK 9 军事 + 2 兼容兵种、26 建筑 + mint/smelter 原创设计、28 货物 + weapon/grapes 均纳入首版资产计划，排除项 Town Hall/Vehicles Workshop/TPR 佣兵/攻城器械/Market/_Unused_；RS-01～RS-07 给出每项原因与 Issue 链接。仍待确认项统一列于 originalBaseline.lockDecisions.items（数值/耗时、样张校准 F-19/F-20、#164 损毁/火叠加、#163 兵种外观与职业行为 F-12/F-14 等），不存在未列出的阻塞项；核心行为缺口归 #163。 |
| F-18 | 建筑屋内工作动画与叠加态计帧（A5） | 已确认（v2.1 + #164：首版 6 贴图态 + 屋内工作/旗/烟叠加；damaged/haFire 后续范围不计帧） | v2.1 首版建筑基底 6 贴图态（foundation/waiting_materials/constructing_wood/constructing_stone/complete/stalled；constructing 按原版拆 hbsWood→hbsStone；waiting_materials/stalled 为我方设计语义槽）；damaged（损毁）与 haFire（火 8 帧）经 #164 决定首版不产出、不计帧（已写入 releaseScope RS-04 与 lockDecisions.items；若纳入需补 core 状态并加回 28 状态帧 + 224 火帧）。屋内工作动画为独立叠加行 building-<slug>-work（haWork1..5 所需子集，每子动作 4 帧、256×256）；附加动画为叠加行 building-<slug>-fx（旗杆 1 帧 + 旗 4 帧；9 栋烟囱/炉火建筑加烟 4 帧）；haIdle 不单列（由旗/烟循环承载）；mint/smelter/barracks 屋内动画为我方设计模板。建筑族合计：基底 168 帧 + 屋内工作叠加 292 帧 + 附加叠加（旗/烟）176 帧 = 636 帧（基底 512×512，叠加 256×256）。 |
| F-19 | 建筑叠加层帧尺寸/帧数与施工阶段切分为计划基线估算 | 待确认（已列入 lockDecisions.items：样张校准） | 叠加层 256×256、haWork 子动作 4 帧、旗 4 帧、烟 4 帧（haFire 8 帧随 damaged #164 暂不计入首版帧数）、以及 constructing 按 progress 前半/后半映射 hbsWood/hbsStone 均为本计划基线估算；待 M8-02 首批样张（含 P0 仓库叠加）与 #163 渲染接入时校准/锁定（已列入 lockDecisions.items）；原版 ha* 实际帧数未做原版拆包核验。 |
| F-20 | 6 类全身搬运体态改为 WalkBooty/WalkBooty2 + 货物叠加的取舍待样张确认 | 待确认（已列入 lockDecisions.items：样张校准） | Issue #207 已交付 30 货物草模/堆叠/搬运叠加参考，30 个 world-sprite 在 128×128@2x、carry 挂点 (0.5,0.481) 下可行，建议保留 WalkBooty/WalkBooty2+货物叠加，最终由样张评审确认。原版仅有 WalkBooty/WalkBooty2 两种搬运行走（货物外观叠加）；本计划将旧 6 类全身搬运体态（carryLong/Plank/Heavy/Sack/Small/Ore，各 4 帧×8 方向）替换为 2 套搬运步态 + 30 个货物世界精灵叠加，每单位省 4 套全身动作帧；ART_DIRECTION 的货物区分由叠加外观表达；若 M8-02 样张评审认为可读性不足，再按原创扩展追加分类体态并重算帧数（已列入 lockDecisions.items 样张校准项）。 |

## 10. 相关文档

- [asset-plan.json](asset-plan.json) · [首版里程碑方案](02-first-release.md) · [验收矩阵](verification-matrix.md) · [开放问题清单](open-questions.md)
- [美术方向](../ART_DIRECTION.md) · [美术与音频资产必经工序手册](art-pipeline.md) · [素材政策](../ASSET_POLICY.md) · [音频方向](../AUDIO_DIRECTION.md) · [路线图](../ROADMAP.md)
- [资产清单登记说明](../../assets/manifest/README.md) · [命名、术语与本地化基线](../design/04-naming-i18n.md) · [共享样式 token](../../src/styles/token.css) · [占位图标雪碧图](../../mockups/shared/icons.svg)
- [计划审查意见（2026-12-28）](review-2026-12-28.md) · [计划第二轮审查意见（2026-12-28）](review-2026-12-28-round2.md)
