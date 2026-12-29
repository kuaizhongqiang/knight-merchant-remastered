/** 存档迁移注册表：旧版存档按版本链迁移到当前 schema 版本（ADR-0004 第 10 条）。 */

import { createDefaultHands } from '../contracts/world.ts';
import { SAVE_SCHEMA_VERSION, validateSave, type SaveValidationResult } from './save.ts';
import { SYSTEM_SLOTS } from './systems/slots.ts';

export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;

function migrateV0ToV1(raw: Record<string, unknown>): Record<string, unknown> {
  return {
    ...raw,
    schemaVersion: 1,
    hands: Array.isArray(raw.hands) && raw.hands.length > 0 ? raw.hands : createDefaultHands(),
    cheatModeEnabled: raw.cheatModeEnabled === true,
    enabledSlots: Array.isArray(raw.enabledSlots) ? raw.enabledSlots : [...SYSTEM_SLOTS],
    commandQueue: raw.commandQueue ?? { pending: [], nextCommandId: 1 },
    events: raw.events ?? [],
    settings: raw.settings ?? { speed: 1 },
  };
}

export const MIGRATIONS: Readonly<Record<number, Migration>> = {
  0: migrateV0ToV1,
};

export function migrateSave(raw: unknown): SaveValidationResult {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['存档根必须是对象'] };
  }
  let current: Record<string, unknown> = { ...(raw as Record<string, unknown>) };
  let version = current.schemaVersion;
  while (typeof version === 'number' && version < SAVE_SCHEMA_VERSION) {
    const migration = MIGRATIONS[version];
    if (migration === undefined) {
      return { ok: false, errors: [`缺少 schema 版本 ${version} → ${version + 1} 的迁移函数`] };
    }
    current = migration(current);
    version = current.schemaVersion;
  }
  if (version !== SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      errors: [`存档 schema 版本过高或非法：${String(version)}，当前支持 ${SAVE_SCHEMA_VERSION}`],
    };
  }
  return validateSave(current);
}
