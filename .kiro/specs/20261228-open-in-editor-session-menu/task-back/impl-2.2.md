---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要

- `packages/dsh-open-in-editor/src/client/i18n/index.ts`：按 design `SettingsCopyAndLocaleMeta` 表逐字更新 `settings.showMenuItems.label`、`settings.showMenuItems.description`、`settings.description` 的 zh/en 文案（显示名「会话菜单打开方式」/ `Session menu Open with`；说明覆盖会话头「更多」菜单与会话行菜单、与「工作区菜单打开行」独立，移除「覆盖官方」/`Override` 表述）；配置键、默认值、保存语义与控件结构未动。
- `locale/zh.json`、`locale/en.json`：同步 `meta.description`；`package.json` 仅更新 `description`，与英文 meta 描述逐字一致。
- 同步逐字断言：`tests/client/i18n/locales.spec.ts` 新增 L1j（新文案逐字 + 全表无旧「覆盖」/`Override`）；`tests/locale-meta.spec.ts` 更新中英元数据期望并新增无旧口径断言；`tests/client/components/settings/settings-card.spec.tsx` 新增设置卡新显示名/说明逐字断言。
- 未修改 `tasks.md`、配置键、默认值、保存逻辑、设置卡结构、控件、版本号或其它源码/文档；未创建提交。

## 证据明细

- RED（实现前）：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/i18n/locales.spec.ts tests/locale-meta.spec.ts tests/client/components/settings/settings-card.spec.tsx --maxWorkers=1` → RC=1，3 failed files / 4 failed tests（如 `Expected: "会话菜单打开方式"` / `Received: "覆盖会话打开菜单"`）。
- GREEN：
  - `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → RC=0，`Test Files 35 passed (35)`，`Tests 645 passed (645)`。
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- 中英文键集对称：`locales.spec.ts` L1d 双向键集断言通过，且 en 表 `satisfies Record<OpenInEditorKey, string>` 由 typecheck 锁定。
- 旧「覆盖」/`Override` 口径不再出现：L1j、`locale-meta.spec.ts`、`settings-card.spec.tsx` 断言通过；目标源/元数据文件 grep 无「覆盖会话打开菜单」/`Override the session`/「覆盖官方」。
- 完整命令输出：`task-back/impl-2.2.log`（含 RED 失败段与 GREEN 通过段）。
