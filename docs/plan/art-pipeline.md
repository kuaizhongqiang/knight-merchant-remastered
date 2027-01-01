# 美术与音频资产必经工序手册

> 状态：实时跟踪 · 版本：v0.7 · 更新：2027-01-01
> 关联：Issue `#19`、Issue `#22`、Issue `#49`、Issue `#51` · 上位规则：[美术方向](../ART_DIRECTION.md)、[素材政策](../ASSET_POLICY.md)、[音频方向](../AUDIO_DIRECTION.md)、[路线图](../ROADMAP.md)
> 规则：任一资产未走完下列工序，不得标为 `approved`，不得进入首版发布包。
> 2026-12-28 第三轮修订（Issue `#51`）：Q-15b/Q-23/Q-25 已拍板，同步音频/图集/视觉回归分阶段锁定、施工中道路与停工原因口径。
> 2026-12-28 第四轮修订（Issue `#51`）：ADR-0006/0007/0008 已接受（2026-12-28）并生效；Q-20a=A 两步金币链写定，补充金矿/铸币厂建筑与中间产物/金币图标的资产范围。
> 2027-01-01 复审补充参考包（Issue `#202`–`#207`）：全建筑草模与逐栋占格（A）、原创 Shader+贴图风格探索（B）、25 角色草模与比例（C）、全地形与三态道路（D）、8 资源点/矿产三态（E）、30 货物堆放与搬运叠加（F）交付；运行时核心放置迁移与风格样张评审另列，见 §4.2–§4.7。
> 2027-01-01 比例标定（Issue `#193`，M8-02-0）：新增等距灰盒场景与参考图标定，锁定像素/格映射、建筑画布与占地、角色身高与门高、入口/锚点/挂点、光照阴影参数，可核验数值见 §4.1；比例标定不改变「参考图仅作标尺、不作为运行时资产」的边界。
> 2026-12-31 渲染接入（Issue `#162`）：步骤 8「引擎接入」的消费侧已由快照 `WorldSnapshot.world` + 分层渲染（ground/road/building/unit/fog/overlay）+ 资产计划 ID 选择与占位回退完成；M8-01（图集元数据与替换校验）与 M8-02（首批样张、正式资产量产）仍按原计划产出正式纹理并以稳定 ID 替换占位，不阻塞消费侧接入。

## 1. 工序清单

| 步骤 | 动作 | 产出与检查点 | 责任证据 |
| --- | --- | --- | --- |
| 1 | 参考与概念 | 时代与功能定位；只做原创草图，不对原作截图描图或重绘 | 概念说明、来源边界核查 |
| 2 | 灰度/线稿样张 | 轮廓、比例、占地与可读性 | 与地形/UI 组合的灰度截图 |
| 3 | 色彩与光照样张 | 统一色板、左上暖光/右下冷阴影、状态色不混队伍色 | 50% / 100% / 200% 组合场景截图 |
| 4 | 分层源文件 | PSD/Krita/Aseprite 等分层源文件与原始录音进入 `assets/source/`（Git LFS）；程序化纯色几何占位豁免分层源文件，`source_path` 指向生成脚本路径（见 [素材政策](../ASSET_POLICY.md) §3） | 源文件路径与 `git lfs ls-files`（占位为生成脚本路径） |
| 5 | 导出 | 透明 PNG/高质量 WebP；音频编码/采样率/声道/响度在 M8-03 首个音频资产落地时实测锁定（Q-15b=A，Issue `#51`） | `assets/runtime/` 导出路径与尺寸 |
| 6 | 图集与元数据 | 图集与底部锚点、逻辑占地、入口点、阴影范围、安全留白登记；图集单页尺寸与格式在 M8-01 图集管线接入/首批占位时锁定（Q-15b=A，Issue `#51`） | 元数据文件与引擎内命中检查 |
| 7 | 来源与许可证登记 | `assets/manifest/assets.json` 逐字段登记；许可证全文放 `assets/manifest/licenses/`，AI 辅助提示词放 `assets/manifest/prompts/` | `assets.json` 条目与证据路径 |
| 8 | 引擎接入 | 渲染层按稳定 ID 加载，精灵池/图集/剔除/深度排序符合 B3 预算 | PR 中的接入说明与运行结果 |
| 9 | 可读性评审 | 50%/100%/200% 截图；建筑状态、道路连通、单位兵种与队伍在 50% 下可辨；正文对比度 WCAG AA（适用于 UI 与文本类资产） | 评审清单勾选与截图 |
| 10 | 版本归档 | 资产替换时将旧条目置 `deprecated`，保留历史许可证证据 | `assets.json` 历史状态 |

## 2. 每族附加检查

 - **地形与道路**：自动拼接全集无断缝；连通/断路状态在 50% 缩放下可辨；未完工/施工中道路状态按 Q-23=A（Issue `#51`）启用。
- **建筑**：地基、施工中、运转、停工（缺料/缺工/缺工（用餐）/缺食物（缺粮）/断路/满仓）、损毁状态轮廓与色温可区分；入口位置不得由美术擅自更改（见 [ART_DIRECTION.md](../ART_DIRECTION.md) 占地与入口）。
- **金币链（Q-20a=A，Issue `#51`）**：金矿（采集建筑）、铸币厂（加工建筑）与中间产物、金币货物图标按两步链（金矿资源点→金矿→铸币厂→金币）列入计划；中间产物命名/数值待 P-4；金币按 Q-20=C 为普通货物（占仓库容量、逐件搬运）。
- **角色**：8 方向、持物侧与武器侧不穿帮；脚底锚点与动画首尾帧无抖动、无滑步。
- **UI 与图标**：世界内与 UI 同物品颜色/形状一致；状态不只靠颜色表达。
- **音频**：分类用途明确；不叠加失真；无原作音频或其变调/重混（见 [音频方向](../AUDIO_DIRECTION.md)）。

## 3. 合规红线

- 没有来源记录即没有授权；来源不明、描摹、未授权下载、对在世艺术家风格的直接模仿一律拒绝。
- AI 辅助素材须记录工具名/版本、日期、提示词摘要、输出文件与人工修改，不能直接批量灌入正式内容。
- 引入第三方资产同步更新 [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md)；大文件走 Git LFS，不手工修改 LFS 指针。

## 4. 实时状态

| 阶段 | 状态 | 说明 |
| --- | --- | --- |
| 临时占位 | 未开始 | 随 B3 启动，须同样登记来源（文件存在后登记 `assets.json`：`status: planned`、`stage: placeholder`；基础校验由 M2-00 的 `validate-assets.mjs` 覆盖）；M2-04 只做渲染冒烟，不建占位视觉基线（Q-15b=A，Issue `#51`） |
| 首批正式样张 | 进行中 | M8-02-0 灰盒（#193）与复审补充参考包 #202–#207 已交付（§4.1–§4.7：占格/Shader/贴图/全角色/全地形/资源/货物参考）；正式风格样张与评审（M8-02）仍待产出，评审通过时确定视觉回归阈值与基线管理（Q-15b=A，Issue `#51`；正式基线只建一次、占位不复用） |
| 首版量产 | 未开始 | 逐件清单见 [assets-inventory](assets-inventory.md) |

### 4.1 等距比例标定灰盒（M8-02-0 / Issue #193）

**产出与复现**

- 源场景：`assets/source/reference/scene-blockout.blend`（Git LFS）；生成脚本：`assets/source/reference/generate-scene-blockout.py`；目录说明与数据隔离用法：`assets/source/reference/README.md`。
- 参考图（仅作标尺，不代表最终风格，**不作为运行时资产、不进入运行时资产清单与发布包**，路径均在 `assets/source/reference/`）：`reference-topdown.png`（俯视占地图 1600×1200）、`reference-characters-8dir.png`（角色 8 方向图 1706×868）、`reference-characters-three-view.png`（正面/侧面/背面三视图 746×868）、`reference-scene-50.png`（640×360）、`reference-scene-100.png`（1280×720）、`reference-scene-200.png`（2560×1440）。
- Blender 版本：Blender 5.3.1（build hash `6dba84d904e6`，Windows 实测；脚本使用 `bpy` 标准 API 与 Cycles CPU）。版本与用法同时写入 `.blend` 内文本 `README_blockout.txt`、`blockout_measurements.json` 与本文件。
- 一键重建（隔离并发运行：`--factory-startup` + 独立 Blender 用户目录/临时目录；脚本自身创建唯一临时目录，输出经唯一临时文件后原子替换，不与其它 agent 的 Blender 实例共享配置、临时文件或中间产物）：

```bash
RUN_DIR="$(mktemp -d /tmp/kmr-blender-193-XXXXXX)"
mkdir -p "$RUN_DIR"/{userres,config,scripts,ext,data,tmp}
BLENDER_USER_RESOURCES="$RUN_DIR/userres" \
BLENDER_USER_CONFIG="$RUN_DIR/config" \
BLENDER_USER_SCRIPTS="$RUN_DIR/scripts" \
BLENDER_USER_EXTENSIONS="$RUN_DIR/ext" \
BLENDER_USER_DATAFILES="$RUN_DIR/data" \
TMP="$RUN_DIR/tmp" TEMP="$RUN_DIR/tmp" \
blender --factory-startup --background --python-exit-code 1 \
  --python assets/source/reference/generate-scene-blockout.py -- \
  --out assets/source/reference
```

- 场景内容（全部为脚本确定性生成的原创基本几何体与程序化纯色材质，无第三方模型/材质包/贴图/HDRI/字体，无生成式 AI 模型或贴图）：10×7 格草地地形（每格单独可见菱形瓦片）、1 段 7 格直线道路（`y=3`，`x=1..7`）、仓库 1 栋（`base:warehouse`，2×2 格，tiles (2,1)-(3,2)）、民居 1 栋（以 `base:farm` 农舍代表，2×2 格，tiles (5,1)-(6,2)）、静态人偶 3 个（搬运工 tile(3,4)、士兵 tile(1,3)、建筑工 tile(6,4)）、道具 3 件（树 tile(0,2)、货堆 tile(4,2)、2 格麦田 tiles (0,4)-(1,4)）。仓库与农舍各展示 1 个 2×2 格占地图元。

**像素 / 格映射与相机（2× 源尺寸；1× 基准导出为一半）**

| 项目 | 标定值 |
| --- | --- |
| 投影 | 2:1 等距（菱形宽:高 = 2:1），**正交相机**，固定朝向，无透视消失点 |
| 相机姿态 | 仰角 30°、方位角 45°（位于目标东南上方）；Blender 坐标 X=东、Y=北、Z=上；相机基向量 right=(√2/2, √2/2, 0)、up=(-√2/4, √2/4, √3/2)、to_camera=(√6/4, -√6/4, 1/2) |
| 单格菱形 | 2× 源 **256×128 px**；1× 基准导出 **128×64 px** |
| 世界单位 | 1 世界单位 = 1 格边长；2× 源水平像素密度 128√2 ≈ 181.019 px/单位（1× 为 64√2 ≈ 90.510）；+Z 竖直每单位投影 64√6 ≈ 156.767 px（2×） |
| 场景截图取景 | 100%：1280×720（`ortho_scale` = 10√2 ≈ 14.142 世界单位，1 格 = 128×64 px）；50%：640×360（1 格 = 64×32 px）；200%：2560×1440（1 格 = 256×128 px）；三者取景相同 |

**建筑画布 512×512 与逻辑占地关系**

- 计划 `frameSize` **512×512** 为 2× 源（1× 导出 256×256）。逻辑占地 2×2 格 = 2×2 格菱形 **512×256 px**（2× 源；1× 为 256×128 px），菱形四顶点画布坐标：上 (256,192)、右 (512,320)、下 (256,448)、左 (0,320)。2×2 占地宽度恰好等于画布宽度，是无水平安全留白的几何基线；实际建筑墙体/屋顶在占地内缩进（仓库墙体内缩 0.12 格、屋顶水平外沿最远 x≈497.9/14.1 px，即左右安全留白 ≥14 px；顶部安全留白 ≥14 px；锚点以下底部留白 64 px）。
- 锚点「占地底部中心」：画布像素 **(256, 448) px = 归一化 (0.5000, 0.8750)**。
- 入口挂点 `entrance`：`entranceOffset=(0,2)` 的入口格位于建筑南侧（屏幕左下）第二行；该入口格与逻辑占地共享边的中点为画布 **(64, 352) px = (0.1250, 0.6875)**（入口格中心投影落在画布 x=0 边界、不在画布内，因此入口挂点取共享边中点）。
- 仓库（`building-warehouse`）：墙体檐口高 1.42、屋脊高 1.58、门高 **1.35 世界单位**（2× 投影 211.6 px）；门高 / 角色身高 = 1.35 / 1.10 = 1.2273 ≈ **1.23 个角色高**（在 1.1–1.3 约定内）；`sign` 状态/队伍标识挂点取屋脊顶点 (256, 72.3 px) 上方 18 px 的 **(256, 54.3) px = (0.5000, 0.1061)**。
- 民居（以 `building-farm` 农舍代表）：墙体檐口高 1.30、屋脊高 1.40、门高 **1.23 世界单位**（2× 投影 192.8 px）；门高 / 角色身高 = 1.23 / 1.10 = 1.1182 ≈ **1.12 个角色高**；`sign` 挂点 = **(256, 82.5) px = (0.5000, 0.1612)**（屋脊顶点上方 18 px）。仓库屋脊（1.58）明显高于民居（1.40），墙体投影宽 1.76 格 vs 1.30 格（约 +35%）。

**角色画布 192×256 与身高 / 挂点**

- 计划 `frameSize` **192×256** 为 2× 源（1× 导出 96×128）。
- 角色身高（脚底到头顶，不含手持工具/长矛）：**1.10 世界单位 = 172.4 px（2×）/ 86.2 px（1×）**，头身比约 1:6.1；头顶像素 y = 63.6 px。
- 脚底中心锚点：画布像素 **(96, 236) px = 归一化 (0.5000, 0.921875)**；底部留白 20 px；顶部可容纳装备至 1.505 单位（236 px），士兵长矛尖最高 1.425 单位（223.4 px，距画布上缘约 12.6 px）。
- `carry` 背负/手持挂点：肩背高度 0.72 世界单位 → 画布像素 **(96, 123.1) px = (0.5000, 0.4810)**。
- `head` 头顶状态标识挂点：头顶（y = 63.6 px）上方约 15.6 px → 画布像素 **(96, 48) px = (0.5000, 0.1875)**。
- 三个静态人偶（搬运工/建筑工/士兵）共用 192×256 脚底锚点与挂点；8 方向（N/NE/E/SE/S/SW/W/NW）在固定相机下只旋转人偶不镜像相机，朝向角以 0°=南（-Y）、90°=东（+X）计。

**光照与阴影**

- 主光：左上方暖光太阳光，世界方向自西（-X、屏幕左上）射向东（+X），太阳高度角 **45°**（Blender sun travel = (+0.707107, 0, -0.707107)）；环境光为低饱和板岩蓝灰冷光（名义 #5B6B73），无第二方向光源。
- 阴影方向与长度：阴影投向地面 **+X** 方向，即屏幕**右下**，沿 2:1 等距斜率（每向右 2 px 下落 1 px，斜率 1:2）；地面阴影长度 = 物体高度 × **1.0**（tan45° = 1）。
- 2× 源像素换算：物体每 1 世界单位高度，阴影屏幕位移 **(+128, +64) px**，投影长度 64√5 ≈ **143.1 px**（1× 为 (+64,+32) px、71.6 px）。
- 示例：角色高 1.10 → 阴影地面长 1.10 单位，屏幕位移 (+140.8, +70.4) px（长度 157.4 px）；仓库屋脊高 1.58 → 地面长 1.58 单位，屏幕位移 (+202.2, +101.1) px（长度 226.1 px）；仓库门高 1.35 → 位移 (+172.8, +86.4) px。

**回写与仍待校准项**

- 已回写 `asset-plan.json`（锚点/挂点状态「已校准（#193）」、移除对应行的「待样张校准」）：`building-warehouse`、`building-farm`（锚点 0.5,0.875；入口 0.125,0.6875；sign 0.5,0.1061 / 0.5,0.1612）、`unit-carrier`/`unit-builder`/`unit-soldier`（脚底 0.5,0.921875；carry 0.5,0.4810；head 0.5,0.1875）、`terrain-grass` 与 `road-complete`（菱形中心 0.5,0.5，画布 256×128）。
- 未确定项仍标「待校准」/「待样张校准」：其余建筑/角色/资源/货物/图标计划行，叠加层 256×256 帧尺寸与帧数（F-19），搬运叠加取舍（F-20），队伍色表达（F-07），道路活跃度/季节天气（F-06），图集单页/压缩与视觉回归阈值（F-04/F-05）等。
- 灰盒参考图只作比例、入口、锚点与光照标尺，**不是最终美术风格**；正式精灵仍需按 `docs/ART_DIRECTION.md` 风格化重绘/渲染，不由灰盒直接导出。资产登记见 `assets/manifest/assets.json`（`reference-scene-blockout`、`reference-scene-blockout-figures`，原创 MIT，`status: planned`、`stage: sample`，`ai_assisted: false`）。


### 4.2 全建筑草模与逐栋占地/画布校准（M8-02-0-A / Issue #202）

- 过程资产：`assets/source/reference/buildings/`（`generate-buildings-blockout.py`、`buildings-blockout.blend`、`buildings-measurements.json`、`reference-buildings-topdown.png`、`reference-buildings-catalog.png`、`reference-buildings-scene-50/100/200.png`、`README.md`）。
- 28/28 栋建筑全部建模；占格采用 KMR `HOUSE_DAT_X[*].PlanYX` 4×4 占格掩码对照（1=占用格、2=门口格；**KMR 事实，非原版定论，原版合法核验仍待 Q-18**），我方原创 `base:mint`/`base:smelter` 为设计占格（3×3 / 4×2，待评审）。
- 画布规则（参考建议，按方形 `size=max(512,(W+H)×128)` 取 2× 源像素）：`512×512`（2×2/3×1 等）、`640×640`（3×2）、`768×768`（3×3/4×2）、`896×896`（4×3）、`1024×1024`（4×4）；锚点统一为画布底部顶点 `(0.5000,0.8750)`；入口为门口格南侧共享边中点；sign 为屋脊顶点上方 18px。仓库实测 `768×768`、入口 `(0.25,0.75)`、sign `(0.5,0.1219)`；农舍 `896×896`、入口 `(0.1429,0.6964)`、sign `(0.5,0.2812)`；兵营 `1024×1024`（4×4/16 格）等。
- **运行时差异（重要）**：`src/content/buildings.ts` 28 栋仍全部为历史占位 `2×2`/入口 `(0,2)`；本参考包把核定占格写入 `asset-plan.json` 各行的 `referenceFootprint` 与 `frameSize/anchor/hangPoints`。核心放置规则/地图测试迁移（非矩形掩码或边界框）不在本参考包内，需另开 core Issue 处理，避免把玩法放置规则与美术参考混在同一变更。
- 参考命令（数据隔离见 §4.1）：`BLENDER_USER_*` 隔离后执行 `blender --factory-startup --background --python-exit-code 1 --python assets/source/reference/buildings/generate-buildings-blockout.py`。

| 建筑 contentId | 标签 | bbox | 占格数 | doorCell | 画布@2x | 入口归一化 | sign归一化 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `base:warehouse` | WAREHOUSE | 3×3 | 9 | [1, 2] | 768×768 | (0.25,0.75) | (0.5,0.1219) |
| `base:sawmill` | SAWMILL | 4×2 | 8 | [1, 1] | 768×768 | (0.0833,0.6667) | (0.5,0.2546) |
| `base:mill` | MILL | 3×2 | 6 | [1, 1] | 640×640 | (0.2,0.725) | (0.5,0.1192) |
| `base:bakery` | BAKERY | 3×3 | 9 | [2, 2] | 768×768 | (0.4167,0.8333) | (0.5,0.2546) |
| `base:woodcutter_hut` | WOODCUTTER HUT | 3×2 | 6 | [2, 1] | 640×640 | (0.4,0.825) | (0.5,0.1805) |
| `base:farm` | FARM | 4×3 | 12 | [1, 2] | 896×896 | (0.1429,0.6964) | (0.5,0.2812) |
| `base:quarry` | QUARRY | 3×2 | 6 | [1, 1] | 640×640 | (0.2,0.725) | (0.5,0.2662) |
| `base:gold_mine` | GOLD MINE | 2×1 | 2 | [1, 0] | 512×512 | (0.375,0.8125) | (0.5,0.2849) |
| `base:school` | SCHOOL | 3×3 | 9 | [1, 2] | 768×768 | (0.25,0.75) | (0.5,0.2239) |
| `base:barracks` | BARRACKS | 4×4 | 16 | [1, 3] | 1024×1024 | (0.1875,0.7188) | (0.5,0.2936) |
| `base:canteen` | CANTEEN (INN) | 4×3 | 11 | [1, 2] | 896×896 | (0.1429,0.6964) | (0.5,0.2812) |
| `base:iron_smithy` | IRON SMITHY | 4×2 | 8 | [2, 1] | 768×768 | (0.25,0.75) | (0.5,0.2546) |
| `base:weapon_smithy` | WEAPON SMITHY | 4×2 | 8 | [1, 1] | 768×768 | (0.0833,0.6667) | (0.5,0.2546) |
| `base:coal_mine` | COAL MINE | 3×2 | 6 | [1, 1] | 640×640 | (0.2,0.725) | (0.5,0.2662) |
| `base:iron_mine` | IRON MINE | 3×1 | 3 | [1, 0] | 512×512 | (0.125,0.6875) | (0.5,0.2224) |
| `base:fisherman_hut` | FISHERMAN HUT | 3×2 | 5 | [0, 1] | 640×640 | (0.0,0.625) | (0.5,0.1805) |
| `base:armor_smithy` | ARMOR SMITHY | 4×3 | 10 | [1, 2] | 896×896 | (0.1429,0.6964) | (0.5,0.3075) |
| `base:stables` | STABLES | 4×3 | 12 | [2, 2] | 896×896 | (0.2857,0.7679) | (0.5,0.2812) |
| `base:metallurgist_shop` | METALLURGIST | 3×3 | 9 | [1, 2] | 768×768 | (0.25,0.75) | (0.5,0.2546) |
| `base:swine_farm` | SWINE FARM | 4×3 | 11 | [3, 2] | 896×896 | (0.4286,0.8393) | (0.5,0.3075) |
| `base:watchtower` | WATCHTOWER | 2×2 | 4 | [1, 1] | 512×512 | (0.375,0.8125) | (0.5,-0.4206) |
| `base:weapons_workshop` | WEAPONS WORKSHOP | 4×2 | 8 | [1, 1] | 768×768 | (0.0833,0.6667) | (0.5,0.2546) |
| `base:armory_workshop` | ARMORY WORKSHOP | 3×3 | 8 | [0, 2] | 768×768 | (0.0833,0.6667) | (0.5,0.2546) |
| `base:butchery` | BUTCHERY | 3×3 | 8 | [2, 2] | 768×768 | (0.4167,0.8333) | (0.5,0.2546) |
| `base:tannery` | TANNERY | 3×2 | 6 | [1, 1] | 640×640 | (0.2,0.725) | (0.5,0.1805) |
| `base:vineyard` | VINEYARD | 3×2 | 6 | [2, 1] | 640×640 | (0.4,0.825) | (0.5,0.1805) |
| `base:mint` | MINT (custom) | 3×3 | 9 | [1, 2] | 768×768 | (0.25,0.75) | (0.5,0.2546) |
| `base:smelter` | SMELTER (custom) | 4×2 | 8 | [1, 1] | 768×768 | (0.0833,0.6667) | (0.5,0.2546) |

### 4.3 美术风格探索：原创 Shader 节点与贴图（M8-02-0-B / Issue #203）

- 过程资产：`assets/source/reference/style-exploration/`：`generate-style-textures.mjs`（确定性原创贴图生成）、`generate-style-exploration.py`、`style-exploration.blend`（A）/`style-exploration-B.blend`（B）、`textures/*.png`（13 张原创 256×256 贴图：paper/wood/plaster/roof_tiles/thatch/stone/grass/soil/water/metal/gold/cloth/ink_hatch，Git LFS）、`style-A/B-50/100/200.png`、`style-swatches-A/B.png`、`style-lineart-A.png`、`style-exploration-measurements.json`、`README.md`。
- **真实 Shader 编辑**：每种材质由自定义节点树组成（`Texture Coordinate -> Mapping -> Image Texture` + `Noise -> ColorRamp -> MixRGB` 斑驳 + `ink_hatch` 叠加（方向 A）+ `Hue/Saturation` + `Bump` + `Principled BSDF`）；方向 A 约 13 节点/材质，方向 B 约 11 节点/材质；A/B 各 13 类以上材质；`.blend` 中可检查节点树与贴图。
- **两个风格方向对比**（同一构图：地形/水岸/麦田/三栋建筑/三角色/货堆/矿堆）：
  - A「Tapestry & Ink」：较强木刻/挂毯质感、ink_hatch 叠层、较深轮廓与暖色；50/100/200 输出 `style-A-50/100/200.png`。
  - B「Illuminated Wash」：较低饱和度对比、柔和色洗、较亮暖光；`style-B-50/100/200.png`。
- 附加：`style-swatches-A/B.png` 16 个材质球+色板 hex 对照；`style-lineart-A.png` 灰度/线稿研究；后续 #194/#195/#196 以评审选定方向为风格卡基准。
- 复现：`node assets/source/reference/style-exploration/generate-style-textures.mjs` 后运行 Blender 脚本；Blender 5.3.1（build 6dba84d904e6）。

### 4.4 全部 25 单位草模与比例对照（M8-02-0-C / Issue #204）

- 过程资产：`assets/source/reference/characters/`：`generate-characters-blockout.py`、`characters-blockout.blend`、`characters-measurements.json`、`reference-characters-lineup.png`、`reference-characters-three-view-front-S/side-E/back-N.png`、`reference-characters-8dir-1..5.png`、`reference-characters-all-scene-50/100/200.png`、`README.md`。
- 覆盖 25/25 单位：14 平民（carrier/builder/stonemason/woodcutter/carpenter/farmer/baker/animal_breeder/butcher/fisherman/metallurgist/blacksmith/miner/recruit）+ 9 军事（militia/axe_fighter/sword_fighter/bowman/crossbowman/lance_carrier/pikeman/scout/knight）+ 2 兼容（soldier/archer）；每个均有原创工具/帽型/围裙/负重/武器/盾/坐骑识别特征。
- 比例：全体人形基准身高 1.10 世界单位（172.4 px@2x），头身比约 1:5.5；参考人物 8 方向不镜像、三视图、同框身高标尺与仓库/农舍门高对照。`base:knight`/`base:scout` 按 `MOUNTED_COMBAT_ROLES` 以骑乘草模呈现（马+骑手总高 1.92 单位），因 192×256 画布上缘余量 236 px（1.505 单位）不足，参考包将两骑乘单位画布定为 **256×384 @2x**（脚底 128,354 = (0.5,0.921875)，carry (0.5,0.2932)，head (0.5,0.0974)）；其余 23 单位为 192×256（脚底 (0.5,0.921875)、carry (0.5,0.4810)、head (0.5,0.1875)）。装备超长武器（长矛/长枪/长弓）采用斜持/长度约束并记录于测量 JSON。
- 测量/计划：25 行 `unit-*` 已回写 `asset-plan.json`（状态「已校准（#204）」）；风格与动作帧由 #195/#199 继续。

| contentId | role | 分组 | 工具/装备 | 画布@2x | 脚底归一化 | carry归一化 | head归一化 | 骑乘 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `base:carrier` | carrier | civilian | — | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:builder` | builder | civilian | mallet | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:stonemason` | stonemason | civilian | hammer | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:woodcutter` | woodcutter | civilian | axe | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:carpenter` | carpenter | civilian | saw | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:farmer` | farmer | civilian | sickle | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:baker` | baker | civilian | basket | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:animal_breeder` | animal_breeder | civilian | staff | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:butcher` | butcher | civilian | cleaver | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:fisherman` | fisherman | civilian | rod | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:metallurgist` | metallurgist | civilian | tongs | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:blacksmith` | blacksmith | civilian | hammer | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:miner` | miner | civilian | pick | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:recruit` | recruit | civilian | — | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:militia` | militia | military | sword | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:axe_fighter` | axe_fighter | military | axe | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:sword_fighter` | sword_fighter | military | sword | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:bowman` | bowman | military | bow | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:crossbowman` | crossbowman | military | crossbow | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:lance_carrier` | lance_carrier | military | lance | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:pikeman` | pikeman | military | pike | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:scout` | scout | military | staff | 256×384 | 0.5,0.921875 | 0.5,0.2932 | 0.5,0.0974 | yes |
| `base:knight` | knight | military | sword | 256×384 | 0.5,0.921875 | 0.5,0.2932 | 0.5,0.0974 | yes |
| `base:soldier` | soldier | compat | spear | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |
| `base:archer` | archer | compat | bow | 192×256 | 0.5,0.921875 | 0.5,0.481 | 0.5,0.1873 | no |

### 4.5 全地形与道路示意（M8-02-0-D / Issue #205）

- 过程资产：`assets/source/reference/terrain/`：`generate-terrain-blockout.py`、`terrain-blockout.blend`、`terrain-measurements.json`、`reference-terrain-scene-50/100/200.png`、`reference-terrain-variants.png`、`reference-terrain-roads.png`、`README.md`。
- 4 个现有内容地形全部变体：`base:grass`（a/b/c/d）、`base:rock`（a/b）、`base:water`（4 相位水波，walkable/buildable=false）、`base:forest`（a/b，可走不可建）；统一 256×128@2x（128×64@1x）、菱形中心锚点 (0.5,0.5)。
- 文档出现但无内容键的扩展提案（明确标注「无内容键，F-11 待确认」，不改 `src/content/terrain.ts`）：麦田/麦黄、翻耕土、水岸/河岸、树篱、果园/葡萄架、菜畦、夯土路、碎石路；并补充草地↔石地↔水域↔林地等接缝/水岸示意。
- 道路：`planned`/`constructing`/`complete`（Q-23=A）各 16 个 4 向掩码（N=1/E=2/S=4/W=8，斜向阶梯不直连对角），3×16=48 图版；planned 以虚线+木桩、constructing 以半铺土路+石料堆、complete 以夯土/碎石+车辙区分；50% 可辨。
- 回写：`terrain-grass/rock/water/forest` 与 `road-complete/constructing/planned` 锚点状态「已校准（#205）」；F-11 更新为已覆盖视觉示意、内容键扩展仍待确认。

### 4.6 资源点与矿产样式草模（M8-02-0-E / Issue #206）

- 过程资产：`assets/source/reference/resources/`：`generate-resources-blockout.py`、`resources-blockout.blend`、`resources-measurements.json`、`reference-resources-sheet.png`（8 类型×3 态）、`reference-resources-minerals.png`（4 类矿产特写）、`reference-resources-topdown.png`（1 格占地/锚点/采集点）、`reference-resources-scene-50/100/200.png`、`README.md`。
- 8 类资源点×3 态（full/growing/depleted，24 配置）：wood（树/树苗/树桩）、wheat（麦田/幼苗/茬地）、stone、gold_ore（金脉/金块）、iron_ore（赤铁矿/铁锭带）、coal（煤块/高光煤层）、grapes（藤架/葡萄/空架）、fish（水面鱼影/涟漪）；矿产 4 类通过轮廓/材质/颜色共同区分，非仅换色；耗尽态有碎屑/残坑/残脉。
- 规格：1 格占地（1×1 tile）、256×256@2x、底部居中锚点 (0.5,0.9)、harvest 挂点 (0.5,0.72)（顶视图粉/黄标记）；8 行 `resource-*` 回写「已校准（#206）」；采集/生长数值仍按 F-14/P-4，不擅自定数值。

### 4.7 货物堆放与世界精灵草模（M8-02-0-F / Issue #207）

- 过程资产：`assets/source/reference/goods/`：`generate-goods-blockout.py`、`goods-blockout.blend`、`goods-measurements.json`、`reference-goods-world-sheet.png`（30 货物 128×128@2x 世界精灵画框+锚点/图标映射）、`reference-goods-piles-sheet.png`（单件/成堆）、`reference-goods-carry-sheet.png`（30 货物搬运叠加）、`reference-goods-scene-50/100/200.png`（货场 30 货物全量）、`README.md`。
- 30/30 货物全部原创草模（原木、木板、石堆、小麦、面粉袋、面包篮、金/铁矿石、金堆、铁锭、武器捆、煤堆、酒桶、皮革卷、香肠、猪、生皮、盾垛、皮甲/铁甲、手斧/长剑/长矛/长枪/长弓/弩、马、鱼筐、葡萄篮），单件与堆叠/货堆两级；世界精灵 128×128@2x，世界锚点 (0.45,0.82)、UI 图标中心 (0.5,0.5)；搬运叠加按 carry 挂点 (0.5,0.4810) 验证 30 货物均可叠加，保留 `walk_booty`/`walk_booty2` 映射（F-20 最终由样张评审确认）。
- 回写：30 行 `good-*` 锚点/悬点状态「已校准（#207）」，不改 236 行/6724 帧计划规模；不新增运行时堆叠层级资产行（如评审需要另开）。
- **货物-图标-资源一致性**：30 货物与 `mockups/shared/icons.svg` 的 `icon-*`、8 资源点的世界形态/色板按 `docs/design/05-ui-style-baseline.md` §6 对照（sheet 标注 icon）；同物品世界/UI 颜色形状一致。

| contentId | 资产 ID | 图标 | 搬运步态 |
| --- | --- | --- | --- |
| `base:wood` | `good-wood` | icon-log | walk_booty |
| `base:stone` | `good-stone` | icon-stone | walk_booty2 |
| `base:plank` | `good-plank` | icon-plank | walk_booty |
| `base:wheat` | `good-wheat` | icon-wheat | walk_booty2 |
| `base:flour` | `good-flour` | icon-flour | walk_booty2 |
| `base:bread` | `good-bread` | icon-bread | walk_booty |
| `base:gold_ore` | `good-gold-ore` | icon-gold-ore | walk_booty2 |
| `base:gold` | `good-gold` | icon-gold | walk_booty |
| `base:iron_ore` | `good-iron-ore` | icon-iron-ore | walk_booty2 |
| `base:iron` | `good-iron` | icon-iron | walk_booty2 |
| `base:weapon` | `good-weapon` | icon-sword | walk_booty |
| `base:coal` | `good-coal` | icon-coal | walk_booty2 |
| `base:wine` | `good-wine` | icon-wine | walk_booty |
| `base:leather` | `good-leather` | icon-leather | walk_booty |
| `base:sausage` | `good-sausage` | icon-sausage | walk_booty |
| `base:pig` | `good-pig` | icon-pig | walk_booty2 |
| `base:skin` | `good-skin` | icon-skin | walk_booty |
| `base:wooden_shield` | `good-wooden-shield` | icon-shield | walk_booty |
| `base:long_shield` | `good-long-shield` | icon-shield | walk_booty |
| `base:leather_armor` | `good-leather-armor` | icon-leather-armor | walk_booty |
| `base:iron_armament` | `good-iron-armament` | icon-iron-armament | walk_booty2 |
| `base:handaxe` | `good-handaxe` | icon-axe | walk_booty |
| `base:longsword` | `good-longsword` | icon-sword | walk_booty |
| `base:lance` | `good-lance` | icon-lance | walk_booty |
| `base:pike` | `good-pike` | icon-pike | walk_booty |
| `base:longbow` | `good-longbow` | icon-bow | walk_booty |
| `base:crossbow` | `good-crossbow` | icon-crossbow | walk_booty |
| `base:horse` | `good-horse` | icon-horse | walk_booty2 |
| `base:fish` | `good-fish` | icon-fish | walk_booty |
| `base:grapes` | `good-grapes` | icon-grapes | walk_booty |

## 相关文档

- [资产逐件清单](assets-inventory.md) · [资产清单](../../assets/manifest/README.md) · [素材政策](../ASSET_POLICY.md)
- [美术方向](../ART_DIRECTION.md) · [音频方向](../AUDIO_DIRECTION.md) · [验收矩阵](verification-matrix.md)
- [计划审查意见（2026-12-28）](review-2026-12-28.md)
