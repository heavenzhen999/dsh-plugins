STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log

## 变更摘要

- 结论：**无需改动**。前置规格已把两包升至阶段 11 统一目标 `0.17.0`，九处点位逐点核对后全部已是该值，不另设更高版本。
- dsh-git-worktree 五处：`package.json:3`、`src/version.ts:12`、`tests/version.spec.ts:22`、`README.md:3`（版本 blockquote）/ `README.md:33`（升级注意 blockquote）/ `README.md:200`（patch 示例注释）、`docs/limits/git-worktree.md:3` — 均为 `0.17.0`。
- dsh-plugin-shared 四处：`package.json:3`、`tests/version.spec.ts:59`、`README.md:3`、`docs/limits/plugin-shared.md:3` — 均为 `0.17.0`；`src/version.ts` 仍只有版本工厂，无版本字面量。
- 其余七包版本未变（`dsh-cost-panel` 0.16.0、`dsh-figma-mcp` 0.16.0、`dsh-open-design-mcp` 0.16.0、`dsh-session-notification` 0.16.0、`dsh-ui-plus` 0.16.0；`dsh-open-in-editor` 0.17.0、`dsh-prompt-hub` 0.17.0 由前置规格持有）；`git status --short` 验证前后均为空。
- `pnpm-lock.yaml` 未更新：workspace 包版本本次无变化，工具无更新要求。
- 未提交、未 `git add`、未改 `tasks.md`；本任务只落盘日志与回执两份 `task-back/` 产物。

## 证据明细

- 两包 `typecheck`：`pnpm -C packages/dsh-git-worktree typecheck` RC=0；`pnpm -C packages/dsh-plugin-shared typecheck` RC=0。
- 两包版本测试：`pnpm -C packages/dsh-git-worktree exec vitest run tests/version.spec.ts --maxWorkers=1` RC=0（1 文件 / 3 用例通过）；`pnpm -C packages/dsh-plugin-shared exec vitest run tests/version.spec.ts --maxWorkers=1` RC=0（1 文件 / 7 用例通过）。
- 版本/依赖门禁：`node scripts/check-repo.mjs package-json deps packages docs limits` RC=0（扫描 5 段 / 9 包）；复核 `node scripts/check-repo.mjs` RC=0（扫描 25 段 / 9 包）。
- 命令全文与各 RC 见 `task-back/impl-4.2.log`（48 行，末尾含 `git status --short`，前后均空）。
