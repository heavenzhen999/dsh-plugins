---
STATUS: READY_FOR_REVIEW
TASK: 1.1 (P) 新增显示方式三个选项的文案键并改写模型行说明
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/impl-1.1.log
---

## 变更摘要

- `src/client/i18n/index.ts`：`KEY` 新增 `modelBadgeOptionAlways` / `modelBadgeOptionMainOnly` / `modelBadgeOptionNever`（平台键 `settings.modelBadge.optionAlways|optionMainOnly|optionNever`），zh/en 两套齐备（显示/仅主会话/不显示 ↔ Show/Main session only/Never）。
- 同文件改写 `KEY.modelBadgeDescription` 文案为「选择模型徽章在会话头的显示方式：显示、仅主会话或不显示」/「Choose where the model badge appears: in every session, in the main session only, or never」，不再提 session id。
- 键集编译期锁沿用 `satisfies Record<UiPlusKey, string>`，zh/en 任一侧缺/多键 tsc 即红；`UiPlusKey` 联合自动纳入三键。
- `tests/client/i18n/locales.spec.ts`：说明文案真源副本同步改写；新增「显示方式三键（需求 5.3）」用例组（KEY 值面一致、两侧存在且逐字落盘、说明文案已改写且不含 session id）。
- session id 的配置键与文案键本票不动（由 1.3 / 4.2 承接），`tests/client/i18n` 其他断言未变。
- 整改（第 1 轮）：en 的 `modelBadgeDescription` 按 printWidth 拆成键名行 + 4 空格缩进字符串（文案文字未改），`npx oxfmt --check packages scripts` RC=0、全包用例 136 passed、typecheck RC=0。

## 证据明细

- 命令照票面执行，原始输出见 `task-back/impl-1.1.log`。
- RED（先写测试后跑）：`pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → RC=1，`Tests 4 failed | 132 passed (136)`；失败即为本票四个新增/改写断言（六键文案、KEY 值面、三键落盘、说明文案），均为「功能缺失」而非笔误。
- GREEN（补文案后同命令）：RC=0，`Test Files 12 passed (12)`，`Tests 136 passed (136)`。
- 类型：`pnpm -C packages/dsh-ui-plus typecheck` → RC=0（`tsc --noEmit` 无输出），编译期键集锁在两侧补齐后通过。
- 改动面：`git status --porcelain -uall` 仅 `packages/dsh-ui-plus/src/client/i18n/index.ts` 与 `packages/dsh-ui-plus/tests/client/i18n/locales.spec.ts`；未改 `tasks.md`，未提交。
