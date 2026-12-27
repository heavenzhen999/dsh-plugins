STATUS: DONE
TASK: 1
RC: 0
EVIDENCE: task-back/impl-1.log

## 变更摘要

- 在 worktree 根执行 `pnpm install --frozen-lockfile`，退出码 0；`node_modules` 与 `node_modules/.bin/oxlint` 就绪。
- `pnpm lint`、`node scripts/check-repo.mjs`、`node scripts/check-standards.mjs` 均能启动并以退出码 0 结束。
- `package.json`、`pnpm-lock.yaml` 与各包 `package.json` 无改动（安装前后 sha256 一致，`git diff` 为空）。
- 工作区既有未提交改动保持原样，未暂存、未提交、未改 `tasks.md`；仅新增本报告与 `task-back/impl-1.log`。

## 证据明细

- 基线：`git status --porcelain` 已记录在 `task-back/impl-1.log` 开头；安装前后 `package.json`、`pnpm-lock.yaml` 的 SHA-256 逐字一致。
- `pnpm install --frozen-lockfile`：`RC=0`，输出 `Lockfile is up to date, resolution step is skipped`。
- `pnpm lint`：`RC=0`（`oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts`，无告警输出）。
- `node scripts/check-repo.mjs`：`RC=0`，`check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- `node scripts/check-standards.mjs`：`RC=0`，`check:standards通过（19 个族登记、145 条条款、55 条规则登记 / 55 条启用）`。
- 原始输出全文见 `task-back/impl-1.log`（含各命令分段标记与 `RC=` 行）。
