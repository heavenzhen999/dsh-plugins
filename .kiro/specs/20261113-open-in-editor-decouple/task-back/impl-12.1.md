---
STATUS: DONE
TASK: 12.1
RC: 0
EVIDENCE: task-back/impl-12.1.md
---

## 变更摘要
- `src/shared/editor-catalog.ts`：`EditorSpec` 新增 `macApp` / `macExecutable` / `macDeveloper` 三个可选字段；29 项声明安装源（28 项 bundle 绝对路径候选 + `xcode` 的开发者目录标记），29 项均带包内可执行相对路径。
- 仅 Windows / Linux 存在的 6 项（explorer、filemanager、windowsterminal、gitbash、gnometerminal、konsole）不声明安装源，macOS 上退回可执行解析。
- 既有 `candidates` / `args` 一字未动；`EDITOR_ORDER`（35 项、顺序、qoder 末位）与显示名未改。
- 表头/模块注释与 xcode 行注释按新口径就地改写（零 IO、查询留在 host）。
- `tests/shared/editor-catalog.spec.ts`：新增 4 条断言——`macApp` 均为以 `.app` 结尾的绝对路径、除 6 项外每项都有安装源、`macExecutable` 为 `Contents/` 下的相对路径且只在有安装源时出现、`macDeveloper` 仅 `xcode` 且与 `macApp` 互斥。

## 证据明细
- 测试：`pnpm -C packages/dsh-open-in-editor test` → `RC=0`，`Test Files 25 passed (25)`，`Tests 430 passed (430)`，失败 0；日志 `task-back/impl-12.1.log`（同一份在 `/tmp/t-12.1.log`）。
- RED（实现前同命令）：`RC=1`，`Tests 2 failed | 428 passed (430)`，失败为「除仅 Windows / Linux 行外，每项都声明了应用安装源」与「macDeveloper 只出现在 xcode，且与 macApp 互斥」。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → `RC=0`（`tsc --noEmit` 无输出）。
- 格式/lint（改动两文件）：`oxfmt --check` 通过、`oxlint --deny-warnings` 无诊断。
- 路径深度：无新增文件，`src/shared/editor-catalog.ts`（4 段）与 `tests/shared/editor-catalog.spec.ts`（4 段）均在 ≤6 段内。
