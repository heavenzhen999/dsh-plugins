---
STATUS: DONE
TASK: 2.3
RC: 0
EVIDENCE: task-back/logs/test-wt-23-red.log, task-back/logs/test-wt-23.log, task-back/logs/typecheck-wt-23.log
---

## 变更摘要

- 新建 `src/client/components/settings/worktree-fields.ts`：导出 `WORKTREE_FIELDS`（`readonly ConfigFieldSpec[]`），恰四项布尔字段，键序逐位取包内开关表；默认值逐项读 `WORKTREE_SWITCH_DEFAULTS.<key>`，本表不写第二份字面量；取词键用包内既有的 8 个开关文案键（`KEY.show*Label` / `KEY.show*Description`）；不声明 `disabledReasonKey`、`path`；`dirName` 缺席。
- 本包字典 `src/client/i18n/index.ts`：`KEY` 补 `settingsResetDefault` / `settingsInvalidValue`（键名与字面量均与 M1 先例 `dsh-cost-panel` 同名同形），zh 补「恢复默认」「取值不合法」、en 补「Restore default」「Invalid value」。
- 新建 `tests/client/components/settings/worktree-fields.spec.ts`（16 条）。
- 未触碰共享包、卡片（`worktree-settings-card.tsx`）、`settings/switches.ts`、注册点、`tasks.md`；无 `TODO` / `TBD` / `FIXME`。

## 键序证据（硬要求 1）

`packages/dsh-git-worktree/src/shared/worktree-switches.ts` 的实际声明顺序（`WORKTREE_SWITCH_KEYS` 字面量，逐字抄录）：

1. `showSessionBadge`
2. `showForkEntries`
3. `showArmingPanel`
4. `showWorkspaceMenuRow`

字段表按此顺序逐位落位；`WORKTREE_SWITCH_DEFAULTS` 同序同键、四值全 `true`。测试以 `WORKTREE_SWITCH_KEYS` / `WORKTREE_SWITCH_DEFAULTS` 自身为基准比对（不从任务文字旁抄顺序），另加一条按声明序逐位硬比的独立判据。

## 证据明细

- RED：`pnpm -C packages/dsh-git-worktree test` → `RC=1`，`FAIL tests/client/components/settings/worktree-fields.spec.ts`，`Error: Cannot find module '../../../src/client/components/settings/worktree-fields.ts'`；`Test Files 1 failed | 39 passed (40)` / `Tests 905 passed (905)`（既有套件基线全绿）。日志 `task-back/logs/test-wt-23-red.log`。
- GREEN：`pnpm -C packages/dsh-git-worktree test` → `RC=0`，`Test Files 40 passed (40)` / `Tests 921 passed (921)`（905 基线 + 16 新增；本仓 `test` 恒跑全包，无过滤）。日志 `task-back/logs/test-wt-23.log`。
- 类型：`pnpm -C packages/dsh-git-worktree typecheck` → `RC=0`（`tsc --noEmit` 无诊断输出）。日志 `task-back/logs/typecheck-wt-23.log`。
- 静态核对：`grep -n '重置' packages/dsh-git-worktree/src/client/i18n/index.ts` → RC=1（零命中）；`grep -n 'dirName' .../worktree-fields.ts` → 仅第 15 行注释声明「不进字段表」，无字段位；`grep -n 'TODO\|TBD\|FIXME'` 三个改动文件 → RC=1（零命中）；`grep -n '恢复默认|Restore default'` → zh 343-344 行、en 491 行命中。

## 测试守护面（16 条，逐条对应可观察完成条件）

- 字段数 = 开关数 = 4；字段名逐位等于 `WORKTREE_SWITCH_KEYS` + 按声明序逐位硬比；字段名无重复且集合恰等于开关键集合。
- 默认值表 deep-equal `WORKTREE_SWITCH_DEFAULTS` 且等于 `{四键皆 true}`；逐项 `defaultValue === true`。
- `dirName` 不在字段名序列、不在默认值表、不借道混入（每项 `field` 必须落在 `WORKTREE_SWITCH_KEYS` 内）。
- 规格只带取词键：四行 label/hint 的成品文案在 zh / en 两侧均存在且非空；四行取词键与开关键逐位对应（防串行换序）；形态全 `boolean`；无 `disabledReasonKey`；无 `path`。
- 字典：`KEY.settingsResetDefault === 'settingsResetDefault'`、`KEY.settingsInvalidValue === 'settingsInvalidValue'`；两键在 zh / en 各存在；zh 复位文案逐字「恢复默认」且不含「重置」；本包 zh 字典**全文**不含「重置」；en 与 zh 的非法值文案非空。

## 设计对照

- 字段表形状与 `design.md`「Components and Interfaces → 包内字段表」（`ConfigFieldSpec` 数组、`kind: 'boolean'`、`field` 与包内 schema 键同字、`defaultValue` 与包内默认值同源、只带 `labelKey` / `hintKey`）一致；文件位置与命名取「File Structure Plan → Directory Structure」的 `settings/worktree-fields.ts` / `WORKTREE_FIELDS`。
- 「Data Models」备注「`dirName` 不在配置页」由字段表缺席 + 测试断言双重钉住。

## CONCERNS

- 同一 worktree 内可见并行票 2.2 的改动（`packages/dsh-open-in-editor/src/client/{i18n/index.ts,settings/open-in-editor-fields.ts}` 与其 spec）在工作区未提交，非本票改动，本票未触碰；回执与日志只覆盖本票三个文件。
- 字段表尚未被任何注册点消费（接线属 3.4 / 注册点票），故本票无运行时可见面；卡片与 `settings/switches.ts` 按边界未动。
