#!/usr/bin/env node
/** 由 docs/plan/asset-plan.json 生成 docs/plan/assets-inventory.md（视图，不实现校验脚本）。 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const planPath = join(root, 'docs/plan/asset-plan.json');
const outputPath = join(root, 'docs/plan/assets-inventory.md');

const plan = JSON.parse(readFileSync(planPath, 'utf8'));
const familyById = new Map(plan.scope.families.map((family) => [family.id, family]));
const levelById = new Map(plan.scope.levels.map((level) => [level.id, level]));

function cell(value) {
  return String(value).replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function table(headers, rows) {
  const lines = [
    `| ${headers.map(cell).join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(cell).join(' | ')} |`),
  ];
  return lines.join('\n');
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function computeRow(row) {
  const axesProduct = (row.variantAxes ?? []).reduce(
    (product, axis) => product * axis.values.length,
    1,
  );
  if (row.actions) {
    const actionSum = Object.values(row.actions).reduce((sum, value) => sum + value, 0);
    if (actionSum !== row.framesPerDirection) {
      throw new Error(
        `资产 ${row.id} 动作帧合计 ${actionSum} 与 framesPerDirection ${row.framesPerDirection} 不一致`,
      );
    }
  }
  const outputs = row.outputs ?? ['world-sprite'];
  const frames = axesProduct * row.framesPerDirection * row.directions * outputs.length;
  const pixelsPerFrame = row.frameSize ? row.frameSize.width * row.frameSize.height : 0;
  return {
    ...row,
    axesProduct,
    outputCount: outputs.length,
    frameCount: frames,
    pixelsPerFrame,
    totalPixels: frames * pixelsPerFrame,
    rawBytes: frames * pixelsPerFrame * 4,
  };
}

const rows = plan.assets.map(computeRow);
const estimates = plan.estimates;
const bytesPerPixel = estimates.vram.bytesPerPixelRgba;
const compressedBytesPerPixel = estimates.vram.compressedBytesPerPixel;
const pagePixels =
  estimates.atlas.pageWidth * estimates.atlas.pageHeight * estimates.atlas.fillRatio;

function aggregate(selected) {
  const frames = selected.reduce((sum, row) => sum + row.frameCount, 0);
  const totalPixels = selected.reduce((sum, row) => sum + row.totalPixels, 0);
  const rawBytes = selected.reduce((sum, row) => sum + row.rawBytes, 0);
  return {
    entries: selected.length,
    frames,
    totalPixels,
    rawBytes,
    pages: Math.ceil(totalPixels / pagePixels),
    compressedBytes: totalPixels * compressedBytesPerPixel,
  };
}

const familyRows = plan.scope.families.map((family) => {
  const stats = aggregate(rows.filter((row) => row.family === family.id));
  return [
    levelById.get(family.level).label,
    family.label,
    stats.entries,
    stats.frames,
    formatBytes(stats.rawBytes),
    stats.pages,
    formatBytes(stats.compressedBytes),
  ];
});
const allStats = aggregate(rows);
familyRows.push([
  '合计',
  '全部资产族',
  allStats.entries,
  allStats.frames,
  formatBytes(allStats.rawBytes),
  allStats.pages,
  formatBytes(allStats.compressedBytes),
]);

const priorityRows = ['P0', 'P1', 'P2'].map((priority) => {
  const stats = aggregate(rows.filter((row) => row.priority === priority));
  return [
    priority,
    plan.dimensions.priorityPhases[priority].label,
    stats.entries,
    stats.frames,
    plan.dimensions.priorityPhases[priority].note,
  ];
});

const phaseRows = plan.dimensions.productionPhases.map((phase) => {
  const stats = aggregate(rows.filter((row) => row.phase === phase));
  return [
    phase,
    stats.entries,
    stats.frames,
    phase === '计划' ? '本表全部为纯计划条目（文件尚未产出，不登记 assets.json）' : '本表暂无',
  ];
});

const statusMap = new Map();
for (const row of rows) {
  const key = row.status;
  const entry = statusMap.get(key) ?? { count: 0, frames: 0 };
  entry.count += 1;
  entry.frames += row.frameCount;
  statusMap.set(key, entry);
}
const statusRows = [...statusMap.entries()].map(([status, value]) => [
  status,
  value.count,
  value.frames,
]);

function axesText(row, verbose = false) {
  const parts = [];
  if (row.actions) {
    const actions = Object.entries(row.actions)
      .map(([name, count]) => `${name}${count}`)
      .join('/');
    parts.push(`动作集 ${row.variantAxes?.[0]?.values.join('/') ?? 'base'}（${actions}）`);
  }
  for (const axis of row.variantAxes ?? []) {
    if (row.actions && axis.name === 'actionSet') continue;
    const values = axis.values.join('/');
    parts.push(`${axis.name}×${axis.values.length}${verbose ? `（${values}）` : ''}`);
  }
  if (parts.length === 0) return '—（单帧）';
  return parts.join('；');
}

function frameSizeText(row) {
  return row.frameSize ? `${row.frameSize.width}×${row.frameSize.height}` : '—';
}

function anchorText(row, withHangPoints = false) {
  if (!row.anchor) return '—';
  const parts = [`${row.anchor.label} (${row.anchor.x},${row.anchor.y}) ${row.anchor.status}`];
  for (const [role, anchor] of Object.entries(row.outputAnchorOverrides ?? {})) {
    parts.push(`${role}: ${anchor.label} (${anchor.x},${anchor.y}) ${anchor.status}`);
  }
  if (withHangPoints && row.hangPoints?.length) {
    const hang = row.hangPoints
      .map((point) => `${point.name} ${point.label} (${point.x},${point.y}) ${point.status}`)
      .join('；');
    parts.push(`挂点：${hang}`);
  }
  return parts.join('；');
}

function outputsText(row) {
  return (row.outputs ?? ['world-sprite']).join(' / ');
}

function statusText(row) {
  const pending = row.pending?.length ? `；${row.pending.join('；')}` : '';
  return `${row.status}${pending}`;
}

function p0Rows() {
  return rows
    .filter((row) => row.priority === 'P0')
    .map((row) => [
      `\`${row.id}\``,
      familyById.get(row.family).label,
      row.contentId ? `\`${row.contentId}\`` : '—',
      axesText(row, true),
      row.framesPerDirection === 0 ? '—' : row.framesPerDirection,
      row.directions === 0 ? '—' : row.directions,
      frameSizeText(row),
      anchorText(row, true),
      outputsText(row),
      row.frameCount,
      row.phase,
      statusText(row),
    ]);
}

function allRowsForFamily(familyId) {
  return rows
    .filter((row) => row.family === familyId)
    .map((row) => [
      `\`${row.id}\``,
      row.title,
      familyById.get(row.family).label,
      row.contentId ? `\`${row.contentId}\`` : '—',
      axesText(row),
      row.framesPerDirection === 0 ? '—' : row.framesPerDirection,
      row.directions === 0 ? '—' : row.directions,
      frameSizeText(row),
      anchorText(row, false),
      outputsText(row),
      row.frameCount,
      row.priority,
      row.phase,
      statusText(row),
    ]);
}

const lines = [];
lines.push('# 首版美术资产逐件清单与计划表');
lines.push('');
lines.push(
  `> 状态：实时跟踪（机器可读单一真源：asset-plan.json）· 版本：v${plan.plan_version} · 更新：${plan.updated}`,
);
lines.push(
  '> 关联：Issue `#161`（资产列表整理）、Issue `#19`、Issue `#22`、Issue `#49`、Issue `#51` · 分族依据：[美术方向](../ART_DIRECTION.md)、[路线图](../ROADMAP.md) 美术资产分族',
);
lines.push(
  '> 本文件由 `node tools/render-asset-plan.mjs` 从 [asset-plan.json](asset-plan.json) 生成，请勿手改；修改计划请改 JSON 后重新运行生成命令。纯计划条目（0 文件）不写入 [assets.json](../../assets/manifest/assets.json)。',
);
lines.push('');
lines.push(plan.summary);
lines.push('');
lines.push('## 1. 两级结构与范围');
lines.push('');
lines.push('| 一级（层级） | 二级（资产族） | 范围 |');
lines.push('| --- | --- | --- |');
for (const level of plan.scope.levels) {
  for (const familyId of level.families) {
    const family = familyById.get(familyId);
    lines.push(`| ${level.label} | ${family.label} | ${cell(family.scope)} |`);
  }
}
lines.push('');
lines.push('**明确不进本美术表**');
lines.push('');
for (const item of plan.scope.excluded) {
  lines.push(`- **${item.item}**：${item.reason}`);
}
lines.push('');
lines.push(
  `**内容主键覆盖口径**：从 \`src/content\` 抽取 terrain ${plan.source.contentCounts.terrain}、buildings ${plan.source.contentCounts.buildings}、goods ${plan.source.contentCounts.goods}、units ${plan.source.contentCounts.units}、资源点 ${plan.source.contentCounts.resourceNodes}（地图 resourceNodes 的 goodId）；recipes ${plan.source.contentCounts.recipes}、maps ${plan.source.contentCounts.maps}、missions ${plan.source.contentCounts.missions} 不是可渲染资产主键，不进入资产行。共 ${plan.assets.length} 条计划行，覆盖上述全部可渲染内容主键且无重复遗漏；每条有唯一稳定 ID、族、关联 content ID（或显式非内容来源）、变体轴、帧数或显式待确认标记。`,
);
lines.push('');
lines.push('## 2. 维度字典（已锁定）');
lines.push('');
lines.push(
  `- **方向**：${plan.dimensions.directions.count} 方向（${plan.dimensions.directions.values.join('、')}），${plan.dimensions.directions.mirroring ? '允许镜像' : '不镜像'}；${plan.dimensions.directions.note}。`,
);
lines.push(
  `- **资源点状态**：${plan.dimensions.resourceStates.map((state) => `${state.label}（${state.id}）`).join(' / ')}。`,
);
lines.push(
  `- **建筑状态**：${plan.dimensions.buildingStates
    .map(
      (state) =>
        `${state.label}（${state.id}${state.codeStatus ? `；core：${state.codeStatus}` : '；core 无对应状态'}）`,
    )
    .join(' / ')}。`,
);
lines.push(
  `- **停工原因叠加**：${plan.dimensions.stopReasons
    .map((reason) => `${reason.label}（\`${reason.code}\`，${reason.scope}）`)
    .join(' / ')}；对应 UI 状态图标，形状+颜色区分，不只靠颜色。`,
);
lines.push(
  `- **道路自动拼接**：${plan.dimensions.roadMasks.count} 个 4 向掩码（${plan.dimensions.roadMasks.bits}），${plan.dimensions.roadMasks.note}；规划/施工中/完工三态各 16 掩码。`,
);
lines.push('');
lines.push('**工人动作（每方向帧数，方向数 8）**');
lines.push('');
lines.push(
  table(
    ['动作键', '中文', '每方向帧数'],
    Object.entries(plan.dimensions.workerBaseActions).map(([key, value]) => [
      `\`${key}\``,
      value.label,
      value.framesPerDirection,
    ]),
  ),
);
lines.push('');
lines.push('**职业专属动作（工人动作集之上追加）**');
lines.push('');
lines.push(
  table(
    ['动作键', '中文', '每方向帧数'],
    Object.entries(plan.dimensions.workerJobActions).map(([key, value]) => [
      `\`${key}\``,
      value.label,
      value.framesPerDirection,
    ]),
  ),
);
lines.push('');
lines.push('**战斗动作（每方向帧数，方向数 8）**');
lines.push('');
lines.push(
  table(
    ['动作键', '中文', '每方向帧数'],
    Object.entries(plan.dimensions.combatActions).map(([key, value]) => [
      `\`${key}\``,
      value.label,
      value.framesPerDirection,
    ]),
  ),
);
lines.push('');
if (plan.dimensions.actionBindings) {
  lines.push('**代码状态/任务阶段 → 动作映射**');
  lines.push('');
  lines.push(
    table(
      ['代码来源', '状态/阶段', '映射动作', '说明'],
      plan.dimensions.actionBindings.map((binding) => [
        binding.source,
        `\`${binding.value}\``,
        binding.action,
        binding.note,
      ]),
    ),
  );
  lines.push('');
}
if (plan.professionAudit) {
  lines.push('**职业作业内容与代码支撑审计（全部职业）**');
  lines.push('');
  lines.push(
    table(
      ['职业', 'content ID', '计划动作', '代码与内容支撑', '缺口与待确认', '状态'],
      plan.professionAudit.map((audit) => [
        `${audit.label}（\`${audit.role}\`）`,
        audit.contentId ? `\`${audit.contentId}\`` : '—',
        audit.plannedActions,
        audit.codeSupport,
        audit.gaps,
        audit.status,
      ]),
    ),
  );
  lines.push('');
}
if (plan.originalBaseline) {
  const baseline = plan.originalBaseline;
  lines.push('### 2.1 原版基线与首版锁定对照');
  lines.push('');
  lines.push(baseline.evidence);
  lines.push('');
  lines.push('**原版单位动作类型（Unit.dat，13 种）**');
  lines.push('');
  lines.push(
    table(
      ['索引', '动作键', '原版名称', '说明'],
      baseline.actionTypes.map((action) => [
        action.index,
        `\`${action.id}\``,
        action.name,
        action.note,
      ]),
    ),
  );
  lines.push('');
  lines.push('**我方动作字典 → 原版基线映射**');
  lines.push('');
  lines.push(
    table(
      ['我方动作键', '原版基线', '类型', '说明'],
      baseline.dictionaryMapping.map((item) => [
        `\`${item.currentKey}\``,
        item.original,
        item.kind,
        item.note,
      ]),
    ),
  );
  lines.push('');
  lines.push('**原版可招募平民职业全集（14 种）**');
  lines.push('');
  lines.push(
    table(
      ['职业', '原版名称', 'content ID', '作业建筑', '作业脚本', '首版/数据状态'],
      baseline.civilianProfessions.map((profession) => [
        `\`${profession.role}\``,
        profession.originalName,
        profession.contentId ? `\`${profession.contentId}\`` : '—',
        profession.buildings.length
          ? profession.buildings.map((building) => `\`${building}\``).join('、')
          : '无固定建筑',
        profession.scripts,
        profession.releaseStatus,
      ]),
    ),
  );
  lines.push('');
  lines.push('**原版军事兵种全集（TSK 9 种 + 我方兼容兵种）**');
  lines.push('');
  lines.push(
    table(
      ['角色', '原版名称', 'content ID', '说明'],
      baseline.militaryUnits.map((unit) => [
        `\`${unit.role}\``,
        unit.originalName,
        unit.contentId ? `\`${unit.contentId}\`` : '—',
        unit.note,
      ]),
    ),
  );
  lines.push('');
  lines.push('**原版建筑全集（26 栋首版口径，排除项见下）**');
  lines.push('');
  lines.push(
    table(
      ['原版索引', '原版名称', 'content ID', '工人', '屋内动画/表现序列', '输入→产出', '状态'],
      baseline.buildings.map((building) => [
        building.originalIndex,
        building.originalName,
        `\`${building.contentId}\``,
        building.worker,
        building.animation,
        building.chain,
        building.note,
      ]),
    ),
  );
  lines.push('');
  lines.push('**原版货物表（Ware Types，28 种）**');
  lines.push('');
  lines.push(
    table(
      ['索引', '原版名称', 'content ID'],
      baseline.wares.map((ware) => [ware.index, ware.originalName, `\`${ware.contentId}\``]),
    ),
  );
  lines.push('');
  lines.push('**排除的原版项**');
  lines.push('');
  for (const excluded of baseline.excludedOriginal) {
    lines.push(`- ${excluded.originalName}：${excluded.reason}`);
  }
  lines.push('');
  lines.push('**我方原创替代与偏离（非原版 1:1）**');
  lines.push('');
  for (const deviation of baseline.customDeviations) {
    lines.push(`- \`${deviation.contentId}\`：${deviation.note}`);
  }
  lines.push('');
  lines.push(`**首版范围锁定（${baseline.lockDecisions.status}）**`);
  lines.push('');
  lines.push(baseline.lockDecisions.note);
  lines.push('');
  for (const item of baseline.lockDecisions.items) {
    lines.push(`- ${item}`);
  }
  lines.push('');
}
lines.push('**6 类搬运体态与货物映射**');
lines.push('');
lines.push(
  table(
    ['体态', '中文', '对应货物'],
    plan.dimensions.carryPostures.map((posture) => [
      `\`${posture.id}\``,
      posture.label,
      posture.goods.map((goodId) => `\`${goodId}\``).join('、'),
    ]),
  ),
);
lines.push('');
lines.push('**优先级分期**');
lines.push('');
lines.push(
  table(
    ['优先级', '分期', '说明'],
    Object.entries(plan.dimensions.priorityPhases).map(([key, value]) => [
      key,
      value.label,
      value.note,
    ]),
  ),
);
lines.push('');
lines.push('## 3. 命名规则');
lines.push('');
lines.push(
  `- **资产 ID**：${plan.naming.assetId.format}，例 \`${plan.naming.assetId.example}\`；${plan.naming.assetId.stability}。`,
);
lines.push('- **前缀（按族）**：');
for (const [familyId, prefixes] of Object.entries(plan.naming.prefixByFamily)) {
  lines.push(
    `  - ${familyById.get(familyId).label}：${prefixes.map((prefix) => `\`${prefix}\``).join('、')}`,
  );
}
lines.push(`- **变体**：${plan.naming.variantSuffix}。`);
lines.push(`- **content ID 关联**：${plan.naming.contentIdLink}。`);
lines.push(`- **货物双输出**：${plan.naming.oneRowTwoOutputs}。`);
lines.push('');
lines.push('## 4. 汇总（按族 / 优先级 / 阶段）');
lines.push('');
lines.push('**按族（条目数、输出帧数与显存粗算）**');
lines.push('');
lines.push(
  table(
    [
      '层级',
      '资产族',
      '条目数',
      '输出帧数',
      '原始 RGBA 显存',
      '图集页数（2048²，85%）',
      '压缩粗算',
    ],
    familyRows,
  ),
);
lines.push('');
lines.push('**按优先级**');
lines.push('');
lines.push(table(['优先级', '分期', '条目数', '输出帧数', '说明'], priorityRows));
lines.push('');
lines.push('**按制作阶段**');
lines.push('');
lines.push(table(['制作阶段', '条目数', '输出帧数', '说明'], phaseRows));
lines.push('');
lines.push('**按状态**');
lines.push('');
lines.push(table(['状态', '条目数', '输出帧数'], statusRows));
lines.push('');
lines.push('## 5. 单帧尺寸、图集与显存粗算');
lines.push('');
lines.push(
  `- **单帧尺寸基线**：地形/道路/迷雾 256×128（基准 128×64 px/格，2× 源尺寸）；资源点 256×256；建筑 512×512；角色 192×256；货物 128×128（世界精灵与 UI 图标同尺寸，双输出）；资源/建筑图标 128×128；命令/控制/状态图标 64×64；字体与文字样式非逐帧资产（帧数 0）。以上均为估算，待样张校准。`,
);
lines.push('');
lines.push('**公式**');
lines.push('');
for (const formula of estimates.formulas) {
  lines.push(`- ${formula}`);
}
lines.push('');
lines.push('**假设**');
lines.push('');
lines.push(
  `- 图集单页 ${estimates.atlas.pageWidth}×${estimates.atlas.pageHeight}（${(estimates.atlas.fillRatio * 100).toFixed(0)}% 填充率），按族分包；${estimates.atlas.note}。`,
);
lines.push(
  `- 显存口径：原始 RGBA8 无压缩按 ${bytesPerPixel} B/px；压缩粗算按 ${compressedBytesPerPixel} B/px；${
    estimates.vram.note
  }。`,
);
lines.push(
  `- 标签页显存预算 ${formatBytes(estimates.vram.budgetBytes)}（${estimates.vram.budgetBytes.toLocaleString('en-US')} B）；1 MB = 1,048,576 B。`,
);
lines.push(
  `- 结果：全部 ${allStats.entries} 条、${allStats.frames} 输出帧；原始 RGBA 显存约 ${formatBytes(allStats.rawBytes)}（精确 ${allStats.rawBytes} B），${
    allStats.rawBytes > estimates.vram.budgetBytes ? '已超' : '低于'
  } 512 MB 标签页预算；压缩粗算约 ${formatBytes(allStats.compressedBytes)}（精确 ${
    allStats.compressedBytes
  } B）；图集页数合计 ${allStats.pages} 页（按族分包向上取整）。角色动画占原始显存约 ${(
    (rows.filter((row) => row.family === 'characters').reduce((sum, row) => sum + row.rawBytes, 0) /
      allStats.rawBytes) *
    100
  ).toFixed(
    1,
  )}%。结论：2× 无压缩不可行，M8-01 需采用 2× + Basis/KTX2 压缩 + 按族分包懒加载，具体格式与压缩比在 M8-01 实测锁定。`,
);
lines.push('');
lines.push('## 6. P0 首批样张完整明细');
lines.push('');
lines.push(
  '范围：1 栋建筑全状态（仓库 6 视觉态）、道路自动拼接全集（规划/施工中/完工 × 16 掩码）、搬运工与建筑工、5 个货物图标（世界精灵 + UI 图标双输出）、菜单与文字样式（含字体待确认项）。锚点/挂点/单帧尺寸均为估算，标「待校准」。',
);
lines.push('');
lines.push(
  table(
    [
      '资产 ID',
      '族',
      'content ID',
      '变体轴与动作明细',
      '每方向帧数',
      '方向数',
      '单帧尺寸',
      '锚点与挂点（待校准）',
      '输出',
      '帧数合计',
      '阶段',
      '状态',
    ],
    p0Rows(),
  ),
);
lines.push('');
lines.push('## 7. 全量计划表（骨架与估算）');
lines.push('');
for (const family of plan.scope.families) {
  const familyAssets = rows.filter((row) => row.family === family.id);
  lines.push(`### ${family.label}（${family.id}，${familyAssets.length} 条）`);
  lines.push('');
  lines.push(
    table(
      [
        '资产 ID',
        '名称',
        '族',
        'content ID',
        '变体轴',
        '每方向帧数',
        '方向数',
        '单帧尺寸',
        '锚点（待校准）',
        '输出',
        '帧数合计',
        '优先级',
        '阶段',
        '状态',
      ],
      allRowsForFamily(family.id),
    ),
  );
  lines.push('');
}
lines.push('## 8. 计划表与 assets.json 对账规则');
lines.push('');
for (const rule of plan.reconciliation.rules) {
  lines.push(`- ${rule}`);
}
lines.push('');
lines.push('**制作阶段与 assets.json 状态映射**');
lines.push('');
lines.push(
  table(
    ['本表制作阶段', 'assets.json 状态', '说明'],
    plan.reconciliation.phaseStatusMapping.map((item) => [
      item.phase,
      `\`${item.manifestStatus}\``,
      item.note,
    ]),
  ),
);
lines.push('');
lines.push('**现有占位条目与计划映射**');
lines.push('');
lines.push(
  table(
    ['assets.json 条目 ID', 'kind', 'status / stage', '覆盖的计划范围', '说明'],
    plan.reconciliation.existingManifestEntries.map((entry) => [
      `\`${entry.manifestId}\``,
      entry.kind,
      `\`${entry.status} / ${entry.stage}\``,
      entry.planMapping,
      entry.note,
    ]),
  ),
);
lines.push('');
lines.push(
  `**后续校验脚本（本 Issue 不实现）**：归 ${plan.reconciliation.followUpValidation.owner}。${plan.reconciliation.followUpValidation.note}。`,
);
lines.push('');
lines.push('## 9. 待确认与发现清单');
lines.push('');
lines.push(
  table(
    ['编号', '标题', '状态', '说明'],
    plan.findings.map((finding) => [finding.id, finding.title, finding.status, finding.detail]),
  ),
);
lines.push('');
lines.push('## 10. 相关文档');
lines.push('');
lines.push(
  '- [asset-plan.json](asset-plan.json) · [首版里程碑方案](02-first-release.md) · [验收矩阵](verification-matrix.md) · [开放问题清单](open-questions.md)',
);
lines.push(
  '- [美术方向](../ART_DIRECTION.md) · [美术与音频资产必经工序手册](art-pipeline.md) · [素材政策](../ASSET_POLICY.md) · [音频方向](../AUDIO_DIRECTION.md) · [路线图](../ROADMAP.md)',
);
lines.push(
  '- [资产清单登记说明](../../assets/manifest/README.md) · [命名、术语与本地化基线](../design/04-naming-i18n.md) · [共享样式 token](../../src/styles/token.css) · [占位图标雪碧图](../../mockups/shared/icons.svg)',
);
lines.push(
  '- [美术方向](../ART_DIRECTION.md) · [素材政策](../ASSET_POLICY.md) · [资产清单](../../assets/manifest/README.md) · [资产工序手册](art-pipeline.md)',
);
lines.push(
  '- [计划审查意见（2026-12-28）](review-2026-12-28.md) · [计划第二轮审查意见（2026-12-28）](review-2026-12-28-round2.md)',
);
lines.push('');

writeFileSync(outputPath, lines.join('\n'), 'utf8');
console.log(`wrote ${outputPath}: ${rows.length} rows, ${allStats.frames} frames`);
