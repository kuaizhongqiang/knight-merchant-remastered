# 首版美术资产逐件清单与计划表

> 状态：实时跟踪（机器可读单一真源：asset-plan.json）· 版本：v1.1 · 更新：2026-12-31
> 关联：Issue `#161`（资产列表整理）、Issue `#19`、Issue `#22`、Issue `#49`、Issue `#51` · 分族依据：[美术方向](../ART_DIRECTION.md)、[路线图](../ROADMAP.md) 美术资产分族
> 本文件由 `node tools/render-asset-plan.mjs` 从 [asset-plan.json](asset-plan.json) 生成，请勿手改；修改计划请改 JSON 后重新运行生成命令。纯计划条目（0 文件）不写入 [assets.json](../../assets/manifest/assets.json)。

美术生产路线：Blender 离线 3D 建模 → 风格化渲染 → 2D 精灵图集（AI 仅用于纹理/静态关键图精修，不用于动画帧）；运行时保留 TypeScript + PixiJS。本表是纯计划；assets.json 仍只登记文件已存在的条目。

## 1. 两级结构与范围

| 一级（层级） | 二级（资产族） | 范围 |
| --- | --- | --- |
| 世界 | 地形与道路 | 地形瓦片、道路自动拼接（规划/施工中/完工）、资源点（充盈/耗尽/生长）、战争迷雾与环境 |
| 世界 | 建筑 | 13 类建筑，固定朝向，6 视觉态（地基/待料/施工中/完工运转/停工原因叠加/损毁） |
| 世界 | 人物 | 9 个职业单位，8 方向不镜像；工人动作集与战斗动作集 |
| 世界 | 货物 | 11 种货物；一条资产两个输出（世界精灵 + UI 图标，形状颜色一致） |
| 界面 | 图标 | 资源图标（5）、建筑 role 图标（13）、命令/控制/状态图标；货物图标随 goods 行双输出 |
| 界面 | 字体与文字样式 | 标题/正文字体与菜单/HUD 文字样式规格；非逐帧资产 |

**明确不进本美术表**

- **面板与控件**：React + DOM/CSS 已实现（src/styles/components.css 与 mockups），不是出图资产，不进入美术表
- **音频**：独立族，由 M8-03 处理，范围与准入见 docs/AUDIO_DIRECTION.md

**内容主键覆盖口径**：从 `src/content` 抽取 terrain 4、buildings 13、goods 11、units 9、资源点 5（地图 resourceNodes 的 goodId）；recipes 7、maps 1、missions 1 不是可渲染资产主键，不进入资产行。共 114 条计划行，覆盖上述全部可渲染内容主键且无重复遗漏；每条有唯一稳定 ID、族、关联 content ID（或显式非内容来源）、变体轴、帧数或显式待确认标记。

## 2. 维度字典（已锁定）

- **方向**：8 方向（N、NE、E、SE、S、SW、W、NW），不镜像；8 方向且不镜像，保证左上暖光/右下冷阴影方向一致；固定朝向资产 directions=1。
- **资源点状态**：充盈（full） / 耗尽（depleted） / 生长（growing）。
- **建筑状态**：地基（foundation；core：foundation） / 待料（waiting_materials；core：waiting_materials） / 施工中（constructing；core：constructing） / 完工 / 运转（complete；core：complete） / 停工（原因叠加）（stalled；core：stalled 或 complete + stallReason 非空） / 损毁（damaged；core 无对应状态）。
- **停工原因叠加**：缺料（`no_materials`，施工（waiting_materials）） / 断路（`no_road`，施工/生产（stalled）） / 缺工（`no_worker`，施工/生产（stalled）） / 缺工（用餐）（`workers_eating`，施工/生产（stalled）） / 满仓（`warehouse_full`，生产（complete + stallReason）） / 缺生产原料（`no_input`，生产（complete + stallReason）） / 缺食物（缺粮）（`no_food`，食堂（complete + stallReason）） / 缺装备（`no_equipment`，兵营训练（complete + stallReason）） / 缺新兵（`no_recruit`，兵营训练（complete + stallReason））；对应 UI 状态图标，形状+颜色区分，不只靠颜色。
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
| `attack` | 攻击（近战；archer 为射击表现） | 6 |
| `hit` | 受击 | 4 |
| `eat` | 进食（Q-24） | 4 |
| `rout` | 溃退（士气低于阈值） | 4 |
| `collapse` | 倒地（死亡/被击倒） | 4 |

**代码状态/任务阶段 → 动作映射**

| 代码来源 | 状态/阶段 | 映射动作 | 说明 |
| --- | --- | --- | --- |
| UnitStatus | `idle` | idle | 空闲待机 |
| UnitStatus | `moving` | walk（空手）或对应搬运体态 | 由 carriedGood 决定是否显示搬运体态 |
| UnitStatus | `hauling` | 对应搬运体态 + load/unload | core 在到达时原子取放，无独立 load/unload 阶段；表现层按取放瞬间播放 |
| UnitStatus | `building` | workBuild（施工/修路共用） | build/road 任务 phase=constructing 时 |
| UnitStatus | `gathering` | 按职业：woodcutter→workChop；farmer→sowSeeds/harvest/pickGrapes/harvestGrapes；miner→workMine | core 当前只有 gather.harvesting 阶段，farmer 仅采集 base:wheat（F-09） |
| UnitStatus | `eating` | to_canteen 用 walk，到达后 eat | Q-24 全部受控人形单位（含士兵/新兵） |
| UnitStatus | `dead` | collapse 末帧静态保持 | 战斗击倒或饿死进入 dead |
| UnitTask | `gather.to_node` | walk |  |
| UnitTask | `gather.harvesting` | 职业工作动作 | core 无撒种/葡萄阶段；farmer 动作需内容扩展后接入 |
| UnitTask | `gather.to_warehouse` | 对应搬运体态 |  |
| UnitTask | `haul.to_source` | walk 或对应搬运体态 |  |
| UnitTask | `haul.to_destination` | 对应搬运体态 |  |
| UnitTask | `haul.refunding` | 对应搬运体态 |  |
| UnitTask | `build.to_site` | walk |  |
| UnitTask | `build.constructing` | workBuild |  |
| UnitTask | `road.to_site` | walk |  |
| UnitTask | `road.constructing` | workBuild |  |
| UnitTask | `eat.to_canteen` | walk |  |
| UnitTask | `eat.eating` | eat |  |
| UnitTask | `squad` | idle/walk/attack/hit/rout/collapse 按小队交战状态 | core 战斗为小队回合结算；morale < 25 触发 routSquad 清除目标，单位无独立 rout 状态字段 |

**职业作业内容与代码支撑审计（全部职业）**

| 职业 | content ID | 计划动作 | 代码与内容支撑 | 缺口与待确认 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 搬运工（`carrier`） | `base:carrier` | worker-base（待机/行走/6 类搬运体态/装卸/进食/倒地） | haul-task.ts + transport-system.ts：取货→沿路→送达→退回（to_source/to_destination/refunding）；每次搬运 1 件；教官/开局预置可用；学校可训练 | 无内容键缺口；core 在到达时原子取放，无独立 load/unload 阶段，装卸动作属表现层补帧（见 actionBindings） | 基本对齐 |
| 建筑工（`builder`） | `base:builder` | worker-base + workBuild（施工与修路共用） | builder-task.ts（to_site/constructing，吃料推进建筑）、road-task.ts（to_site/constructing，推进道路施工）；开局预置与学校训练可用 | 无内容键缺口；施工与修路在 core 同为 status=building/phase=constructing，共用 workBuild 表现；是否需要独立修路动作待样张确认 | 基本对齐 |
| 伐木工（`woodcutter`） | `base:woodcutter` | worker-base + workChop（伐木） | gather-task.ts ROLE_GOODS.woodcutter=[base:wood]，阶段 to_node/harvesting/to_warehouse；采集地图树木资源点；学校可训练、AI 会招募 | 无内容键缺口；采集建筑 base:woodcutter_hut 已登记但 gather-task 不要求从该建筑出发/派工（岗位工人全局自动采集），与 M4-06 采集建筑表述待 P-4/设计确认 | 基本对齐（采集建筑未绑定） |
| 农夫（`farmer`） | `base:farmer` | worker-base + sowSeeds（撒种子）/ harvest（收割）/ pickGrapes（摘葡萄）/ harvestGrapes（采葡萄） | gather-task.ts ROLE_GOODS.farmer=[base:wheat]，阶段只有 to_node/harvesting/to_warehouse；无撒种/葡萄阶段；地图无葡萄资源点；学校可训练、AI 会招募 | 缺 base:grapes、葡萄园/葡萄架建筑与资源点；缺播种—收割周期与葡萄采摘/采集阶段；4 个职业动作当前不可触发（F-09，Issue #163） | 有缺口 |
| 矿工（`miner`） | `base:miner` | worker-base + workMine（采矿/采石，覆盖 stone/gold_ore/iron_ore） | gather-task.ts ROLE_GOODS.miner=[base:stone, base:gold_ore, base:iron_ore]，阶段 to_node/harvesting/to_warehouse；学校可训练、AI 会招募 | 无内容键缺口；采集建筑 base:quarry/base:gold_mine 已登记但 gather-task 不要求绑定；单一 workMine 未区分采石/采金/采铁表现（待样张/P-4）；资源点 regrowPerTick 当前恒 0（F-14） | 基本对齐（建筑未绑定/矿种动作待确认） |
| 新兵（`recruit`） | `base:recruit` | recruit-base（待机/行走/进食/倒地） | school.ts 可训练白名单包含 recruit；training.ts 找 idle recruit 并消耗 recruit+base:weapon 训练为 base:soldier；AI 会招募 | 无内容键缺口；core 直接消耗新兵并生成士兵，无前往兵营/换装/训练中的单位移动或动作表现；若需过程动画需扩展状态（待 P-4/样张） | 基本对齐（无前往兵营表现） |
| 士兵（`soldier`） | `base:soldier` | combat-base（待机/行走/攻击/受击/进食/溃退/倒地） | training.ts 由兵营消耗 recruit+base:weapon 产出 base:soldier；combat-system.ts 以小队为单位确定性回合结算（FORM_SQUAD/ORDER_ATTACK）；短兵器/长枪等外观未细分 | 战斗回合无单位移动/攻击/受击/溃退的表现状态字段；ORDER_ATTACK 只设 targetSquadId 并直接结算，无 MOVE/STOP 命令；routSquad 只清目标；士气/阵型在 SquadState 但未暴露给快照；hunger.ts 当前让小队士兵也去食堂进食，与 Q-25「军队由搬运工送粮」口径需确认（另见 Issue #162） | 有缺口 |
| 弓手（`archer`） | `base:archer` | combat-base（待机/行走/攻击〔射箭〕/受击/进食/溃退/倒地） | UNITS 定义了 base:archer（attack 5/defense 1/health 16/equipment base:weapon）；学校白名单拒绝军事兵种；training.ts 只产出 base:soldier；开局/地图/AI 均不生成 archer | 正常玩法不可达（无招募/训练入口）；combat.ts 无远程/射程规则，attack 与近战同一公式；无独立射击动作与箭矢表现（Issue #163） | 不可达 + 机制/动作缺口 |
| 骑士（`knight`） | `base:knight` | combat-base（待机/行走/攻击〔近战〕/受击/进食/溃退/倒地） | UNITS 定义了 base:knight（attack 7/defense 4/health 24/equipment base:weapon）；学校白名单拒绝军事兵种；training.ts 只产出 base:soldier；开局/地图/AI 均不生成 knight | 正常玩法不可达（无招募/训练入口）；无骑兵坐骑/冲锋或剑盾兵种区分（ART_DIRECTION 提到长枪/弓/剑盾/骑兵等）；无独立兵种机制（Issue #163） | 不可达 + 兵种定义缺口 |
| 手册/设计提及但未进入首版 src/content 的职业（`manual-professions`） | — | 未列计划行（无内容键） | docs/plan/open-questions.md 2026-12-29 记录手册职业依次为搬运工、建筑工、石匠、伐木工、木匠、农夫、面包师、饲养员、屠夫、渔夫、冶炼工、铁匠、矿工、新兵；首版开放由 P-4 按建筑清单锁定；当前 units.ts 仅 9 个角色 | 石匠、木匠、面包师、饲养员、屠夫、渔夫、冶炼工、铁匠 8 类未进入 src/content；construction.md 附录还列有葡萄园、养猪场、屠宰场、渔屋、制革坊、武器工坊、盔甲工坊、炼铁厂、武器铁匠铺、盔甲铁匠铺、马厩等未登记建筑；若进入首版需补内容键、作业动作与资产行 | 范围待 P-4 锁定 |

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
| 世界 | 建筑 | 13 | 78 | 78.0 MB | 6 | 19.5 MB |
| 世界 | 人物 | 9 | 3248 | 609.0 MB | 45 | 152.3 MB |
| 世界 | 货物 | 11 | 22 | 1.4 MB | 1 | 352.0 KB |
| 界面 | 图标 | 63 | 63 | 1.8 MB | 1 | 468.0 KB |
| 界面 | 字体与文字样式 | 4 | 0 | 0 B | 0 | 0 B |
| 合计 | 全部资产族 | 114 | 3493 | 705.8 MB | 52 | 176.5 MB |

**按优先级**

| 优先级 | 分期 | 条目数 | 输出帧数 | 说明 |
| --- | --- | --- | --- | --- |
| P0 | 首批样张 | 14 | 912 | 1 栋建筑全状态、道路自动拼接全集（含施工中）、carrier+builder、5 个货物图标、菜单与文字样式；评审通过后进入量产 |
| P1 | 首版量产 | 99 | 2577 | 其余首版内容主键资产与 UI 图标 |
| P2 | 后续 | 1 | 4 | 可选环境氛围与后续变体；不阻塞首版 |

**按制作阶段**

| 制作阶段 | 条目数 | 输出帧数 | 说明 |
| --- | --- | --- | --- |
| 计划 | 114 | 3493 | 本表全部为纯计划条目（文件尚未产出，不登记 assets.json） |
| 占位 | 0 | 0 | 本表暂无 |
| 样张 | 0 | 0 | 本表暂无 |
| 正式 | 0 | 0 | 本表暂无 |
| 归档 | 0 | 0 | 本表暂无 |

**按状态**

| 状态 | 条目数 | 输出帧数 |
| --- | --- | --- |
| 计划 | 111 | 3489 |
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
- 结果：全部 114 条、3493 输出帧；原始 RGBA 显存约 705.8 MB（精确 740114432 B），已超 512 MB 标签页预算；压缩粗算约 176.5 MB（精确 185028608 B）；图集页数合计 52 页（按族分包向上取整）。角色动画占原始显存约 86.3%。结论：2× 无压缩不可行，M8-01 需采用 2× + Basis/KTX2 压缩 + 按族分包懒加载，具体格式与压缩比在 M8-01 实测锁定。

## 6. P0 首批样张完整明细

范围：1 栋建筑全状态（仓库 6 视觉态）、道路自动拼接全集（规划/施工中/完工 × 16 掩码）、搬运工与建筑工、5 个货物图标（世界精灵 + UI 图标双输出）、菜单与文字样式（含字体待确认项）。锚点/挂点/单帧尺寸均为估算，标「待校准」。

| 资产 ID | 族 | content ID | 变体轴与动作明细 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点与挂点（待校准） | 输出 | 帧数合计 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `road-complete` | 地形与道路 | — | mask×16（0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15） | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 16 | 计划 | 计划；待样张校准 |
| `road-constructing` | 地形与道路 | — | mask×16（0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15） | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 16 | 计划 | 计划；待样张校准 |
| `road-planned` | 地形与道路 | — | mask×16（0/1/2/3/4/5/6/7/8/9/10/11/12/13/14/15） | 1 | 1 | 256×128 | 菱形中心 (0.5,0.5) 待校准 | world-sprite | 16 | 计划 | 计划；待样张校准 |
| `building-warehouse` | 建筑 | `base:warehouse` | state×6（foundation/waiting_materials/constructing/complete/stalled/damaged） | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准；挂点：entrance 入口（content entranceOffset=0,2） (0.5,0.96) 待校准；sign 状态/队伍标识挂点 (0.5,0.35) 待校准 | world-sprite | 6 | 计划 | 计划；待样张校准 |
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
| `building-warehouse` | 建筑：仓库 | 建筑 | `base:warehouse` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P0 | 计划 | 计划；待样张校准 |
| `building-sawmill` | 建筑：锯木厂 | 建筑 | `base:sawmill` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准 |
| `building-mill` | 建筑：磨坊 | 建筑 | `base:mill` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准 |
| `building-bakery` | 建筑：面包房 | 建筑 | `base:bakery` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准 |
| `building-mint` | 建筑：铸币厂 | 建筑 | `base:mint` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准；待 P-4 锁定 |
| `building-woodcutter` | 建筑：伐木屋 | 建筑 | `base:woodcutter_hut` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准 |
| `building-farm` | 建筑：农舍 | 建筑 | `base:farm` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准 |
| `building-quarry` | 建筑：采石场 | 建筑 | `base:quarry` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准 |
| `building-gold-mine` | 建筑：金矿 | 建筑 | `base:gold_mine` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准；待 P-4 锁定 |
| `building-school` | 建筑：学堂 | 建筑 | `base:school` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准 |
| `building-smelter` | 建筑：冶炼厂 | 建筑 | `base:smelter` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准 |
| `building-barracks` | 建筑：兵营 | 建筑 | `base:barracks` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准 |
| `building-canteen` | 建筑：食堂 | 建筑 | `base:canteen` | state×6 | 1 | 1 | 512×512 | 占地底部中心 (0.5,0.88) 待校准 | world-sprite | 6 | P1 | 计划 | 计划；待样张校准 |

### 人物（characters，9 条）

| 资产 ID | 名称 | 族 | content ID | 变体轴 | 每方向帧数 | 方向数 | 单帧尺寸 | 锚点（待校准） | 输出 | 帧数合计 | 优先级 | 阶段 | 状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `unit-carrier` | 角色：搬运工 | 人物 | `base:carrier` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4） | 50 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 400 | P0 | 计划 | 计划；待样张校准 |
| `unit-builder` | 角色：建筑工 | 人物 | `base:builder` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4/workBuild6） | 56 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 448 | P0 | 计划 | 计划；待样张校准 |
| `unit-woodcutter` | 角色：伐木工 | 人物 | `base:woodcutter` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4/workChop6） | 56 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 448 | P1 | 计划 | 计划；待样张校准 |
| `unit-farmer` | 角色：农夫 | 人物 | `base:farmer` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4/sowSeeds6/harvest6/pickGrapes6/harvestGrapes6） | 74 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 592 | P1 | 计划 | 计划；待样张校准；待确认：葡萄/葡萄园未进入 src/content |
| `unit-miner` | 角色：矿工 | 人物 | `base:miner` | 动作集 worker-base（idle4/walk6/carryLong4/carryPlank4/carryHeavy4/carrySack4/carrySmall4/carryOre4/load4/unload4/eat4/collapse4/workMine6） | 56 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 448 | P1 | 计划 | 计划；待样张校准 |
| `unit-soldier` | 角色：士兵 | 人物 | `base:soldier` | 动作集 combat-base（idle4/walk6/attack6/hit4/eat4/rout4/collapse4） | 32 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 256 | P1 | 计划 | 计划；待样张校准 |
| `unit-archer` | 角色：弓手 | 人物 | `base:archer` | 动作集 combat-base（idle4/walk6/attack6/hit4/eat4/rout4/collapse4） | 32 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 256 | P1 | 计划 | 计划；待样张校准 |
| `unit-knight` | 角色：骑士 | 人物 | `base:knight` | 动作集 combat-base（idle4/walk6/attack6/hit4/eat4/rout4/collapse4） | 32 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 256 | P1 | 计划 | 计划；待样张校准 |
| `unit-recruit` | 角色：新兵 | 人物 | `base:recruit` | 动作集 recruit-base（idle4/walk6/eat4/collapse4） | 18 | 8 | 192×256 | 脚底中心 (0.5,0.92) 待校准 | world-sprite | 144 | P1 | 计划 | 计划；待样张校准 |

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

### 图标（icons，63 条）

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
| `icon-status-no-materials` | 状态图标：停工·缺料 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-no-road` | 状态图标：停工·断路 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-no-worker` | 状态图标：停工·缺工 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-workers-eating` | 状态图标：停工·缺工（用餐） | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-warehouse-full` | 状态图标：停工·满仓 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-no-input` | 状态图标：停工·缺生产原料 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-no-food` | 状态图标：停工·缺食物（缺粮） | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-no-equipment` | 状态图标：停工·缺装备 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |
| `icon-status-no-recruit` | 状态图标：停工·缺新兵 | 图标 | — | —（单帧） | 1 | 1 | 64×64 | 图标中心 (0.5,0.5) 待校准 | ui-icon | 1 | P1 | 计划 | 计划；待样张校准；待确认（mockup 未对齐） |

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
| F-01 | 字体未落地 | 待确认 | src/styles/token.css 引用 Noto Serif SC（标题/数字）与 Noto Sans SC（正文），仓库无字体文件（未发现 ttf/otf/woff）、无 @font-face、assets.json 无字体登记；计划行为 font-noto-serif-sc 与 font-noto-sans-sc（P0，状态待确认）。需在 M8-01/M8-02 选择 OFL 字体版本、补许可证全文、自托管 @font-face 并登记；涉及 token 改动需单独 Issue/评审。 已另立 Issue #166。 |
| F-02 | mockups/shared/icons.svg 与当前数据不对齐 | 待确认 | 货物：icons.svg 有 log/plank/stone/wheat/flour/bread/iron/gold 等符号，但缺 gold_ore 与 iron_ore 图标；weapon 货物无独立符号（可用 icon-sword 占位，待确认）；另有 coal、grapes 等非货物符号（goods.ts 无 base:coal/base:grapes）。建筑 role：13 个建筑内容键中，icons.svg 有明确对应符号的为 7 个（warehouse→icon-storehouse、sawmill、mill、bakery、school、barracks、quarry）；缺 mint、farm、smelter、canteen、gold_mine 的专用符号；woodcutter_hut 在 icons.svg 中存在 icon-woodcutter 符号但未确认用作建筑 role 图标（Issue #161 列为缺 woodcutter 对应图标）。停工原因：core StallReason 有 9 个值（no_materials/no_road/no_worker/workers_eating/warehouse_full/no_input/no_food/no_equipment/no_recruit），ART_DIRECTION 与 mockups 只覆盖其中 6 个（缺料/缺工/缺工用餐/缺食物/断路/满仓），缺 no_input、no_equipment、no_recruit 专用图标；icons.svg 没有任何停工原因符号。icons.svg 另有 knight、helm、church、tower、tent、cart、workshop、inn、house、barn 等非内容或装饰符号，正式资产以本表 contentId 对齐。 已另立 Issue #165。 |
| F-03 | 金矿链中间产物命名/数值与配方耗时待 P-4 锁定 | 待确认 | 按 Q-20a=A 两步链（金矿资源点→金矿→铸币厂→金币），当前 src/content 已有 base:gold_ore、base:gold_recipe（gold_ore→gold）；中间产物命名/数值、配方耗时由 P-4 锁定。涉及 good-gold-ore、resource-gold-ore、icon-resource-gold-ore、building-gold-mine、building-mint、icon-building-gold-mine、icon-building-mint 在 pending 中标记待 P-4 锁定。 |
| F-04 | 2× 无压缩显存估算超 512 MB 标签页预算 | 待确认 | 按本表帧数与单帧尺寸估算，原始 RGBA8 无压缩显存超过 512 MB；倾向 M8-01 落 2× + Basis/KTX2 压缩 + 按族分包懒加载，具体压缩格式、压缩比与分包策略在 M8-01 实测锁定。估算公式与结果见本文件汇总章节。 |
| F-05 | 图集单页尺寸/格式与视觉回归阈值分阶段锁定 | 待确认 | 按 Q-15b=A：图集单页尺寸与格式在 M8-01 图集管线接入/首批占位时锁定；视觉回归阈值与基线管理在 M8-02 正式样张评审通过时定，正式基线只建一次、占位不复用；本表估算假设（2048×2048、85% 填充、约 1 B/px 压缩）均为暂定值。 |
| F-06 | 道路活跃度压痕与季节/天气变体未计入首版帧数 | 待确认 | ART_DIRECTION 提到连通道路的轻微压痕/活跃度变化与后续可评估的轻量环境氛围；本表首版帧数只计道路 16 掩码 × 规划/施工中/完工，不含活跃度叠加与季节天气变体；是否纳入由样张评审决定（env-cloud-shadow 仅列 P2 可选）。 |
| F-07 | 队伍色表达方式待样张确认 | 待确认 | ART_DIRECTION 要求用旗帜、盾徽、衣领、屋脊饰带等可替换区域区分阵营（3–4 个高对比低饱和阵营色），不把整个建筑染成队伍色；本表不按 4 阵营重复绘制帧数，默认用可替换区域/染色实现，需在 M8-02 样张确认技术方案。 |
| F-08 | 面板与控件、音频不进本表 | 已确认 | 面板与控件由 React + DOM/CSS 实现（src/styles/components.css 与 mockups），不是出图资产；音频为独立族，由 M8-03 处理（docs/AUDIO_DIRECTION.md）。本表范围不含二者。 |
| F-09 | 农民葡萄作业与 src/content 缺口 | 待确认 | 农民（base:farmer）职业动作已细分为撒种子（sowSeeds）、收割（harvest）、摘葡萄（pickGrapes）、采葡萄（harvestGrapes）；但当前 src/content/goods.ts 无 base:grapes、src/content/buildings.ts 无葡萄园/葡萄架建筑，仅 mockups 有葡萄园/葡萄占位（icons.svg 有 icon-grapes），属于非货物/非内容占位。src/core/units/gather-task.ts 的 ROLE_GOODS.farmer 只有 [base:wheat]，阶段只有 to_node/harvesting/to_warehouse，无撒种/摘葡萄/采葡萄阶段；地图 resourceNodes 也无葡萄点。需由策划/P-4 或后续内容 Issue 决定葡萄与葡萄园是否进入首版内容；进入时同步 goods/buildings、gather-task 阶段与对应资产行（当前无 contentId 行），本 Issue 不改 src/content。 已另立 Issue #163。 |
| F-10 | 建筑状态与停工原因映射（core / 文档 / 资产表） | 待确认 | core domain.ts 的 BuildingStatus 为 foundation/waiting_materials/constructing/complete/stalled，共 5 个状态值，且生产/食堂/兵营的停工以 complete + stallReason 非空表达；本表视觉态据此定为 6 态（foundation/waiting_materials/constructing/complete/stalled/damaged），其中 damaged（损毁）仅见于 ART_DIRECTION 与 construction §7，core 无对应状态与触发机制，资产表保留为待确认态。core StallReason 共 9 值，ART_DIRECTION/UX_CONTROLS 只列 6 类，本表已补全 9 个状态图标并记录 F-02。 已另立 Issue #164。 |
| F-11 | 地形瓦片视觉范围与 src/content 不一致 | 待确认 | ROADMAP 与 ART_DIRECTION 提到草甸、麦田、翻耕土、水岸、树篱、果园等地面表现，但 src/content/terrain.ts 只有 4 个地形键（base:grass/rock/water/forest），versus-01 全部铺 base:grass，且无麦田/翻耕土/水岸/树篱/果园内容键与地形边角/自动拼接规则。本表按内容键覆盖 4 类地形瓦片（含水域 4 帧循环、草地/石地/林地变化）；其余地面类型待内容扩展后再补资产行，不凭空编造内容键。 |
| F-12 | 装备与兵种视觉范围待 P-4 锁定 | 待确认 | ART_DIRECTION 要求兵种轮廓可辨（长枪、弓、剑盾、骑兵等）并区分受击/倒地/溃退；当前 src/content/units.ts 战斗兵种仅 soldier/archer/knight 三种（加 base:recruit 新兵），装备只有 base:weapon 一种（equipment.ts 支持多装备 ID 数组），无长枪兵/骑兵/护甲等独立内容键。本表 combat-base 动作集已补 eat（Q-24）与 rout（士气溃退）；attack 按兵种表现为近战/射击，具体兵种与装备外观待 P-4 与原版核验后新增资产行。 |
| F-13 | 渲染层与快照未接入权威世界状态，正式资产无法使用 | 待确认 | src/contracts/snapshot.ts 的 WorldSnapshot 只有 tick/seed/mapId/stock/alerts/events/mode 等，不含地图、建筑状态、单位、道路、资源点与权威可见性；src/app/world-view.tsx 的 createMapEntities(map) 只从静态 map.startingBuildings/resourceNodes 生成实体且全部 atlasId=placeholder-building，createMapFog(map) 由起始建筑距离推导迷雾而非读取 core world.domain.map.visibility；src/render/renderer.ts 只加载 placeholder-ground-tile/placeholder-building/placeholder-fog，SCENE_LAYERS 中的 road/unit 图层未使用，无建筑状态切换、单位动作/朝向、资源点状态与迷雾权威数据。资产计划中的 6 态建筑、道路三态 16 掩码、角色 8 方向动作、资源点三态、9 类停工图标与迷雾三态目前都没有消费路径；需另立 Issue 在 M8-02/渲染接入前补齐。 已另立 Issue #162。 |
| F-14 | 资源点生长态当前不可达 | 待确认 | core ResourceNodeState 支持 remaining/max/regrowPerTick 与生长逻辑，但 src/app/game.ts 的 createInitialDomain 把所有资源点 regrowPerTick 设为 0，当前运行时不会进入生长态；资产表仍按 3 态（full/depleted/growing）规划，待 P-4 采集/生长数值与接入后启用。 |
| F-15 | 全部职业作业内容与代码/内容支撑审计 | 待确认 | 对 src/content/units.ts 全部 9 个角色逐一对照文档与代码：carrier/builder/woodcutter/miner 基本对齐（load/unload 无独立阶段；采集建筑未与 gather-task 绑定；miner 单一 workMine 未分矿种）；farmer 缺葡萄/葡萄园/播种—收割周期（F-09）；recruit 无前往兵营/换装过程表现；soldier 战斗回合无移动/攻击/受击/溃退状态字段且军队进食路径需确认；archer 与 knight 在正常玩法中不可达（学校白名单拒绝、兵营只产出 soldier、地图/AI 不生成），且无远程/骑兵等兵种机制；手册与 construction.md 附录提到的石匠、木匠、面包师、饲养员、屠夫、渔夫、冶炼工、铁匠等 8 类职业及对应建筑未进入 src/content，首版范围待 P-4 锁定。明细见本文件 §2 职业审计表。已另立 Issue #163。 |

## 10. 相关文档

- [asset-plan.json](asset-plan.json) · [首版里程碑方案](02-first-release.md) · [验收矩阵](verification-matrix.md) · [开放问题清单](open-questions.md)
- [美术方向](../ART_DIRECTION.md) · [美术与音频资产必经工序手册](art-pipeline.md) · [素材政策](../ASSET_POLICY.md) · [音频方向](../AUDIO_DIRECTION.md) · [路线图](../ROADMAP.md)
- [资产清单登记说明](../../assets/manifest/README.md) · [命名、术语与本地化基线](../design/04-naming-i18n.md) · [共享样式 token](../../src/styles/token.css) · [占位图标雪碧图](../../mockups/shared/icons.svg)
- [美术方向](../ART_DIRECTION.md) · [素材政策](../ASSET_POLICY.md) · [资产清单](../../assets/manifest/README.md) · [资产工序手册](art-pipeline.md)
- [计划审查意见（2026-12-28）](review-2026-12-28.md) · [计划第二轮审查意见（2026-12-28）](review-2026-12-28-round2.md)
