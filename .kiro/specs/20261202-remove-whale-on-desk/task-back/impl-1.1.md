---
STATUS: DONE
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-baseline-gate.log
---

## 变更摘要

- 依赖就位：`pnpm install --frozen-lockfile` RC=0（原始输出 `task-back/impl-baseline.log`）。
- 删前门禁基线：`pnpm check:all` RC=0，9 项全绿（原始输出 `task-back/impl-baseline-gate.log`）。
- 删前快照，两套口径分别记录，不得互相折算：
  - 根 README 设卡包枚举 = 7 项（`README.md:123`）：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-session-notification`、`dsh-whale-on-desk`、`dsh-ui-plus`；包表行在 `README.md:15`。
  - `packages/` 目录数 = 10（排除 `dsh-plugin-shared` 时 9）。与上一条枚举不是同一集合。
  - 座位表键与 order（`packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:64-74`，共 9 键）：`git-worktree` 10 / `open-in-editor` 20 / `session-notification` 30 / `whale-on-desk` 50 / `ui-plus` 60 / `cost-panel` 70 / `figma-mcp` 80 / `open-design-mcp` 90 / `prompt-hub` 100。同文件 `:63` 注释写「10 张卡」，与 9 条不一致。
  - limits 消费方枚举：`docs/limits/ui-plus.md:29` 写「与其他 6 个插件包」（枚举 6 项）；`docs/limits/plugin-shared.md:33` 写「消费方为 7 个插件包」（枚举 7 项）。
- 删前命中面计数（供 2.2、2.3、2.4、3.x、4.x 对照）：`dsh-plugin-shared/README.md` 含该名 26 行；非共享包的源码与测试注释共 6 文件；`docs/standards/**` 与 `docs/规范维护.md` 合计 5 处命中；历史面 `历史计划归档` + `.kiro/specs` + `docs/todo` 共 204 文件；其中 `docs/todo` 3 文件。

## 证据明细

| 项 | 命令 | 结果 |
| --- | --- | --- |
| 依赖 | `pnpm install --frozen-lockfile` | RC=0 |
| 门禁 | `pnpm check:all` | RC=0，ok 9 项（lint/fmt:check/check:repo/check:standards/check:gate/check:git/typecheck/test/build） |
| 历史面文件数 | `grep -rIl whale 历史计划归档 .kiro/specs docs/todo --exclude-dir=20261202-remove-whale-on-desk \| wc -l` | 204 |
| 规则面命中数 | `grep -rn whale docs/standards docs/规范维护.md \| wc -l` | 5 |
| 共享 README 行数 | `grep -c dsh-whale-on-desk packages/dsh-plugin-shared/README.md` | 26 |
