/** 存档迁移注册表：旧版存档按版本链迁移到当前 schema 版本（ADR-0004 第 10 条）。 */

export { MIGRATIONS, migrateSave, type Migration } from './save.ts';
