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

// 生成时校验（#174/#178）：资源点与资源图标计划行覆盖一致；待确认 finding 必须在 lockDecisions/releaseScope 中列出。
const resourceIds = rows
  .filter((row) => row.id.startsWith('resource-'))
  .map((row) => row.contentId)
  .sort();
const resourceIconIds = rows
  .filter((row) => row.id.startsWith('icon-resource-'))
  .map((row) => row.contentId)
  .sort();
if (JSON.stringify(resourceIds) !== JSON.stringify(resourceIconIds)) {
  throw new Error(
    `资源点与资源图标计划行覆盖不一致：resource-*=${resourceIds.join(',')}；icon-resource-*=${resourceIconIds.join(',')}`,
  );
}
if (plan.findings && plan.originalBaseline?.lockDecisions) {
  const coverageText = `${JSON.stringify(plan.originalBaseline.lockDecisions)}${JSON.stringify(plan.releaseScope ?? {})}`;
  for (const finding of plan.findings) {
    if (
      typeof finding.status === 'string' &&
      finding.status.startsWith('待确认') &&
      !coverageText.includes(finding.id)
    ) {
      throw new Error(`待确认 finding ${finding.id} 未在 lockDecisions/releaseScope 中列出`);
    }
  }
}

/** 由序列公式复核作业步数：#177 要求 workSteps 与 workSequence 一致（小数向上取整）。 */
function expectedWorkSteps(sequence) {
  if (sequence.includes('累计 150 步')) return 150;
  let src = sequence;
  if (src.includes('：')) src = src.slice(src.indexOf('：') + 1);
  src = src.replace(/（[^）]*）/g, '');
  const match = src.match(/[A-Za-z0-9+×.()\s]+/);
  const formula = (match ? match[0] : '').replace(/\s+/g, '');
  if (formula.length === 0) return null;
  const range = formula.match(/haWork(\d+)\.\.haWork(\d+)/);
  if (range) return Number(range[2]) - Number(range[1]) + 1;
  if (formula.includes('×N')) return null;
  let index = 0;
  const parseExpr = (stopAtParen) => {
    let total = 0;
    while (index < formula.length) {
      if (formula[index] === ')') {
        if (stopAtParen) break;
        throw new Error(`workSequence 公式括号不匹配：${sequence}`);
      }
      if (formula[index] === '+') {
        index += 1;
        continue;
      }
      const rest = formula.slice(index);
      const group = rest.match(/^(\d+(?:\.\d+)?)×\(/);
      if (group) {
        index += group[0].length;
        const inner = parseExpr(true);
        if (formula[index] !== ')') throw new Error(`workSequence 公式缺少右括号：${sequence}`);
        index += 1;
        total += Number(group[1]) * inner;
        continue;
      }
      const term = rest.match(/^haWork\d+(?:×(\d+(?:\.\d+)?))?/);
      if (!term) throw new Error(`无法解析 workSequence 公式：${sequence}`);
      index += term[0].length;
      if (term[1] === undefined) total += 1;
      else {
        const multiplier = Number(term[1]);
        total += multiplier < 1 ? multiplier : 1;
      }
    }
    return total;
  };
  return Math.ceil(parseExpr(false) - 1e-9);
}
if (plan.buildingWorkModel) {
  for (const building of plan.buildingWorkModel) {
    if (!building.workActions || building.workActions.length === 0) continue;
    const expected = expectedWorkSteps(building.workSequence);
    if (expected === null) {
      if (building.workSteps !== null && building.workSteps !== undefined) {
        throw new Error(
          `建筑 ${building.contentId} 序列步数待定，但 workSteps=${building.workSteps}`,
        );
      }
    } else if (building.workSteps !== expected) {
      throw new Error(
        `建筑 ${building.contentId} workSteps=${building.workSteps} 与序列 ${building.workSequence} 复算 ${expected} 不一致`,
      );
    }
  }
}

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

const familyStats = plan.scope.families.map((family) => ({
  family,
  stats: aggregate(rows.filter((row) => row.family === family.id)),
}));
const totalPages = familyStats.reduce((sum, item) => sum + item.stats.pages, 0);
const familyRows = familyStats.map(({ family, stats }) => [
  levelById.get(family.level).label,
  family.label,
  stats.entries,
  stats.frames,
  formatBytes(stats.rawBytes),
  stats.pages,
  formatBytes(stats.compressedBytes),
]);
const allStats = { ...aggregate(rows), pages: totalPages };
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
      .map(([name, count]) => `${name}×${count}`)
      .join('/');
    const setLabel = row.variantAxes?.[0]?.values.join('/');
    parts.push(setLabel ? `动作集 ${setLabel}（${actions}）` : `动作（${actions}）`);
  }
  for (const axis of row.variantAxes ?? []) {
    if (row.actions && axis.name === 'actionSet') continue;
    const values = axis.values.join('/');
    parts.push(`${axis.name}×${axis.values.length}${verbose ? `（${values}）` : ''}`);
  }
  if (parts.length === 0) {
    const frames = row.framesPerDirection * row.directions;
    const outputs = (row.outputs ?? ['world-sprite']).length;
    if (frames > 1) return `逐帧动画×${frames}`;
    if (outputs > 1) return `单帧（${outputs} 输出）`;
    return '—（单帧）';
  }
  return parts.join('；');
}

function frameSizesFor(predicate) {
  const sizes = new Set();
  for (const row of rows.filter(predicate)) {
    if (row.frameSize) sizes.add(`${row.frameSize.width}×${row.frameSize.height}`);
  }
  return [...sizes].sort().join('、') || '—';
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
  `> 关联：Issue \`#${plan.issue}\`（资产列表整理）、Issue \`#19\`、Issue \`#22\`、Issue \`#49\`、Issue \`#51\` · 分族依据：[美术方向](../ART_DIRECTION.md)、[路线图](../ROADMAP.md) 美术资产分族`,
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
        `${state.label}（${state.id}；贴图态：${(state.spriteStates ?? []).map((value) => `\`${value}\``).join('/') || '—'}；core：${state.codeStatus ?? '无对应状态'}；原版映射：${state.originalMapping}；${state.designNote}${state.firstRelease === false ? '；首版不产出、不计帧' : ''}）`,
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
if (plan.dimensions.actionBaseline) {
  const actionBaseline = plan.dimensions.actionBaseline;
  lines.push('**原版动作基线（Unit.dat 13 种动作类型，每方向帧数；方向数 8）**');
  lines.push('');
  lines.push(actionBaseline.note);
  lines.push('');
  lines.push(
    table(
      ['索引', '动作键', '原版名称', '每方向帧数', '说明'],
      actionBaseline.originalActions.map((action) => [
        action.index,
        `\`${action.key}\``,
        action.originalName,
        action.framesPerDirection,
        action.note,
      ]),
    ),
  );
  lines.push('');
  lines.push('**派生动作（不单独出帧）**');
  lines.push('');
  lines.push(
    table(
      ['动作键', '派生来源', '每方向帧数', '适用', '说明'],
      actionBaseline.derivedActions.map((action) => [
        `\`${action.key}\``,
        action.from,
        action.framesPerDirection,
        action.appliesTo,
        action.note,
      ]),
    ),
  );
  lines.push('');
  lines.push('**原创扩展动作（非原版 1:1，计额外帧）**');
  lines.push('');
  lines.push(
    table(
      ['动作键', '每方向帧数', '适用', '理由与说明'],
      actionBaseline.extensionActions.map((action) => [
        `\`${action.key}\``,
        action.framesPerDirection,
        action.appliesTo,
        action.rationale,
      ]),
    ),
  );
  lines.push('');
  lines.push('**移除 / 替换 / 并入的旧动作键**');
  lines.push('');
  lines.push(
    table(
      ['旧动作键', '处置', '替代/去向', '说明'],
      actionBaseline.removedOrReplaced.map((item) => [
        `\`${item.key}\``,
        item.disposition,
        item.replacement,
        item.note,
      ]),
    ),
  );
  lines.push('');
}
if (plan.dimensions.actionSetsByRole) {
  lines.push('**职业动作集（按职业取原版动作子集，actionSetsByRole）**');
  lines.push('');
  lines.push(
    table(
      ['动作集', '适用', '动作（每方向帧数）', '每方向合计', '说明'],
      Object.entries(plan.dimensions.actionSetsByRole).map(([name, set]) => [
        `\`${name}\``,
        set.label,
        Object.entries(set.actions)
          .map(([key, value]) => `${key} ${value}`)
          .join(' / '),
        set.framesPerDirection,
        set.note,
      ]),
    ),
  );
  lines.push('');
}
if (plan.dimensions.carryPoseByGood) {
  lines.push('**货物搬运叠加映射（30 货物 → walk_booty / walk_booty2）**');
  lines.push('');
  lines.push(
    table(
      ['货物 content ID', '搬运步态', '说明'],
      plan.dimensions.carryPoseByGood.map((item) => [
        `\`${item.goodId}\``,
        `\`${item.pose}\``,
        item.poseLabel,
      ]),
    ),
  );
  lines.push('');
}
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
      ['索引', '动作键', '原版名称', '每方向帧数', '说明'],
      baseline.actionTypes.map((action) => [
        action.index,
        `\`${action.id}\``,
        action.name,
        action.framesPerDirection ?? '—',
        action.note,
      ]),
    ),
  );
  lines.push('');
  lines.push('**我方动作字典 → 原版基线映射**');
  lines.push('');
  lines.push(
    table(
      ['我方动作键', '原版基线', '类型', '每方向帧数', '处置', '说明'],
      baseline.dictionaryMapping.map((item) => [
        `\`${item.currentKey}\``,
        item.original,
        item.kind,
        item.framesPerDirection ?? '—',
        item.disposition ?? '—',
        item.note,
      ]),
    ),
  );
  lines.push('');
  lines.push('**原版可招募平民职业全集（14 种）**');
  lines.push('');
  lines.push(
    table(
      ['职业', '原版名称', 'content ID', '动作集', '作业建筑', '作业脚本', '首版/数据状态'],
      baseline.civilianProfessions.map((profession) => [
        `\`${profession.role}\``,
        profession.originalName,
        profession.contentId ? `\`${profession.contentId}\`` : '—',
        profession.actionSet ? `\`${profession.actionSet}\`` : '—',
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
      ['角色', '原版名称', 'content ID', '动作集', '说明'],
      baseline.militaryUnits.map((unit) => [
        `\`${unit.role}\``,
        unit.originalName,
        unit.contentId ? `\`${unit.contentId}\`` : '—',
        unit.actionSet ? `\`${unit.actionSet}\`` : '—',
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
  for (const locked of baseline.lockDecisions.locked ?? []) {
    lines.push(`- 已锁定 · ${locked.topic}：${locked.decision}`);
  }
  for (const item of baseline.lockDecisions.items) {
    lines.push(`- 仍待锁定：${item}`);
  }
  lines.push('');
}
if (plan.releaseScope) {
  const scope = plan.releaseScope;
  lines.push('**首版范围锁定清单（releaseScope 逐项处置）**');
  lines.push('');
  lines.push(`> 状态：${scope.status}`);
  lines.push('>');
  lines.push(`> ${scope.note}`);
  lines.push('');
  lines.push('**锁定决定（RS-*）**');
  lines.push('');
  lines.push(
    table(
      ['编号', '议题', '决定', '原因', 'Issue'],
      scope.decisions.map((decision) => [
        decision.id,
        decision.topic,
        decision.decision,
        decision.reason,
        decision.issue,
      ]),
    ),
  );
  lines.push('');
  lines.push('**职业逐项处置（原版 14 平民 + TSK 9 军事 + 2 兼容 = 25 单位）**');
  lines.push('');
  lines.push(
    table(
      ['职业', 'content ID', '分组', '原版名称', '首版处置', '原因', 'Issue'],
      scope.professions.map((item) => [
        `${item.label}（\`${item.role}\`）`,
        `\`${item.contentId}\``,
        item.group,
        item.originalName,
        item.disposition,
        item.reason,
        item.issue,
      ]),
    ),
  );
  lines.push('');
  lines.push('**建筑逐项处置（原版 26 栋 + 我方设计 2 栋 = 28 栋）**');
  lines.push('');
  lines.push(
    table(
      ['索引', '建筑', 'content ID', '资产 ID', '首版处置', '原因', 'Issue'],
      scope.buildings.map((item) => [
        item.originalIndex ?? '—',
        item.originalName,
        `\`${item.contentId}\``,
        `\`${item.assetId}\``,
        item.disposition,
        item.reason,
        item.issue,
      ]),
    ),
  );
  lines.push('');
  lines.push('**货物逐项处置（原版 28 货物 + 我方原创 2 货物 = 30 货物）**');
  lines.push('');
  lines.push(
    table(
      ['索引', '货物', 'content ID', '首版处置', '原因', 'Issue'],
      scope.wares.map((item) => [
        item.originalIndex ?? '—',
        item.originalName,
        `\`${item.contentId}\``,
        item.disposition,
        item.reason,
        item.issue,
      ]),
    ),
  );
  lines.push('');
}
if (plan.professionWorkflows) {
  lines.push('**逐职业动作子集与作业脚本（professionWorkflows，25 单位）**');
  lines.push('');
  lines.push(
    table(
      [
        '职业',
        '分组',
        '动作集',
        '动作键',
        '作业脚本（状态序列→动作；core 可触发）',
        '触发状态',
        '备注与 core 支撑',
      ],
      plan.professionWorkflows.map((workflow) => [
        `${workflow.label}（\`${workflow.role}\`）`,
        workflow.group,
        `\`${workflow.actionSet}\``,
        workflow.actions.join(' / '),
        workflow.workScripts
          .map(
            (script) =>
              `${script.label}${script.building ? `〔${script.building}〕` : ''}：${script.steps}（动作：${script.actions.join('/')}；core：${script.coreStatus}）`,
          )
          .join('；') + `；用餐：${workflow.goEat}`,
        workflow.triggerStatus,
        `${workflow.notes || ''}；core：${workflow.coreTrigger}`,
      ]),
    ),
  );
  lines.push('');
}
if (plan.buildingWorkModel) {
  lines.push('**建筑作业与动画模型（buildingWorkModel，28 栋）**');
  lines.push('');
  if (plan.dimensions.workStepsRule) {
    lines.push(`> 步数规则：${plan.dimensions.workStepsRule}`);
    lines.push('');
  }
  lines.push(
    table(
      [
        '索引',
        '原版/建筑名',
        'content ID',
        '来源',
        '工人',
        '运行态映射',
        '建造阶段',
        '屋内工作序列',
        '子动作（步数）',
        '帧数（基底+工作+附加）',
        '附加动画叠加',
        '偏离/备注',
      ],
      plan.buildingWorkModel.map((building) => [
        building.originalIndex ?? '—',
        building.originalName,
        `\`${building.contentId}\``,
        building.origin === 'our-design' ? '我方设计' : '原版基线',
        building.workerLabel,
        building.runStates,
        building.constructionPhases,
        building.workSequence,
        building.workActions.length
          ? `${building.workActions.join('+')}（${
              building.workSteps === null || building.workSteps === undefined
                ? (building.workStepsFormula ?? '待定')
                : `${building.workSteps} 步${building.workOrigin === 'our-design' ? '，我方模板' : ''}`
            }）`
          : '—',
        `${building.frames.base}+${building.frames.work}+${building.frames.fx}=${building.frames.total}`,
        `旗${building.smoke ? '/烟' : ''}；叠加行：${building.overlays.work ? `\`${building.overlays.work}\` + ` : ''}\`${building.overlays.fx}\`（haFire/damaged 经 #164 列为后续范围、不计首版帧）`,
        building.deviation || '原版同名',
      ]),
    ),
  );
  lines.push('');
  const buildingRows = rows.filter((row) => row.family === 'buildings');
  const baseRows = buildingRows.filter((row) => !row.overlayType);
  const workRows = buildingRows.filter((row) => row.overlayType === 'work');
  const fxRows = buildingRows.filter((row) => row.overlayType === 'fx');
  const sumFrames = (list) => list.reduce((sum, row) => sum + row.frameCount, 0);
  lines.push(
    `建筑族帧数构成：基底 ${baseRows.length} 行（每栋 6 贴图态，512×512）${sumFrames(baseRows)} 帧 + 屋内工作叠加 ${workRows.length} 行（256×256）${sumFrames(workRows)} 帧 + 附加叠加（旗/烟）${fxRows.length} 行（256×256）${sumFrames(fxRows)} 帧 = 合计 ${sumFrames(buildingRows)} 帧；damaged（28 帧）与 haFire（28×8=224 帧）经 #164 决定列为后续范围、首版不产出、不计入首版帧数。`,
  );
  lines.push('');
}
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
  `- **单帧尺寸基线（由计划行 frameSize 动态汇总）**：地形与道路 ${frameSizesFor((row) => row.family === 'terrain-road')}（地形基准 128×64 px/格、2× 源尺寸 256×128）；建筑基底 ${frameSizesFor((row) => row.family === 'buildings' && !row.overlayType)}；建筑叠加层（屋内工作/旗/烟）${frameSizesFor((row) => row.family === 'buildings' && row.overlayType)}；角色 ${frameSizesFor((row) => row.family === 'characters')}；货物 ${frameSizesFor((row) => row.family === 'goods')}（世界精灵与 UI 图标同尺寸，双输出）；图标 ${frameSizesFor((row) => row.family === 'icons')}；字体与文字样式非逐帧资产（帧数 0）。像素/格与建筑、角色画布基线已由 M8-02-0 灰盒（#193）标定，其余明细与风格样张仍待样张校准。`,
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
  } ${formatBytes(estimates.vram.budgetBytes)} 标签页预算；压缩粗算约 ${formatBytes(allStats.compressedBytes)}（精确 ${
    allStats.compressedBytes
  } B）；图集页数合计 ${allStats.pages} 页（按族分包向上取整求和，各族分项之和见 §4）。角色动画占原始显存约 ${(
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
const p0List = rows.filter((row) => row.priority === 'P0');
const p0Frames = p0List.reduce((sum, row) => sum + row.frameCount, 0);
const p0Summary = plan.scope.families
  .map((family) => {
    const list = p0List.filter((row) => row.family === family.id);
    if (list.length === 0) return null;
    return `${family.label} ${list.length} 行（${list.reduce((sum, row) => sum + row.frameCount, 0)} 帧）`;
  })
  .filter(Boolean)
  .join('、');
lines.push(
  `范围（由 P0 资产行动态推导）：共 ${p0List.length} 行 / ${p0Frames} 帧：${p0Summary}。锚点/挂点/单帧尺寸以行内状态为准（「已校准（#193）」为 M8-02-0 灰盒标定；「待校准」为仍待样张校准）。`,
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
      '锚点与挂点（状态见行）',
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
        '锚点（状态见行）',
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
  `**后续校验脚本（本 Issue 不实现）**：归 ${plan.reconciliation.followUpValidation.owner}。${plan.reconciliation.followUpValidation.note.replace(/[。.]$/, '')}。`,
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
  '- [计划审查意见（2026-12-28）](review-2026-12-28.md) · [计划第二轮审查意见（2026-12-28）](review-2026-12-28-round2.md)',
);
lines.push('');

writeFileSync(outputPath, lines.join('\n'), 'utf8');
console.log(`wrote ${outputPath}: ${rows.length} rows, ${allStats.frames} frames`);
