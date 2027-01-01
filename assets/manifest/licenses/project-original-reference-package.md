# 原创复审补充参考包贡献与许可记录（Issue #202–#207）

> 日期：2027-01-01 · 适用条目：`reference-style-textures`、`reference-style-exploration`、`reference-style-figures`、`reference-buildings-blockout`、`reference-buildings-figures`、`reference-characters-blockout`、`reference-characters-figures`、`reference-terrain-blockout`、`reference-terrain-figures`、`reference-resources-blockout`、`reference-resources-figures`、`reference-goods-blockout`、`reference-goods-figures`、`reference-blockout-common`

这些文件由仓库内脚本 `assets/source/reference/reference_common.py` 与 `style-exploration/`、`buildings/`、`characters/`、`terrain/`、`resources/`、`goods/` 目录的生成脚本在 Blender 5.3.1（build hash `6dba84d904e6`）中确定性生成；几何为原创基本体/组合网格，贴图为 `generate-style-textures.mjs` 确定性生成的原创程序化 PNG，Shader 节点树为原创编辑（Image Texture/Noise/ColorRamp/MixRGB/HueSaturation/Bump/Principled BSDF）。不含任何《骑士与商人》原作、KaM Remake 或第三方模型、材质包、贴图、图标、字体、HDRI 的复制、描摹或派生内容，也未使用生成式 AI 模型/图像。

- 作者：Knight Merchant Remastered 项目贡献者（生成脚本由 AI 编程助手辅助编写，人工审核合入 PR 即为贡献与同意记录；`ai_assisted: false` 指未使用生成式 AI 内容，仅编码辅助）
- 来源参考说明：`buildings/` 占格掩码对照 KMR `HOUSE_DAT_X.PlanYX` 事实（KMR 事实，非原版定论；原版合法核验待 Q-18），未复制 KMR 源码/数据文件；`terrain/` 扩展地形为无内容键的原创视觉提案（F-11 待确认）。
- 许可：MIT（与项目根 `LICENSE` 一致，可商用、修改与再分发）
- 状态：`status: planned`、`stage: sample`；仅作过程参考/标尺，不代表最终风格，**不作为运行时资产、不进入运行时资产清单与发布包**（`tools/select-runtime-assets.mjs` 排除 `assets/source/` 条目）。
- 可核验数值与命令：[docs/plan/art-pipeline.md](../../../docs/plan/art-pipeline.md) §4.2–§4.7、各目录 `README.md` 与 `*-measurements.json`。
- 替换规则：正式美术资产经 M8-02 评审后保持本证据归档或按素材政策置 `deprecated`，不直接转为 `approved` 运行时资产。
