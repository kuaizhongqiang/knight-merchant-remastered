# 首版开发逐层工作包

> 状态：实时跟踪 · 版本：v0.1 · 更新：2026-12-28
> 关联：Issue `#19` · 阶段：首版开发 · 权威依据：[路线图](../ROADMAP.md)、[架构](../ARCHITECTURE.md)、[计划总览](README.md)
> 更新规则：每个工作包完成或阻塞时更新状态、证据与关联 PR/Issue；验收证据必须可复现。

工作包按**底座先行、逐层向上**排列；未满足前置依赖的层不启动主体实现，允许并行资料查证与美术占位。

| 编号 | 层 / 工作包 | 前置 | 主要产出 | 验收证据 | 状态 |
| --- | --- | --- | --- | --- | --- |
| W-B0 | 工程与规范底座增量 | 策划阶段前置基线 | 门禁、ADR/文档、资产登记、`check-repo` 语义校验、基准入口 | 全新克隆一次安装并运行 `pnpm check` | 已落地（增量维护） |
| W-B1 | 权威模拟底座 | D-01、W-B0 | `contracts`、20 Hz 固定步长、命令队列与校验、种子 PRNG、状态哈希、整数/定点结算、存档与迁移、事件与只读快照 | 同输入同哈希；存读档继续与不中断一致；[simulation-core](../design/systems/simulation-core.md) | 未开始 |
| W-B2 | 内容数据与扩展预留 | D-02、W-B1 | 命名空间 ID、内容注册表、schema 校验、内容/存档版本、纯数据地图/任务格式；仅留余量不做模组与编辑器 | 本体内容、对战地图与任务数据经注册表加载；新增命名空间不动核心契约；[content-registry](../design/systems/content-registry.md) | 未开始 |
| W-B3 | 世界与表现底座 | W-B1、W-B2、首批占位资产 | 等距网格与拾取、PixiJS 相机/剔除/深度排序、React HUD 与告警、键鼠、音频/存储适配、性能预算入口 | 1080p 平移缩放、拾取准确；HUD 节流；资产来源已登记；[UX_CONTROLS](../UX_CONTROLS.md) | 未开始 |
| W-S1 | 地形与路网 | W-B3、D-04 | 地形、资源点、道路铺设与自动拼接、入口连通、步行与窄路效率 | 连通与断路可辨；效率差异可测；[map-terrain](../design/systems/map-terrain.md)、[roads-logistics](../design/systems/roads-logistics.md) | 未开始 |
| W-S2 | 建筑与施工 | W-S1、P-1 | 预置仓库、占地与入口、解锁链、施工状态机、取消与返还、库存上限 | 材料送达才施工、无凭空增减、停工原因可读；[construction](../design/systems/construction.md) | 未开始 |
| W-S3 | 货物与生产链 | W-S2、P-1、P-4 | 原木→木板、小麦→面粉→面包等骨架与最小数值表、配方、库存上限 | 原料/道路中断即停工、恢复即继续；[economy-production](../design/systems/economy-production.md) | 未开始 |
| W-S4 | 单位与物流 | W-S1、W-S3 | 搬运工逐件运送、建筑工施工、货物预留、运输规则、步行/拥堵/队列有界 | 无瞬移、无负库存、货物守恒；[units-movement](../design/systems/units-movement.md) | 未开始 |
| W-S5 | 人口、招募与食物 | W-S3、W-S4、D-04 | 金币招募、学堂队列（待确认）、饱食与饿死、进食方式 | 人形单位缺食饿死可测，食物约束人口；[population-food](../design/systems/population-food.md) | 未开始 |
| W-S6 | 军事与战斗 | W-S5、P-4 | 装备与军备链、训练、小队、阵型、士气、地形与确定性结算 | 经济转军队、战损反馈、固定种子回放；[military-combat](../design/systems/military-combat.md) | 未开始 |
| W-P | 对战与任务模式 | W-S6、P-5 | 标准难度 AI + 1 张对战地图；1 个任务；胜负与重开、教学引导 | AI 有获胜可能；任务可通关无软锁；[ai-standard](../design/systems/ai-standard.md)、[versus-mode](../design/systems/versus-mode.md)、[mission-mode](../design/systems/mission-mode.md) | 未开始 |
| W-CHT | 官方修改器页面与可作弊命令 | W-B1、W-B3、W-S2/S3 | 可呼出修改器页面；仓库数量增/减/锁定；1 tick 完成生产与建造；可作弊命令校验放行 | 作弊操作经命令队列生效；默认模式非法命令仍拒绝；[cheat-console](../design/systems/cheat-console.md) | 未开始（功能范围已确认） |
| W-ART | 美术分族与工序 | P-6、W-B3 | 占位 → 首批样张 → 首版量产；源文件、导出、图集与元数据、`assets/manifest` 登记、可读性评审 | 50%/100%/200% 组合场景截图通过评审；[assets-inventory](assets-inventory.md)、[art-pipeline](art-pipeline.md) | 未开始（占位待启动） |
| W-REL | 发布形态与验收 | W-P、W-ART | Web 与 Electron Windows 薄适配、设置与键位、存读档与错误恢复、第三方声明、名称/素材合规复核 | 两种形式在 Web 与 Windows 均可完成；[verification-matrix](verification-matrix.md) | 未开始 |

## 并行流与门禁

- **资料流**：W-S1 之前按 [覆盖矩阵](../reference/kam-remake/coverage.md) 完成 P0 资料条目与对照表；引用必须带来源锚点，不复制第三方原文。
- **美术流**：W-B3 起使用登记过的临时占位；首批正式样张通过评审后才进入量产，替换占位时同步更新 [assets-inventory](assets-inventory.md) 与 `assets.json`。
- **验证流**：每完成一个 W 包即在 [verification-matrix](verification-matrix.md) 增加或更新测试场景与证据；`pnpm check` 全绿方可提交 PR。

## 当前阻塞

- W-B1 与 W-B2 已无决策阻塞（ADR-0004、ADR-0005 均于 2026-12-28 接受）；实现细节（序列化格式、哈希算法、迁移清单）在实现前细化。
- W-S3/S5 等待 P-1、P-4 按原版搬用原则完成数值核验；W-P 等待 P-5 内容规格。
- W-CHT 等待可作弊细则（标记方式、存档/哈希记录、锁定语义、是否消耗材料）与界面设计。
- 详细未知项见 [open-questions](open-questions.md)。

## 相关文档

- [计划总览](README.md) · [策划阶段清单](01-planning-phase.md) · [后续开发候选池](03-follow-up.md)
- [验收矩阵](verification-matrix.md) · [路线图](../ROADMAP.md)
