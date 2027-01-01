# M8-02-0-F 货物堆放与世界精灵草模（Issue #207）

> 状态：过程参考（`planned/sample`，非运行时资产）· Blender 5.3.1 · 日期：2027-01-01

- `generate-goods-blockout.py` 生成 `goods-blockout.blend`、`goods-measurements.json`、`reference-goods-world-sheet.png`、`reference-goods-piles-sheet.png`、`reference-goods-carry-sheet.png`、`reference-goods-scene-50/100/200.png`。
- 30/30 货物单件/堆叠草模；世界精灵 128×128@2x、anchor (0.45,0.82)、UI 图标中心 (0.5,0.5)；30 货物搬运叠加按 walk_booty/walk_booty2 + carry 挂点 (0.5,0.4810) 对照。不新增计划行。
- 运行：`blender --factory-startup --background --python-exit-code 1 --python assets/source/reference/goods/generate-goods-blockout.py`
- 数值与表见 `docs/plan/art-pipeline.md` §4.7；许可见 `assets/manifest/licenses/project-original-reference-package.md`。
