# Preflight

- worktree: `.dsh/worktree/worktree/auto-aaf85682`（分支 `worktree/auto-aaf85682`，基点 `4604fab9b000b1674ed0653d6fd616a1500efceb`）
- `pnpm install --frozen-lockfile`: RC=0（pnpm v12.18.0，Done in 2.1s）
- 基线 `git status --porcelain`: 空
- 基线门禁 `pnpm check:all`: RC=0，15 项全过（lint / fmt:check / check:repo / check:pkg / check:code / check:docs / check:test / check:host / check:client / check:config / check:goV / check:rule-cases / typecheck / test / build）
- 基线原始输出: `task-back/preflight.log`（未跟踪日志）
- 验证命令（本仓标准）:
  - 单包测试: `pnpm -C packages/dsh-session-notification test`（-- 过滤不生效，恒跑全包；输出落盘后看 RC 与尾部）
  - 单包类型检查: `pnpm -C packages/dsh-session-notification typecheck`
  - 全量门禁: `pnpm check:all`（收尾一次落盘）
  - 运行时冒烟: `pnpm smoke`（收尾）
