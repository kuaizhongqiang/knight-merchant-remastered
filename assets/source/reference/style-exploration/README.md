# M8-02-0-B 风格探索（Issue #203）

> 状态：过程参考（`planned/sample`，非运行时资产）· Blender 5.3.1 · 日期：2027-01-01

- `generate-style-textures.mjs`：确定性生成 13 张原创程序化贴图（256×256 PNG）到 `textures/`（无第三方图片生成式 AI）。
- `generate-style-exploration.py`：建立两套风格方向 A「Tapestry & Ink」/ B「Illuminated Wash」的原创几何+真实 Shader 节点树+贴图采样场景，输出 `style-A/B-50/100/200.png`、`style-swatches-A/B.png`、`style-lineart-A.png`、`style-exploration.blend`、`style-exploration-B.blend` 与 `style-exploration-measurements.json`。
- 运行（隔离并发见主 README）：
  `node assets/source/reference/style-exploration/generate-style-textures.mjs`
  `BLENDER_USER_* 隔离后 blender --factory-startup --background --python-exit-code 1 --python assets/source/reference/style-exploration/generate-style-exploration.py`
- 全部为原创参考，不代表最终风格；风格评审结论回写 `docs/plan/art-pipeline.md` §4.3 并供 #194/#195/#196 使用。许可见 `assets/manifest/licenses/project-original-reference-package.md`。
