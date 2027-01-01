# M8-02-0-C 全 25 单位草模与比例对照（Issue #204）

> 状态：过程参考（`planned/sample`，非运行时资产）· Blender 5.3.1 · 日期：2027-01-01

- `generate-characters-blockout.py` 生成 `characters-blockout.blend`、`characters-measurements.json`、`reference-characters-lineup.png`、`reference-characters-three-view-front-S/side-E/back-N.png`、`reference-characters-8dir-1..5.png`、`reference-characters-all-scene-50/100/200.png`。
- 覆盖 14 平民 + 9 军事 + 2 兼容 = 25 单位；人形身高 1.10 单位（172.4px@2x），头身比约 1:5.5；`scout`/`knight` 骑乘草模，画布 256×384@2x，其余 192×256@2x。
- 运行：`blender --factory-startup --background --python-exit-code 1 --python assets/source/reference/characters/generate-characters-blockout.py`
- 数值与表见 `docs/plan/art-pipeline.md` §4.4；许可见 `assets/manifest/licenses/project-original-reference-package.md`。
