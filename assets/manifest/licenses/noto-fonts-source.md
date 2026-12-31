# 字体来源与许可证记录（Noto Sans SC / Noto Serif SC）

- 登记日期：2026-12-31（Issue `#166`）
- 上游项目：Google Noto CJK（Noto Sans SC / Noto Serif SC）
- 分发包：`@fontsource-variable/noto-sans-sc@6.0.2`、`@fontsource-variable/noto-serif-sc@6.0.2`（npm，https://fontsource.org/fonts/noto-sans-sc 、https://fontsource.org/fonts/noto-serif-sc ；仓库 https://github.com/fontsource/font-files ）
- 许可证：SIL Open Font License 1.1（SPDX：`OFL-1.1`），许可证全文见 `noto-sans-sc-OFL.txt` 与 `noto-serif-sc-OFL.txt`
- 获取日期：2026-12-31
- 使用文件：`noto-sans-sc-chinese-simplified-wght-normal.woff2`（sha256 `df005dfb4b0b21a15c93aa43e4d5ebc716f1edd6d1d24879d8fe57e32561fcae`）、`noto-sans-sc-latin-wght-normal.woff2`（sha256 `f4522de74e60f2f1a36e95ff0b8b8833c8469192e735e363c786a38c37156ef6`）、`noto-serif-sc-chinese-simplified-wght-normal.woff2`（sha256 `47797918e8faa0be6c61bf45c35b4e6807e14388ca80f540828b36cf2e106be0`）、`noto-serif-sc-latin-wght-normal.woff2`（sha256 `da00398a3072c80c8425e5cd4ae179950ce2e2e7125bdb5df3893db0292577db`）
- 修改说明：源文件按上游包原样保存到 `assets/source/fonts/`；运行时副本仅重命名为 `assets/runtime/fonts/noto-sans-sc.woff2`、`noto-sans-sc-latin.woff2`、`noto-serif-sc.woff2` 与 `noto-serif-sc-latin.woff2`，未改动字形或字体内容。
- 运行时接入：`src/styles/token.css` 的 `@font-face` 自托管加载（不联网）：中文子集承担 CJK 字形，latin 子集按上游 `unicode-range` 承担拉丁字母/数字/ASCII 标点，避免不同平台回退系统字体；`--km-font-family-*` token 仍为唯一字体族来源。
- 合规边界：未使用原作或第三方未授权字体；未下载未知镜像；许可证全文与 sha256 随仓库保存。
