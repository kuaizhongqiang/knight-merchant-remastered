/** Q-15a=A：类型化嵌套 as const 文案表，静态 import 编译打包，无运行时 fetch。 */

export const zhCN = {
  ui: {
    app: {
      eyebrow: '骑士与商人 · 技术基线',
      title: '骑士与商人：复刻版',
      subtitle: '修路、搬运、生产、供给、练兵、征战。',
      stack_item: '技术基线',
      world_preview_label: '等距网格预览',
      render_preview_label: 'PixiJS 渲染管线预览',
      footer_note: '非官方复刻 · 全新素材 · 开发中',
    },
    hud: {
      panel_label: '状态面板',
      tick_label: '模拟 tick',
      speed_label: '速度档',
      hash_label: '状态哈希',
      cheat_label: '修改器开关',
      cheat_on: '已开启',
      cheat_off: '已关闭',
      stock_label: '库存',
      stock_empty: '暂无库存条目',
      pause_button: '暂停',
      speed_1_button: '1×',
      speed_2_button: '2×',
      speed_4_button: '4×',
      save_button: '保存进度',
      load_button: '读取进度',
      save_status_saved: '已保存',
      save_status_loaded: '已读取',
      save_status_missing: '没有可读存档',
      save_status_invalid: '存档校验失败',
      briefing_label: '任务简报',
      pending_commands: '命令已排队，恢复运行后生效',
    },
    cheat: {
      panel_title: '官方修改器',
      toggle_label: '启用修改器命令',
      stock_good_label: '货物 ID',
      stock_quantity_label: '数量',
      apply_stock_button: '设置库存',
      hint: '修改器默认关闭，仅本地玩家授权。',
    },
    control: {
      pan: '方向键 / WASD 平移',
      zoom: '滚轮缩放 0.75×–2×',
      reset_zoom: 'Home 重置 100%',
      select: '左键选择',
      cancel: '右键 / Esc 取消',
      pause: 'Space 暂停',
      speed: '1 / 2 / 3 对应 1× / 2× / 4×',
      cheat_panel: 'F10 修改器',
    },
    alert: {
      icon_info: 'i',
      icon_warning: '!',
      icon_error: '×',
      severity_info: '提示',
      severity_warning: '警告',
      severity_error: '错误',
      empty: '当前没有告警',
      dismiss: '关闭告警',
    },
  },
  alert: {
    no_stock: '库存不足，生产或服务已暂停。',
    command_rejected: '命令被权威模拟拒绝，请检查权限与修改器开关。',
    invalid_payload: '命令参数无效，请重新下达。',
    no_materials: '材料不足，施工或生产已暂停。',
    no_road: '道路未连通，建筑无法收到材料。',
    no_worker: '缺少空闲工人，施工已暂停。',
    warehouse_full: '仓库已满，货物无法入仓。',
    locked: '建筑尚未解锁，请先完成前置建筑。',
    out_of_bounds: '目标超出地图边界。',
    invalid_terrain: '目标地形不可建造。',
    occupancy_conflict: '目标地块已被占用。',
    already_exists: '该位置已有道路。',
    not_found: '目标道路不存在。',
    unknown_entity: '目标实体不存在。',
    unknown_building: '未知建筑类型。',
    cross_faction: '禁止跨阵营操作。',
    invalid_quantity: '材料数量无效。',
    already_complete: '建筑已经完工。',
    construction_complete: '建筑施工完成。',
    construction_cancelled: '施工已取消，已送达材料返还仓库。',
    no_input: '缺少生产原料，生产已暂停。',
    production_complete: '生产完成。',
    no_food: '食物供应不足，生产已暂停。',
    workers_eating: '工人在用餐，生产已暂停。',
    haul_completed: '搬运送达完成。',
    haul_interrupted: '道路中断，搬运任务已退回。',
    gather_completed: '采集完成并入仓。',
  },
  mission: {
    tutorial_01: {
      briefing: '建立仓库并守住补给线。',
    },
  },
  content: {
    building: {
      warehouse: '仓库',
      sawmill: '锯木厂',
      mill: '磨坊',
      bakery: '面包房',
      mint: '铸币厂',
      woodcutter: '伐木屋',
      farm: '农舍',
      quarry: '采石场',
      gold_mine: '金矿',
    },
    terrain: {
      grass: '草地',
      rock: '石地',
      water: '水域',
      forest: '林地',
    },
    good: {
      wood: '木材',
      stone: '石料',
      plank: '木板',
      wheat: '小麦',
      flour: '面粉',
      bread: '面包',
      gold_ore: '金矿石',
      gold: '金币',
    },
    recipe: {
      plank_recipe: '木板配方',
      flour_recipe: '面粉配方',
      bread_recipe: '面包配方',
      gold_recipe: '金币配方',
    },
    unit: {
      carrier: '搬运工',
      builder: '建筑工',
    },
  },
} as const;

export type MessageCatalog = typeof zhCN;

export type MessageKey =
  | `ui.${keyof MessageCatalog['ui']}.${string}`
  | `alert.${keyof MessageCatalog['alert'] & string}`
  | `content.${keyof MessageCatalog['content']}.${string}`;

/** 同步查表；缺失键返回键名本身以便定位，不做异步回退或运行时请求。 */
export function getMessage(key: string): string {
  const parts = key.split('.');
  let node: unknown = zhCN;
  for (const part of parts) {
    if (node === null || typeof node !== 'object' || !(part in node)) return key;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : key;
}
