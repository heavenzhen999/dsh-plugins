---
STATUS: READY_FOR_REVIEW
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-T01.log
---

## 变更摘要

1. 只改 `tasks.md`（205 → 274 行）；`packages/**` 与 `dsh-plugin-shared` / `dsh-ui-plus` 零触碰（`git status --porcelain` 仅 `tasks.md`）。
2. A / B / C / D / F / G 逐段核对后**无缺口、未改**（A 已明确「children 只解构 6 个字段」，C 的 `satisfies` 三条纪律已齐）；只补 E 与 H 两处真缺口。
3. E 新增两条补充：`Required<ConfigValues>` 收成 `ConfigValues`；session-notification 的 `Stored*` 保持可选；另两包默认值真源不在 `src/shared/config.ts`（只读引用）。
4. H 新增「逐包字段路径形状」：点名 3 个多段包（cost-panel 3 段 / session-notification 2 段）+ 5 个单段包逐一点名。
5. 新增 `## 8 包文件面清单`：8×5 表 + 「1.3 独占 `src/behaviors/config.ts` 不计入五处」一行 + 可复跑的互斥核对脚本与实测结论。
6. 新增 `## 每包差异清单`：8 行表（特殊点编号 / 要删的兜底常量 / 字段路径形状 / 默认值来源 / 是否有 `CONFIG_DEFAULTS`）+ 5 条实测差异。
7. 新增「A–H 共同附则」：`rowStatusTextOf` 与 `makeScope` 都不上提 shared 的判据（依赖各包 `t` 签名与 `ConfigValues` 形态、上提会新增 shared 导出面、违反本 spec 边界），并写明 shared 与 ui-plus 零改动。
8. 实测差异（已在表内登记）：三件旧兜底常量只覆盖 3 包；`WORKTREE_SWITCH_DEFAULTS` 在 `src/shared/worktree-switches.ts:31`、`CACHE_DEFAULTS` 在 `src/shared/protocol.ts:77`；`DEFAULT_DRAFT` ≠ `DRAFT_DEFAULTS`；open-in-editor 的 `workspaceMenuItems` 是整数组单段写。
9. 未运行 `pnpm check:all`、未跑测试、未改源码（按任务书纪律）。
10. 派发侧模型信息：本次派发 prompt 未显式指定 `model` / `reasoning_effort`；运行时自述模型为 `deepseek-v4.1-flash`，`reasoning_effort` 未显式设定（沿用子代理默认）。

## 证据明细

命令原始输出见 `task-back/impl-T01.log`（47 行，RC=0）。

- **8 包五处路径存在性**：8 包 × 5 处全为 `Y`（`src/client/components/settings/`、`src/client/i18n/index.ts`、`src/client/index.ts`、`src/shared/config.ts`、`tests/client/components/settings/`）。
- **1.3 独占面**：`dsh-cost-panel` / `dsh-open-in-editor` / `dsh-session-notification` 的 `src/behaviors/config.ts` 均存在（Y）。
- **`_Boundary` 互斥**：`boundary 行数=8 唯一包=8`、`每包 5 处=True`、`跨包交集=[]`、`并集路径数=40` → 两两无交集，结论成立。注意：求交前必须把相对路径补成 `packages/<包>/...`，否则同一字符串会产出「8 包两两相交」的假阳性（已在文档里写明该陷阱）。
- **四符号实测**：`INITIAL_DRAFT` / `UNAVAILABLE_SNAPSHOT` 仅在 figma-mcp(`:73`/`:76`)；`makeFallbackScope` 仅在 git-worktree(`:73`)。与 spec 记载一致，仅补齐「其余四包纯零命中」这一事实。
- **默认值真源实测**：`CONFIG_DEFAULTS` 仅存在于 `figma-mcp/config.ts:47`（+ `dsh-ui-plus` 基线，不在本 spec 面内）；其余四包按 `WORKTREE_SWITCH_DEFAULTS` / `CACHE_DEFAULTS` + `DEFAULT_FLAGS` / 卡内自造三类归位。
- **工作区改动面**：`git status --porcelain` 只列出 `M tasks.md` 与既有未跟踪文件 `task-back/verify-baseline.md`（非本次产物），无 `packages/**` 改动。
