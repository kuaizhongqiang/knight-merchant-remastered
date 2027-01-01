# M8-02-0-E 资源点与矿产样式（Issue #206）

> 状态：过程参考（`planned/sample`，非运行时资产）· Blender 5.3.1 · 日期：2027-01-01

- `generate-resources-blockout.py` 生成 `resources-blockout.blend`、`resources-measurements.json`、`reference-resources-sheet.png`（8 类×3 态）、`reference-resources-minerals.png`（4 类矿产特写）、`reference-resources-topdown.png`、`reference-resources-scene-50/100/200.png`。
- 8 类资源点 × full/growing/depleted；矿产 stone/gold_ore/iron_ore/coal 通过轮廓/材质/颜色共同区分；1 格占地、256×256@2x、anchor (0.5,0.9)、harvest (0.5,0.72)。
- 运行：`blender --factory-startup --background --python-exit-code 1 --python assets/source/reference/resources/generate-resources-blockout.py`
- 数值与表见 `docs/plan/art-pipeline.md` §4.6；许可见 `assets/manifest/licenses/project-original-reference-package.md`。
