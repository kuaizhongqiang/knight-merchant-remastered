# 本地资料缓存与离线检索

> 状态：工具说明 v0.1 · 2026-12-27
> 关联：[资料库索引](../README.md) · [覆盖矩阵](coverage.md) · [快照与复核](snapshot.md) · [设计文档体系](../../design/00-document-system.md)

## 1. 目的

为了让原版资料（当前以 KaM Remake 仓库与 Wiki 为准）不必每次联网查找，本项目提供本地缓存与离线检索：

- 把 KaM Remake 的**文档**（含 `Docs/` 下的 PDF/DOCX 等文件）下载到 `.reference/kam-remake/`，可直接用编辑器或 `rg` 查看；
- 把 PDF/DOCX 抽取为纯文本放到 `.reference/kam-remake/extracted/`，纳入离线检索（截图/图片不做 OCR）；
- 提供 `pnpm run reference:search` 命令，离线按行检索并显示 `文件:行号` 与上下文；
- 从本地资料提炼进文档时，仍按 [资料库索引](../README.md) 写摘要、结论编号与来源锚点，不直接搬原文。

## 2. 为什么原始文本不提交进仓库

- KaM Remake 仓库许可为 **AGPL-3.0**；Wiki 在本次快照中未见单独许可声明；本项目是 MIT，且 [素材政策](../../ASSET_POLICY.md) 不允许把社区重制项目的原文、代码、数据或素材复制进仓库与发布包。
- 因此 `.reference/` 被 `.gitignore`、`.prettierignore` 与 ESLint 忽略，只存在于本机；克隆仓库不会包含它，发布包也不包含。
- 仓库内保留的是我们自己的来源地图、快照、摘要与引用（见 `docs/reference/kam-remake/`）。
- 不要把缓存中的文件复制到 `docs/`、`assets/`、`src/` 或任何会提交、会发布的位置。

## 3. 首次使用与日常命令

前提：Node.js 24、pnpm 11；首次同步需要联网；同步 Wiki 还需要本机安装 `git`。

```powershell
pnpm run reference:sync                 # 按固定快照拉取/增量更新到 .reference/kam-remake/
pnpm run reference:sync -- --update     # 先解析仓库 master 与 Wiki HEAD 的最新提交，再拉取
pnpm run reference:sync -- --force      # 忽略已缓存内容，全部重新下载
pnpm run reference:search -- 生产 周期    # 同一行同时包含多个关键词（AND，默认不区分大小写）
pnpm run reference:search -- attack target --limit 50 --context 2 --file wiki
```

- 检索选项：`--limit <N>`（最多显示条数，默认 30）、`--context <N>`（前后上下文行数，默认 0）、`--file <子串>`（按相对路径过滤，如 `wiki`、`Controls`）、`--case-sensitive`（区分大小写）。
- 关键词用英文更容易命中：Wiki 与仓库 `Docs/` 以英文为主（少量俄语副本），中文主要出现在我们自己的摘要里。
- 可选环境变量 `GITHUB_TOKEN`：GitHub API 未认证限流时设置后可提高额度；脚本在 API 不可用时会回退到 `raw.githubusercontent.com`。
- 文本抽取依赖（按需、可选）：PDF 用本机 Python 的 PyMuPDF（`import fitz`）或 `pdftotext`；DOCX 用 `python-docx` 或 `pandoc`；可用环境变量 `PYTHON` 指定解释器。缺少工具时只下载原文件并给出警告，不影响同步；嵌入的截图/图片不做 OCR。
- 检索完全离线（只读本地文件）；只有同步（首次、`--force`、`--update`）需要联网。

## 4. 同步范围与快照

| 来源 | 固定快照 | 内容 | 缓存位置 | 许可 |
| --- | --- | --- | --- | --- |
| KaM Remake 仓库 `reyandme/kam_remake` | `master@5a192b5` | `README.md`、`LICENSE.txt`、`Changelog*.txt`、`KaM_Remake_Settings_ini_readme.txt`、`Modding graphics/Readme.txt`、`Docs/` 下的**全部文件**与 `.ai/` 下的文本，共 50 个：33 个可检索文本（`.md/.txt/.script/.xml/.graphml/.yml/.yaml/.json/.csv`）+ 17 个其他文件（PDF/DOCX/ZIP/MAP/DAT/PNG 等 12 个二进制、4 个生成的 HTML、1 个 CSS） | `.reference/kam-remake/repo/`（保持原相对路径） | AGPL-3.0 |
| KaM Remake Wiki `kam_remake.wiki` | `b6302ab` | 全部 Markdown，共 38 页（含 `_Sidebar.md` 与俄语副本） | `.reference/kam-remake/wiki/` | 未见单独许可声明；仅本地研究 |
| PDF/DOCX 抽取文本 | 来自上面的 `instruction.pdf`（3 页）与 `instruction.docx` | 抽取为纯文本后共 2 个文件，可被 `reference:search` 检索 | `.reference/kam-remake/extracted/<原相对路径>.txt` | 派生自 AGPL-3.0 文档；仅本地研究 |
| 不下载 | — | 源码（`src/`、`Utils/` 等）、美术、音频与 `Docs/` 之外的素材；缓存中的图片/截图不做 OCR | `manifest.json` 的 `files` 记录已下载内容、`extractionFailures` 记录抽取失败 | — |

- 每次同步生成 `.reference/kam-remake/manifest.json`（快照、文件字节数、sha256、来源链接、抽取记录与抽取失败记录）与 `README.md`（缓存说明与文件清单）。
- 再次运行会跳过未变文件（按快照、Git blob 与本地文件哈希校验），抽取文本按二进制源文件哈希复用；`--force` 强制重下并重抽取；源文件变化时会删除旧抽取文本并重新抽取。
- `--update` 只更新本地缓存；**不会**自动修改本仓库的 [快照与复核](snapshot.md)，需要人工复核并回写锚点。

## 5. 快照更新与复核流程

1. 运行 `pnpm run reference:sync -- --update`。
2. 查看终端输出的新 commit 与 `.reference/kam-remake/manifest.json`，与 [snapshot.md](snapshot.md) 对比。
3. 更新 snapshot.md 的快照、访问日期、已核实事实与复核记录；必要时同步 source-map、coverage 与设计文档里引用的锚点。
4. 重新检索并核对受影响的资料条目，在 PR 中说明更新范围。

> 注意：`--update` 抓取仓库 `master` 与 Wiki `HEAD` 的最新状态，可能领先于我们文档里的固定快照；未复核前不要混用两套锚点。

## 6. 常见问题

- **提示“本地资料缓存不存在”**：先运行 `pnpm run reference:sync`。
- **检索不到中文关键词**：Wiki 与仓库 Docs 以英文为主，请改用英文关键词（如 `school`、`attack`、`food`、`stone`）。
- **GitHub API 限流**：设置 `GITHUB_TOKEN` 环境变量后重跑，或等限流重置；脚本会在 API 不可用时回退到 `raw.githubusercontent.com`（较慢但可行）。
- **PDF/DOCX 没有抽取文本**：安装本机 Python 与 PyMuPDF / python-docx（或 `pdftotext` / `pandoc`）后重跑 `pnpm run reference:sync -- --force`；也可查看 `.reference/kam-remake/manifest.json` 的 `extractionFailures`。嵌入图片/截图不做 OCR。
- **PDF 含什么**：仓库目前只有 `Docs/Dynamic Mapping Tutorial/instruction.pdf`（3 页，Grayter 的动态地图/变体任务教程）与同名 DOCX；没有 1998 原版游戏手册 PDF。如需原版手册，须另找合法来源并先解决许可问题。
- **想找源码或数值表**：当前缓存不含源码与数据表；按 [来源地图](source-map.md) 的 `KMR-SRC` 入口在线核对或另行本地研究，不要把源码或数据表复制进仓库。
- **无网络时**：已有缓存的情况下 `reference:search` 可正常离线使用；首次同步与 `--update` 需要联网。

## 7. 相关文档

- [资料库索引](../README.md) · [资料条目模板](../_template.md) · [KaM Remake 项目总览](README.md)
- [来源地图](source-map.md) · [快照与复核](snapshot.md) · [系统覆盖矩阵](coverage.md)
- [原版手册（仅本地）](../original-manual.md)：从正版渠道取得手册后用 `pnpm run reference:manual -- --file <路径>` 导入 `.reference/manual/`，再用 `reference:search -- <关键词> --file manual` 检索
- [设计文档体系](../../design/00-document-system.md) · [素材政策](../../ASSET_POLICY.md) · [贡献指南](../../../CONTRIBUTING.md)
