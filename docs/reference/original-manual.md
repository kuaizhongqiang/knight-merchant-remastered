# 原版游戏手册（仅本地参考）

> 状态：来源调研与本地工具说明 v0.1 · 2026-12-27
> 关联：[资料库索引](README.md) · [本地资料缓存与离线检索](kam-remake/local-search.md) · [素材政策](../ASSET_POLICY.md) · [设计文档体系](../design/00-document-system.md)

## 1. 结论（2026-12-27 调研）

原版《骑士与商人》游戏手册是受版权保护的作品，本仓库**不包含、也不接受**手册 PDF、全文或大段摘抄。“注明只做参考、有问题再删”不能替代授权（见 [素材政策](../ASSET_POLICY.md) 红线与“不得先合入再补登记”）。手册只作为**本机**研究资料使用，离线检索放在被忽略的 `.reference/manual/`。

| 渠道 | 发现 | 判断 |
| --- | --- | --- |
| KaM Remake 仓库 | 只有 `Docs/Dynamic Mapping Tutorial/instruction.pdf/.docx` 教程（见 [快照](kam-remake/snapshot.md) 的 `KMR-OVR-012`）；无游戏手册 | 不是原版手册 |
| GOG | GOGDB 商品页（product 1207658772）的 Downloads 列出 `Manual (69 Pages) · Manuals · 4.2 MB`（2025-12-09 记录） | 属于 GOG 购买版本的附加下载项；需正版 GOG 账户/游戏获取，不能匿名直接下载 |
| Steam | 商店接口（App 253900、DLC 986240）未出现 manual 字段或手册下载 | 未发现官方手册下载 |
| TopWare 官方产品页 / knights.de | 产品页与媒体下载中心未找到直接手册 PDF 链接 | 未发现可直接下载的手册 |
| 社区站 knightsandmerchants.net | 搜索索引显示有 `manual_tsk_orig_deu.pdf`、`manual_tsk_rev1_eng.pdf` 等；论坛称英文版为社区更新版；本环境访问超时 | 非发行商官方渠道、许可不明；**不自动拉取、不作为默认来源** |

- 以上为 2026-12-27 的桌面调研，链接与结果可能随时间变化；GOGDB 是第三方数据库而非 GOG 商店本身。
- 合法取得方式：使用自己已购买的 GOG 版本，在 GOG 网页/客户端下载附加内容中的 Manual（69 页）；或查看自己 Steam/其他正版安装目录里是否自带手册。若都没有，则暂不使用手册，改用公开资料与 KaM Remake 资料。
- 不要从来源不明的网盘、扫描站或社区站下载手册后入库或转发；本仓库没有也不计划自动下载该手册。

## 2. 本地导入与检索（不进仓库）

通过正版渠道取得手册 PDF 后，导入本机缓存：

```powershell
pnpm run reference:manual -- --file "D:\path\to\Manual.pdf" --title "Knights and Merchants: The Shattered Kingdom Manual (GOG)"
# 或使用你有权获取的官方/正版 URL（不要填来源不明站点的链接）
pnpm run reference:manual -- --url "https://..." --title "..." --filename "manual.pdf"
pnpm run reference:search -- road stone --file manual
```

- 缓存位置：`.reference/manual/source/<文件名>`（原文件）、`.reference/manual/extracted/<文件名>.txt`（PDF/DOCX 抽取文本）、`.reference/manual/manifest.json`（标题、来源、获取时间、字节数、sha256、抽取方法与失败记录）。`.reference/` 已被 `.gitignore` / `.prettierignore` / ESLint 忽略。
- 抽取依赖可选：PDF 用本机 Python 的 PyMuPDF（`import fitz`）或 `pdftotext`；DOCX 用 `python-docx` 或 `pandoc`；缺失时保留原文件并给出警告；扫描图片/截图不做 OCR。
- 同一文件重复导入不重复保存/抽取（按 sha256）；`--force` 强制重新复制/下载并重新抽取；`--file` 与 `--url` 只能选一个。
- 删除：如不再需要或权利人要求，直接删除整个 `.reference/manual/` 目录即可；它只存在于本机，不影响仓库与其他缓存。

## 3. 使用边界

- 只把手册作为**事实核对**来源：规则、术语、流程可以读，并用自己的话写成摘要或对照表，标注页码；不要复制整段原文、表格、截图或插画到 `docs/`、`assets/`、`src/` 或发布包。
- 不要把手册或抽取文本提交、转发或随包分发；仓库里只允许出现我们自己的摘要与「原版手册 p.X（本地参考，不入库）」式的引用说明，并按 [资料库索引](README.md) §4 记为 `ORIG-MANUAL:<页码>@<日期>` 锚点与 `ORIG-*` 条目编号（存入 `docs/reference/original/`）。
- 写进我们的资料条目或设计文档时，仍需区分“原版继承 / KMR 改动 / 未知”，并按 [资料库索引](README.md) 的结论编号与来源锚点规则记录；无法核验时按 [策划阶段清单](../plan/01-planning-phase.md) §3.1 降级矩阵处理。
- 如未来需要公开引用手册内容或把 PDF 纳入发布物，须先取得权利人书面许可并按 [素材政策](../ASSET_POLICY.md) 登记证据，另开 Issue 评审；不要修改本仓库政策来绕过授权。

## 4. 相关文档

- [资料库索引](README.md) · [KaM Remake 项目总览](kam-remake/README.md) · [快照与复核](kam-remake/snapshot.md)
- [本地资料缓存与离线检索](kam-remake/local-search.md) · [资料条目模板](_template.md)
- [素材政策](../ASSET_POLICY.md) · [设计文档体系](../design/00-document-system.md) · [游戏规则草案](../design/01-game-design.md)
