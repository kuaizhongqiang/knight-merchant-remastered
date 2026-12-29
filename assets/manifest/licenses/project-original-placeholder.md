# 原创程序化占位资产贡献与许可记录

> 日期：2026-12-29 · 适用条目：`placeholder-ground-tile`、`placeholder-building`、`placeholder-fog`

这些占位图由仓库内脚本 `assets/source/placeholder/generate-placeholders.mjs` 以确定性像素算法直接生成，不含任何来自《骑士与商人》原作、KaM Remake 或第三方图片素材的描摹、裁切或派生内容，也未使用生成式 AI。

- 作者：Knight Merchant Remastered 项目贡献者（本次由 AI 编程助手编写生成脚本，人工审核合入 PR 即为贡献与同意记录）
- 生成方式：Node.js 内置 `node:zlib` 编码 RGBA PNG，纯色几何与斜线纹理
- 许可：MIT（与项目根 `LICENSE` 一致，可商用、修改与再分发）
- 状态：`status: planned`、`stage: placeholder`，仅用于 M2-04 渲染冒烟与开发预览，不进入正式发布包
- 替换规则：正式资产通过评审后，按 `docs/ASSET_POLICY.md` §3 将这些条目改为 `deprecated` 并保留本证据
