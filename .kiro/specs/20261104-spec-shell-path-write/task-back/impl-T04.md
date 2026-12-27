---
STATUS: READY_FOR_REVIEW
TASK: T04
RC: 0
EVIDENCE: ../../../logs/impl-T04-typecheck.log
---

## 变更摘要

`src/client/index.ts` 既有 re-export 块内新增一行 `type SettingsPathTarget`（按字母序落在 `SettingsPathOp` 与 `SettingsScopeFace` 之间），来源仍是 `./settings/settings-card-shell.tsx`。

- 既有 7 个导出名逐字未动；`SettingsPathOp` 的 `op` / `path` / `value?` 语义未动；无删除、无别名。
- 只改这一个文件，未 `git add` / `git commit`。
- numstat：`1	0	packages/dsh-plugin-shared/src/client/index.ts`

## 证据明细

- `pnpm -C packages/dsh-plugin-shared typecheck` → RC=0，日志 `logs/impl-T04-typecheck.log`
- `pnpm -C packages/dsh-plugin-shared test` → RC=0，14 文件 / 132 passed，日志 `logs/impl-T04-test.log`
- `git diff --numstat` 实测 `1	0`（1 行新增、0 行删除）
