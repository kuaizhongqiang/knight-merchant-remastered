# 资产清单

这是所有进入仓库或发布包的素材与第三方内容的准入登记处。规则见 [素材政策](../../docs/ASSET_POLICY.md)。**没有登记与证据的素材不得合入主分支。**

## 当前状态

首版开发已登记 M2-04 的 3 条**程序化原创临时占位**（`placeholder-ground-tile`、`placeholder-building`、`placeholder-fog`，均为 `status: planned`、`stage: placeholder`，由 `assets/source/placeholder/generate-placeholders.mjs` 确定性生成，许可记录见 `licenses/project-original-placeholder.md`）；Issue `#166` 已登记 2 条 **SIL OFL 1.1 正式字体**（`font-noto-sans-sc`、`font-noto-serif-sc`，`status: approved`，中文字体子集与拉丁/数字子集的源文件及运行时 woff2 均走 Git LFS，来源与许可证见 `licenses/noto-fonts-source.md`）；Issue `#193` 已登记 2 条 **M8-02-0 等距比例标定灰盒参考条目**（`reference-scene-blockout` 与 `reference-scene-blockout-figures`，`status: planned`、`stage: sample`，源文件与参考图位于 `assets/source/reference/` 并走 Git LFS，许可记录见 `licenses/project-original-reference-blockout.md`；仅作标尺参考、不代表最终风格、不作为运行时资产）；Issue `#202`–`#207` 已登记 M8-02-0 复审补充参考包 14 条过程/参考条目（全建筑草模与占格、13 张原创贴图+Shader 风格探索、25 角色比例、全地形与道路、资源点/矿产三态、30 货物堆放；均位于 `assets/source/reference/`、`status: planned`、`stage: sample`，许可记录见 `licenses/project-original-reference-package.md`，仅作参考/标尺、不作为运行时资产），尚未登记正式美术或音频资产。`assets.json` 只登记文件已实际存在于仓库的条目（含已登记的临时占位与待评审样张）；尚未产出文件的纯计划只保留在 [资产清单计划](../../docs/plan/assets-inventory.md)。

## 文件约定

```text
assets/manifest/
  README.md          # 本说明
  assets.json        # 资产条目数组；已建立空清单，首版开发起逐条登记
  licenses/          # 许可证全文、署名文本与脱敏凭证摘要
  prompts/           # AI 辅助素材的提示词与参数记录（如适用）
```

`assets.json` 的顶层为对象，包含 `schema_version`（从 1 开始）与 `assets` 数组；每个条目至少要有 [素材政策](../../docs/ASSET_POLICY.md) 第 3 节列出的字段。ID 使用英文 `kebab-case`，在仓库内唯一且不复用；路径相对仓库根目录。`status: planned` 条目必须带 `stage: placeholder`（临时占位）或 `stage: sample`（待评审样张）；`status: approved` 仅用于走完 [美术工序](../../docs/plan/art-pipeline.md) 的正式资产；`status: deprecated` 保留历史证据。`source_path` 与 `runtime_paths` 对所有登记条目都必须真实存在（包括占位）。

示例条目（尚未对应真实文件，仅说明字段）：

```json
{
  "id": "building-bakery-base",
  "title": "面包房基础外观（风格样张）",
  "kind": "image",
  "source_path": "assets/source/buildings/bakery-base.psd",
  "runtime_paths": ["assets/runtime/buildings/bakery-base.png"],
  "author": "项目美术组",
  "origin": "原创，按 docs/ART_DIRECTION.md 绘制",
  "license": "Project-Owned (MIT)",
  "license_evidence": "assets/manifest/licenses/README.md",
  "acquired_at": "2026-12-27",
  "modifications": "无",
  "ai_assisted": false,
  "ai_log": null,
  "status": "approved"
}
```

> 真正的许可证字段必须写 SPDX 标识或准确的自定义许可名称；如果作品由项目原创并采用 MIT，请使用明确表述并在 `licenses/` 留下贡献记录。不要照抄示例中的日期与状态来“占位通过”。示例为 `approved` 条目，故省略 `stage`；若示例状态改为 `planned`，必须同时填写 `stage: "placeholder"` 或 `stage: "sample"`。

## 审核流程

1. 贡献者在 PR 中新增条目，写清来源、许可证、证据路径、修改记录与 AI 使用情况。
2. 维护者核对许可证原文与发行方式的兼容性；任何一项存疑即拒绝或要求替换。
3. 合入时确认 `source_path` 与 `runtime_paths` 均真实存在（`planned` 条目也不得例外），大文件已进入 Git LFS，许可证与署名文本随仓库保存。
4. 资产停用或替换时更新 `status`（`deprecated`）并保留历史条目与证据，不静默删除。

首版开发起，`tools/` 下的内容/资产校验器将逐步接管路径存在性、ID 唯一性与图集引用的自动检查：基础字段/路径/许可证/`status`+`stage` 校验在 M2-00（首个占位入库前）落地，图集元数据与替换专项校验在 M8-01 补齐。M2-04 的 `tools/select-runtime-assets.mjs` 生成只含 `approved` 的运行时资产清单供发布构建过滤；M8-05 的 `tools/verify-release.mjs` 检查构建产物不含非 `approved` 资产与 Git LFS 指针文件。自动化不能替代人工核对许可证原文。
