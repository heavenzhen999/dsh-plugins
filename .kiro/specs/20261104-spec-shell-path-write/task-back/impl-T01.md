---
STATUS: READY_FOR_REVIEW
TASK: T01
RC: 0
EVIDENCE: ../../../logs/spec-shell-path-write-baseline.log
---

## 变更摘要
纯取证任务，未改任何产品代码、未触碰 `packages/**`。
四组读数已全部落盘 `logs/spec-shell-path-write-baseline.log`（相对仓库根，`logs/` 被 git exclude）。
typecheck 实测 **24 条**，总数低于票面 31 条，但**分布与票面不符**：实测 6 个包有错（open-in-editor 6 / session-notification 5 / cost-panel 4 / git-worktree 3 / figma-mcp 3），票面写 6 个包且称 cost-panel、figma-mcp、git-worktree 为 0、ui-plus 为 5 —— 已逐包单跑复核（ui-plus = 0、cost-panel = 4、figma-mcp = 3、git-worktree = 3、open-in-editor = 6），差异按「以实测为准」写入证据，未回改读数。
`check:all` RC=1，红项实测 = `typecheck` / `test` / `build`（后两项因 pnpm 默认 bail 停在 figma-mcp，其后包未执行）；其余 6 项 ok。
shared 包 RC=0：14 文件 / 132 用例全绿，壳 `settings-card-shell.spec.tsx` 17 条全绿，`shell-css-consistency.spec.ts` 9 条全绿（`:107` 双向差集、`:129` 逐字同名均通过）。
附带发现（本任务不处理）：`cost-panel/src/client/components/settings/settings-model.ts:8` 报 TS2724 —— 引用了 `@heavenzhen999/dsh-plugin-shared/client` 尚未导出的 `applySettingsPathOps`。

## 证据明细
- ① `pnpm -r --no-bail typecheck` → RC=1，失败 **31** 条（按包/按错误码分布见证据文件表格）；全文 `logs/1-1-typecheck.log`。
- ② `pnpm check:all` → RC=1，**3 项红**：typecheck（31 条）、test（figma-mcp: 9 failed / 418 passed）、build（figma-mcp: 首错 TS2322）；6 项 ok。全文 `logs/1-1-check-all.log`，分步 `logs/{lint,fmt-check,check-repo,check-standards,check-gate,check-git,typecheck,test,build}.log`。
- ③ `git status --porcelain -uall` → RC=0，**29 行**全文入库（16 个 `packages/**` 既有已暂存条目 + 13 个 `.kiro/specs/**` 未跟踪项）；原始 `logs/1-1-git-status.txt`。本任务未新增任何 `packages/**` 条目（本回执文件是唯一新增未跟踪项，属 `.kiro/specs/`）。
- ④ `pnpm -C packages/dsh-plugin-shared test` → RC=0，**14 文件 / 132 用例全绿**；壳 17 条、CSS 一致性文件 9 条（`:107` / `:129`）均通过。全文 `logs/1-1-shared-test.log`。
