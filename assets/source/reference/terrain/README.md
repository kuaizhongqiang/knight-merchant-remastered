# M8-02-0-D 全地形与道路示意（Issue #205）

> 状态：过程参考（`planned/sample`，非运行时资产）· Blender 5.3.1 · 日期：2027-01-01

- `generate-terrain-blockout.py` 生成 `terrain-blockout.blend`、`terrain-measurements.json`、`reference-terrain-scene-50/100/200.png`、`reference-terrain-variants.png`、`reference-terrain-roads.png`。
- 覆盖 `base:grass/rock/water/forest` 全部变体、文档列出的扩展地形提案（麦田/翻耕土/水岸/树篱/果园/菜畦/土路/碎石路，标注无内容键、F-11 待确认）、道路 3 态×16 掩码（N=1/E=2/S=4/W=8）。
- 运行：`blender --factory-startup --background --python-exit-code 1 --python assets/source/reference/terrain/generate-terrain-blockout.py`
- 数值与表见 `docs/plan/art-pipeline.md` §4.5；许可见 `assets/manifest/licenses/project-original-reference-package.md`。
