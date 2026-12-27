---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: LICENSE sha256=a4ac0012e76fab06e07548d4699d440b18f0909875ae743c3cd6ee91e2e18913; 8 个 packages/<pkg>/LICENSE 与该哈希逐字一致（cmp 全通过），均含 `MIT License` 与 `Copyright (c) 2026 Chen Zhen`
---

# 任务 2.1 实现回执

## 变更摘要

- 将仓库根 `LICENSE`（已由任务 1.2 落地）原样复制到 8 个非共享插件包根：
  `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`。
- 未改动 `packages/dsh-plugin-shared`、`package.json`、README 或规则面；未修改 `tasks.md`；未创建提交。
- 复制前断言 8 个包根均无既有 `LICENSE`，未覆盖任何文件。

## 证据明细

- 文件存在性：`find packages -maxdepth 2 -name LICENSE` 返回恰好 8 个包根 `LICENSE`（无 `dsh-plugin-shared`）。
- 逐字一致性：`cmp -s LICENSE packages/<pkg>/LICENSE` 对 8 包全部通过，`ALL_IDENTICAL=yes`。
- SHA-256（9 份文件一致）：`a4ac0012e76fab06e07548d4699d440b18f0909875ae743c3cd6ee91e2e18913`。
- 内容检查：每份 `LICENSE` 中 `^MIT License$` 命中 1 次，`^Copyright (c) 2026 Chen Zhen$` 命中 1 次，正文为标准 MIT 文本（LF 换行，21 行）。
- 范围检查：`git status --short packages LICENSE` 仅显示 8 个新增 `?? packages/<pkg>/LICENSE`。
- 验证方式说明：本任务为静态文件落地（非行为类），无测试 scaffolding；以逐字一致与内容检查作为验收证据。
