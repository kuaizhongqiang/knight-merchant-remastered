# M8-02-0-A 全建筑草模与占格标定（Issue #202）

> 状态：过程参考（`planned/sample`，非运行时资产）· Blender 5.3.1 · 日期：2027-01-01

- `generate-buildings-blockout.py` 生成 `buildings-blockout.blend`、`buildings-measurements.json`、`reference-buildings-topdown.png`、`reference-buildings-catalog.png`、`reference-buildings-scene-50/100/200.png`。
- 28/28 栋建筑；占格采用 KMR `HOUSE_DAT_X.PlanYX` 4×4 掩码对照（KMR 事实，原版合法核验待 Q-18）；`base:mint`/`base:smelter` 为自有设计占格。运行时 `src/content/buildings.ts` 仍为 2×2 占位，核心迁移另列。
- 运行（隔离并发见主 README）：`blender --factory-startup --background --python-exit-code 1 --python assets/source/reference/buildings/generate-buildings-blockout.py`
- 数值与表见 `docs/plan/art-pipeline.md` §4.2；许可见 `assets/manifest/licenses/project-original-reference-package.md`。
