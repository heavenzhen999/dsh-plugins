---
STATUS: DONE
TASK: 10.1
RC: 0（包内 426/426；typecheck / lint / fmt / check:repo 全 0；check:all 9 项全过）
EVIDENCE: task-back/impl-10.1.md
---

## 变更摘要

- `tests/smoke.spec.ts`：配置契约从四键迁到三键（`showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows` 默认全 true），并断言旧两键残留时按未知键忽略不抛错；删除 `/open` / `/open-list` 命令注册断言，改为断言默认门控下两条路由注册。
- `tests/behaviors/index.spec.ts`：删 `commands/` 两个命令名常量的 import、删 `core/command.ts` 的 `vi.mock` 与 `makeCommandRuntime` 替身、`makeConfig` 收敛为三键；`inject` 断言改为「不含 `commands`」（悬空 inject 已移除）；删「惰性 thunk」「注册 /open 与 /open-list」两条属命令面的用例，新增「不再注册任何斜杠命令」；`invalidate` 相关断言随命令 runtime 一并移除。
- 测试归属未变（两文件仍在 `tests/` 的既有位置，符合 `tests` 段约定）。

## 证据明细

- 包内测试 **426/426 全绿**（此前因依赖悬空长期为 0 test 的两文件恢复）。
- `pnpm -C packages/dsh-open-in-editor typecheck` RC=0（0 错）。
- `pnpm lint` RC=0、`pnpm fmt:check` RC=0、`pnpm check:repo` RC=0。
- `pnpm check:all` **9 项全过**（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）——这是本 feature 首次全仓门禁全绿，标志中间态清理完毕。
- 无「测试文件指向已删除模块」的孤儿：`pnpm -C packages/dsh-open-in-editor typecheck` 零 `TS2307`。

## 遗留与承接

- 无。后续 10.2 与 11.x 只需在干净基线上复跑同一批命令。
