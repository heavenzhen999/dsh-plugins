RC=1 ｜ 失败清单=1 项既有外部项：`.kiro/specs/20261216-directory-structure-migration/spec.json: -: 缺少 spec.json`（`node scripts/check-repo.mjs` 的 spec 段；与 20261216-directory-structure-rules 无关）

# 任务 1 基线验证证据

- 日期：2026-12-17
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-78753cfa`
- 原始输出全文：`task-back/impl-1.log`（含各命令节首标记与 RC，100 KB）

## 基线命令结果

| 命令 | RC | 失败条目 | 尾部摘要 |
| --- | --- | --- | --- |
| `pnpm install --frozen-lockfile` | 0 | 无 | `Lockfile is up to date, resolution step is skipped`；`Done in 36ms using pnpm v12.18.0`；仅提示改用工作区 `.pnpm-store/v11` |
| `node scripts/check-repo.mjs` | 1 | 1 项既有外部项：`.kiro/specs/20261216-directory-structure-migration/spec.json: -: 缺少 spec.json` | 全文仅 2 行：上述失败行 + `check:repo失败（1 处）`；其余段无失败输出（通过时静默） |
| `pnpm check:standards` | 0 | 无 | `check:standards通过（19 个族登记、145 条条款、31 条规则登记 / 31 条启用）` |
| `pnpm lint` | 0 | 无 | 无告警、无违规输出 |
| `pnpm fmt:check` | 0 | 无 | `All matched files use the correct format.`（758 files，48ms） |
| `pnpm test` | 0 | 无 | 9 个包全绿：284 test files passed、5559 tests passed |

`pnpm test` 分包读数：shared 23/330、figma-mcp 21/488、open-design-mcp 25/295、prompt-hub 23/565、cost-panel 84/1869、open-in-editor 33/635、ui-plus 14/208、session-notification 19/275、git-worktree 42/894（格式：test files / tests）。

## 既有未提交改动（预检 = 基线后，逐字一致）

```
 M .kiro/steering/roadmap.md
?? .kiro/specs/20261216-directory-structure-migration/
?? .kiro/specs/20261216-directory-structure-rules/
```

- 预检与基线后 `git status --porcelain` 均为上述 3 项。
- 本任务新增交付物仅位于 `.kiro/specs/20261216-directory-structure-rules/task-back/`（`impl-1.md`、`verify-baseline.md` 未跟踪；`impl-1.log` 命中 `.gitignore:15 *.log` 被忽略）。
- 无已跟踪文件改动；`packages/**` 与规则面文件未触碰。

## 与后续切片新增违规的区分口径

- `node scripts/check-repo.mjs`：基线失败条目仅 1 条（迁移 spec 缺 `spec.json`）。切片 A/B 落地后若输出中除该条外新增任何 `条款编号 + 仓库相对路径` 行，即为后续切片引入的规则判定结果，不属于基线。
- `pnpm check:standards`、`pnpm lint`、`pnpm fmt:check`、`pnpm test` 基线均为 RC=0、失败清单为空；后续任一非零 RC 或失败条目均为新增回归。
- 基线命令自身即可区分，无需清理既有红点；迁移 spec 缺件由既有 spec 段报出，不在本 spec 范围。

EXIT=0
