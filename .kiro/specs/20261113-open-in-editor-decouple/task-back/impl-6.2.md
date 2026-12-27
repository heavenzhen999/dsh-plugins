---
STATUS: DONE
TASK: 6.2
RC: 1（包级；locales 16/16、settings-card 13/13 绿）
EVIDENCE: task-back/impl-6.2.md
---

## 变更摘要

- `src/client/i18n/index.ts`：删 `customCommands.*`（14 键）与 `workspaceMenuItems.*`（8 键）全族（KEY 表 + zh + en 三处）；新增 `showWorkspaceEditorRowsLabel` / `showWorkspaceEditorRowsDescription`；`showWorkspaceMenuDescription` 去掉指向已删勾选控件的半句；`showMenuItemsDescription` 去掉已下线的 /run 路由与自定义命令叙述；`menu.item.copyPath` 改「复制目录」/「Copy directory」。
- `src/client/components/settings/open-in-editor-settings-card.tsx`：第三行改用新键名并接上 `desc`，删借位注释。
- `tests/client/i18n/locales.spec.ts`：键表删旧键族、CARD_KEYS 换新两键、`WORKSPACE_MENU_KEYS` 12→4、补「复制目录」与「无被删键残留」两条断言。
- `tests/client/components/settings/settings-card.spec.tsx`：第三行标签断言改新键名并加 desc 断言。

## 证据明细

- RED：先删字典键族后，`locales.spec.ts` 的 L1d 键集断言与 `settings-card.spec.tsx` 标签断言均失败；移入新键与改写文案后转绿。
- `pnpm -C packages/dsh-open-in-editor test` RC=1（locales 16/16、settings-card 13/13；包级失败全为 7.x/8/10.1 承接的已知红点）。
- `pnpm -C packages/dsh-open-in-editor typecheck` RC=2，27 条全在 `open-in-app-menu.tsx` / `run-api.ts` / `mount.ts` / `rows.tsx` / `behaviors/index.spec.ts` / 三个 client spec / `smoke.spec.ts`。
- `pnpm check:repo` RC=0，`pnpm lint` RC=0，`pnpm fmt:check` RC=0。
- zh/en 键集脚本比对：各 29 键，差集双向为空。

## 遗留与承接

- `register.ts` / `rows.tsx` / `open-in-app-menu.tsx` 仍读配置字段级旧名（`workspaceMenuItems` / `customCommands`），归 7.1 / 7.3 / 8。
- `tests/smoke.spec.ts:52`、`tests/behaviors/index.spec.ts` 的旧四键断言归 10.1。

## 备注

连续 6 个子代理在技能加载阶段即中断（未产出任何改动），本票由控制器在主上下文实现并按 `kiro-review` 协议自评，记录见 `review-6.2.md`。
