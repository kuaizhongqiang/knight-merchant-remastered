# 原创等距比例标定灰盒与参考图贡献/许可记录

> 日期：2027-01-01 · 适用条目：`reference-scene-blockout`、`reference-scene-blockout-figures` · Issue `#193`（M8-02-0）

这些文件由仓库内脚本 `assets/source/reference/generate-scene-blockout.py` 以 Blender 5.3.1（build hash `6dba84d904e6`）确定性生成，全部为脚本创建的原创基本几何体与程序化纯色材质，不含任何《骑士与商人》原作、KaM Remake 或第三方模型、材质包、贴图、HDRI、字体的复制、描摹或派生内容，也未使用生成式 AI 模型或 AI 生成的图像/纹理。

- 作者：Knight Merchant Remastered 项目贡献者（生成脚本由 AI 编程助手辅助编写，人工审核合入 PR 即为贡献与同意记录）
- 生成方式：Blender Python（`bpy` + Cycles CPU）重建 `assets/source/reference/scene-blockout.blend` 并渲染 6 张参考图；脚本无随机几何参数，可一键复现
- 源文件与产物：`assets/source/reference/scene-blockout.blend`（Git LFS）、`reference-topdown.png`、`reference-characters-8dir.png`、`reference-characters-three-view.png`、`reference-scene-50.png`、`reference-scene-100.png`、`reference-scene-200.png`（均走 Git LFS，按 `.gitattributes`）
- 许可：MIT（与项目根 `LICENSE` 一致，可商用、修改与再分发）
- 状态：`status: planned`、`stage: sample`；仅作比例/入口/锚点/光照标尺，**不代表最终美术风格，不作为运行时资产、不进入运行时资产清单与发布包**（`tools/select-runtime-assets.mjs` 排除 `assets/source/` 下的条目）
- 复现与可核验数字：[assets/source/reference/README.md](../../source/reference/README.md) 与 [docs/plan/art-pipeline.md](../../../docs/plan/art-pipeline.md) §4.1
- 替换规则：正式美术资产经 M8-02 评审通过后，这些参考条目按 `docs/ASSET_POLICY.md` §3 保持 `planned`/`sample` 或改为 `deprecated` 并保留本证据，不直接转为 `approved` 运行时资产
