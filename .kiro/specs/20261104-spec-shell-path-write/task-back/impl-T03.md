---
STATUS: READY_FOR_REVIEW
TASK: T03
RC: 0
EVIDENCE: ../../../logs/impl-T03-test.log
---

## 变更摘要

单文件改动：`packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx`。

- 新增并导出 `SettingsPathTarget = string | readonly string[]`（紧随 `SettingsPathOp`），`normalizeTarget` 入参改用该类型，消除第二处字面重复。
- `SettingsCardShellRenderCtx` 新增 `commitPath` / `commitOps`；`statusOf` 参数由 `string` 泛化为 `SettingsPathTarget`。
- `commitPath(path, next)` = `runOps([{ op: 'set', path, value: next }])`：路径原样同序同段数入 op，不 join、不截断、不重排、不降级为单段字段名。
- `commitOps(ops)` = `runOps(ops)`：整批一次交核，一批只发一次宿主写请求，逐路径各自结算。
- 渲染处改为 `children({ value, commit, commitPath, commitOps, statusOf, disabled })`。
- 未动：`children` 其余成员、`value` 来源、`disabled` 派生式、卸载清定时器与 `mark` 语义、`SettingsScopeFace` 成员必选/可选性、CSS 与 `classes.ts`、其他包、用例文件、`src/client/index.ts`。

## 证据明细

- `pnpm -C packages/dsh-plugin-shared typecheck`：RC=0，`tsc --noEmit` 无输出 —— `logs/impl-T03-typecheck.log`。
- `pnpm -C packages/dsh-plugin-shared test`：RC=0，14 文件 / **132 passed / 0 failed**，其中壳 `tests/client/components/settings/settings-card-shell.spec.tsx` **17 passed** —— `logs/impl-T03-test.log`。
- 用例零改动：`git diff --stat -- packages/dsh-plugin-shared/tests` 输出为空。
- 文件面：`git status --porcelain -uall` 中与本 spec 相关的新增条目只有 `M packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx`（`logs/` 被 `.git/info/exclude` 忽略，未入表）。
- 未执行 `git add` / `git commit`；未跑 `pnpm check:all`（按任务卡排除）。
