# M8-02-0 等距比例标定灰盒（Issue #193）

> 状态：参考标尺（`status: planned`、`stage: sample`，不是最终风格，不作为运行时资产，不进入运行时资产清单与发布包）· 日期：2027-01-01
> 关联：Issue `#193`、[美术与音频资产必经工序手册](../../../docs/plan/art-pipeline.md) §4.1、[美术方向](../../../docs/ART_DIRECTION.md)、[素材政策](../../../docs/ASSET_POLICY.md)

## 文件

| 文件 | 尺寸 / 说明 |
| --- | --- |
| `generate-scene-blockout.py` | 可复现 Blender Python 生成脚本（原创基本几何体与程序化纯色材质） |
| `scene-blockout.blend` | Git LFS；Blender 5.3.1 场景源文件，内含文本 `README_blockout.txt` 与 `blockout_measurements.json` |
| `reference-topdown.png` | 1600×1200；俯视占地图（2×2 占地、入口、脚底锚点、sign 计划投影、道具与比例尺） |
| `reference-characters-8dir.png` | 1706×868；搬运工/建筑工/士兵 × 8 方向（192×256 单格，2× 源）与脚底/carry/head 参考线 |
| `reference-characters-three-view.png` | 746×868；三名角色正面（S）/ 侧面（E）/ 背面（N）三视图 |
| `reference-scene-50.png` | 640×360；组合场景 50%（1 格 = 64×32 px） |
| `reference-scene-100.png` | 1280×720；组合场景 100%（1 格 = 128×64 px） |
| `reference-scene-200.png` | 2560×1440；组合场景 200%（1 格 = 256×128 px） |

可核验数字（像素/格、建筑画布 512×512 与 2×2 占地、门高/角色身高、入口/锚点/挂点画布坐标、光照与阴影方向/长度）以 [art-pipeline.md](../../../docs/plan/art-pipeline.md) §4.1 为准；`scene-blockout.blend` 的 `blockout_measurements.json` 文本与其一致。

## 复审补充参考包（#202–#207）

| 目录 / 子 Issue | 脚本 | 过程资产与参考图 |
| --- | --- | --- |
| `buildings/`（#202 全建筑草模与占格） | `generate-buildings-blockout.py` | `buildings-blockout.blend`、`buildings-measurements.json`、`reference-buildings-topdown/catalog/scene-50/100/200.png` |
| `style-exploration/`（#203 Shader/贴图风格） | `generate-style-textures.mjs` + `generate-style-exploration.py` | `style-exploration.blend`、`style-exploration-B.blend`、`textures/*.png`(13)、`style-A/B-50/100/200.png`、`style-swatches-A/B.png`、`style-lineart-A.png` |
| `characters/`（#204 25 单位比例） | `generate-characters-blockout.py` | `characters-blockout.blend`、`characters-measurements.json`、`reference-characters-lineup/three-view-*/8dir-*/all-scene-*.png` |
| `terrain/`（#205 全地形与道路） | `generate-terrain-blockout.py` | `terrain-blockout.blend`、`terrain-measurements.json`、`reference-terrain-scene-50/100/200/variants/roads.png` |
| `resources/`（#206 资源点与矿产） | `generate-resources-blockout.py` | `resources-blockout.blend`、`resources-measurements.json`、`reference-resources-sheet/minerals/topdown/scene-*.png` |
| `goods/`（#207 货物堆放） | `generate-goods-blockout.py` | `goods-blockout.blend`、`goods-measurements.json`、`reference-goods-world-sheet/piles-sheet/carry-sheet/scene-*.png` |

公共代码 `reference_common.py` 提供共享材质/Shader 节点、原创贴图加载与几何/相机/渲染辅助；全部子包沿用上面的 Blender 5.3.1 与隔离命令（将脚本路径替换为对应目录脚本即可），全部为 `planned/sample` 参考资产、不进入运行时。

## Blender 版本与用法

- 实测版本：Blender **5.3.1**（build hash `6dba84d904e6`，Windows 平台；使用 `bpy` 标准 API 与 Cycles CPU 渲染）。
- 在仓库根目录执行（`--out` 默认即脚本所在目录）：

```bash
blender --factory-startup --background --python-exit-code 1 \
  --python assets/source/reference/generate-scene-blockout.py -- \
  --out assets/source/reference
```

- 并发/数据隔离：脚本每次运行创建唯一临时目录（`kmr-blockout-193-<pid>-*`），所有输出先写入带 `pid` + 随机 token 的隐藏临时文件再原子替换目标文件，不修改其它目录或其它 Blender 进程的文件。多人/多 agent 同时在本机运行无头 Blender 时，建议为 Blender 指定独立用户目录与系统临时目录（避免共享用户配置/缓存/临时文件）：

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

## 内容与来源

- 场景由脚本生成：10×7 格草地地形、7 格道路（`y=3`，`x=1..7`）、2×2 仓库（`base:warehouse`）、2×2 民居（以 `base:farm` 农舍代表）、静态人偶（搬运工/建筑工/士兵）、道具（树/货堆/2 格麦田）。
- 全部几何为原创基本体（立方体、圆柱、圆锥、球体及脚本网格），材质为程序化纯色 Principled BSDF，无任何外部模型、材质包、贴图、HDRI、字体或生成式 AI 模型/贴图。
- 许可与来源证据见 [project-original-reference-blockout.md](../../manifest/licenses/project-original-reference-blockout.md)；资产登记见 `assets/manifest/assets.json` 的 `reference-scene-blockout` 与 `reference-scene-blockout-figures`。
- 参考图仅作比例/入口/锚点/光照标尺，不代表最终风格；正式精灵按 `docs/ART_DIRECTION.md` 风格化产出，不由灰盒直接导出。
