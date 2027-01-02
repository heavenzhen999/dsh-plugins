---
VERDICT: APPROVED
TASK: 5.3
RC: 0
EVIDENCE: task-back/review-5.3.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 5.3
- MECHANICAL_RESULTS:
  - Tests: PASS（文档任务，未触发包测试；`node scripts/check/r-docs/index.mjs` RC=0，`node scripts/check/r-repo/index.mjs` RC=0）
  - TBD/TODO grep: CLEAN
  - Secrets grep: CLEAN
  - Static checks: PASS（r-docs / r-repo 两份门禁）
  - Boundary: WITHIN（仅 `packages/dsh-cost-panel/README.md`、`README.en.md`、`docs/limits/cost-panel.md`、`docs/projects/internal-contracts/cost-panel.md` 四份文档；另新增 `task-back/impl-5.3.md` 与未跟踪 `.log`）
  - Boundary audit: CLEAN（`git status --porcelain` 仅上述文件；`§2.2 cost_route_pick` 与 HEAD 逐字节相等）
  - RED phase: N/A（文档任务）
- FINDINGS:
  1. FYI（非阻塞）：契约 `turns`/`steps` 行中的「事件不可读为 0 且带 `events-unavailable`」只适用于投影可用分支；事件与投影均不可用时 gaps 为 `['unreadable-session']`。契约同文的不可读条目与 §2.1 前文已明确区分，README/limits 亦正确区分，故不构成口径分叉。
  2. FYI（非阻塞）：`turns`/`steps` 写作「去重」，实现（`usage-fold.ts` `summarizeUsageSamples`）按事件序列中的 turn/step 变化计数；对正常单调日志等价，且与 design Output Contract 原文一致。
  3. 已逐项核实：四份文档当前口径一致（四桶、完整轮 reasoning/routes、`seqFrom`/`seqTo`、新 `coverage` 字段、6 个缺口码、4 个来源枚举、省略条件、delta 语义与 256 项 LRU、`session-with-subagents` 合并规则、不可读 vs 真实空会话）；旧口径仅出现在明确的旧→新对照/迁移影响表中；旧→新表覆盖 `reasoningFromSeq` 移除、顶层 `complete`、`routes` 删 `reports`/`buckets`、`reasoningRatio` 条件、`buckets.reasoningTokens` 条件、不可读 `seqTo:-1` 与缺口细分；与 `usage-reader.ts`/`turn-usage.ts`/`rollup.ts`/`tools/session-usage.ts` 的 description、schema 与实现核对一致。
  4. 已逐项核实：limits 已删除冷会话降级、订阅起点之前不可用、内存线性累积等旧限制的当前口径（仅保留于旧→新对照表），并登记投影不含 reasoning、未结束轮不可补、投影/缓存水位滞后或不挂载、事件不可读、单次读取线性成本、无可用来源降级等仍有限制；人工验证项（真实宿主 `sessionProjections` 挂载、真实冷会话 `getProjectionsFromCache` 命中、真实长会话表现、disposer/热重载、人工验收）明确标为「尚未自动化证实」，未写成已通过。
- REMEDIATION: none
- SUMMARY: 四份文档已就地同步到新口径且与实现、工具 description 及 design 一致，§2.2 未改动，旧限制已更正并如实登记残留限制与人工验证项，文档门禁通过。

## 证据明细
- `git status --porcelain`：四个已跟踪修改 + `?? task-back/impl-5.3.md`（`.log` 被忽略）；无源码/测试/`tasks.md` 改动、无提交。
- `git diff --stat`：README.md 25 行变更、README.en.md 26、limits 64、内部契约 64（合计 141 insertions / 38 deletions）。
- §2.2 未改：`git show HEAD:docs/projects/internal-contracts/cost-panel.md` 与工作区抽取 `### 2.2` 至文件尾，`cmp` 相等（SECTION_2_2_EQUAL=True）；契约 diff 唯一 hunk 落在旧 64 行起、§2.2 标题之前。
- 门禁：`node scripts/check/r-docs/index.mjs` → RC=0（check:docs通过，扫描 12 项）；`node scripts/check/r-repo/index.mjs` → RC=0（check:repo通过，扫描 6 项）。
- 实现核对点：`usage-reader.ts` 来源优先级与水位门槛、live 后缓存、`partialProjectionReading`（`events-unavailable`/`seqTo=asOfSeq`/计数 0）、`unreadableReading`（`seqTo:-1`/`sources:['none']`/`unreadable-session`）、空会话 `complete:true`、delta（首窗基线、`seqFrom=prev.seqTo+1`、空窗 `seqFrom>seqTo`、reasoning 差分条件、不输出 routes/ratio、256 项 LRU、仅 delta 写快照）；`turn-usage.ts` 完整轮段切分、`excludedTurns` 并集去重、`incomplete-turns`/`unproven-turns`、全报才出 reasoningTokens（有限并安全整数求和）、全归因才出 routes（`provider\0model` 去重保序）；`rollup.ts` 可读后代计数、`unreadable-descendant`/`descendants-incomplete`、`unresolvedParentId` 仅 `subagents.coverage`、合并 complete 与顶层 ratio 重算、后代不消耗游标；`session-usage.ts` description 与输出 schema（所有 object `additionalProperties:false`、可选键省略、routes 仅 `{provider,model}`、coverage 白名单）。
- 旧口径残留扫描：`reasoningFromSeq`/`冷会话降级`/`订阅起点`/`内存线性累积` 在四份文档的命中全部位于旧→新对照/迁移影响表行内，无并列当前口径。
