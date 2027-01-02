---
VERDICT: APPROVED
TASK: 5.4
RC: 0
EVIDENCE: task-back/review-5.4.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 5.4
- MECHANICAL_RESULTS:
  - Tests: PASS（`task-back/impl-5.4.log`：包测试 94 files / 2332 tests passed，RC=0；日志 mtime 01:09:52 晚于全部改动文件 01:05:54，证据新鲜）
  - TBD/TODO grep: CLEAN（`git diff` 新增行 0 命中）
  - Secrets grep: CLEAN（`git diff` 新增行 0 命中）
  - Static checks: PASS（typecheck RC=0、build RC=0、lint RC=0、fmt:check RC=0、check:test RC=0、`pnpm check:repo` RC=0、`pnpm check:all` 15 项全 ok RC=0）
  - Boundary: WITHIN（11 个已跟踪改动均在 5.4 明确范围：8 个格式化文件、apply.spec.ts 新增降级用例、fork-inherit.ts 单行注释、docs/standards 降级登记表 2 行；新增未跟踪 task-back/impl-5.4.md；未改 tasks.md、未提交）
  - Boundary audit: CLEAN（无行为逻辑改动、无越界文件、无隐藏依赖）
  - RED phase: N/A（验证与残留清理任务；新增降级用例为纯替身降级路径测试）
- FINDINGS:
  1. FYI（非阻塞）：本仓无 `scripts/check-repo.mjs`；日志第 135–154 行记录首次运行该命令 RC=1（Cannot find module），随后以 `pnpm check:repo`（`node scripts/check/r-repo/index.mjs`）RC=0，且 `pnpm check:all` 15 项 RC=0，仓库门禁等价满足并已写明环境差异。
  2. Suggestion（非阻塞，5.3 文档面）：`packages/dsh-cost-panel/README.md:80` 与 `README.en.md:99` 写作「无 `meta.error`」是简写；实现 `usage-projection.ts:56-60` 判的是 `meta.tokenUsage.error === true`，`docs/limits/cost-panel.md:108` 与内部契约 `:74` 已写精确路径，不影响机械门禁与行为。
  3. FYI（非阻塞）：`docs/standards/05-测试与能力降级.md:42` 规则正文中残留已删除 `usage-index.spec.ts` 的引用；本条属规则条款正文，按任务边界（仅改降级登记表行、不动条款正文）未改，与实现者 CONCERNS 一致。
- REMEDIATION: none
- SUMMARY: 门禁全绿、旧口径扫描清零、8 个文件仅格式变化、dsh-git-worktree 仅注释修正、降级登记与两条纯替身降级用例准确有效，批准。

## 证据明细
- 改动面（`git status --porcelain -uall`）：`docs/standards/05-测试与能力降级.md`、`fork-inherit.ts`、4 个 src + 5 个 spec 测试 + 未跟踪 `task-back/impl-5.4.md`（`.log` 按约定不跟踪）。
- `fork-inherit.ts` diff 仅 1 行注释：旧路径 `usage-index.ts:358-365` → `install.ts` 中 `ActiveSessionTrackerContext` 的结构视图；已核实 `install.ts:9` 该接口存在且结构视图为事件总线 `on` 订阅形状，未改行为。
- `docs/standards/05-测试与能力降级.md` diff 仅降级登记表 2 行：`cost-panel-sessions` spec 改为 `apply.spec.ts`、代码行 354→363；新增 `cost-panel-session-projections`（代码 `packages/dsh-cost-panel/src/host/index.ts:467`，spec `apply.spec.ts`）。已核实 index.ts:363 为 `ctx.get('sessions')`、:467 为 `ctx.get('sessionProjections')`，能力键 `<包短名>-<服务 camelCase 转 kebab>` 命名正确；规则条款正文零改动。
- `apply.spec.ts` 新增 describe「降级 · sessions 与 sessionProjections 服务缺席」：
  - `// degrade: cost-panel-sessions`（紧贴 it 之上）：`createCtx()` 纯内存替身、不设 sessions；断言不可读读数 `seqFrom:0/seqTo:-1`、四桶 0、`coverage{complete:false,sources:['none'],gaps:['unreadable-session']}`、无 routes/reasoningRatio、不抛错——不伪造正常值，符合 R-TEST-DEGRADE-NO-FAKE。
  - `// degrade: cost-panel-session-projections`：仅设 sessions + sessionQuery（返回 `fullTurnEvents()` 内存事件），不设 sessionProjections；断言回退事件折叠 `sources:['events']`、`complete:true`、真实事件归集的四桶/reasoning/routes、不抛错，符合 R-TEST-DEGRADE-OPTIONAL 且有实际断言（移除降级/兜底即失败，非空壳）。
  - `createCtx()` 为纯内存 Map 服务替身（apply.spec.ts:100-186），新增用例无 fs/network/`~/.dsh` 访问；apply 入口（index.ts）无直接 fs/os 访问。
- 8 个文件格式化（4 src + event-source/turn-usage/usage-fold/usage-projection 四个 spec）：逐行审 diff，仅为换行、尾随逗号、单参箭头函数加括号、`&&`/`||` 排版位置，无标识符、字面量、条件或断言变化；包测试 2332 条通过佐证行为等价。
- 残留扫描（独立复跑）：`installUsageIndex|createUsageIndex|UsageIndexContext|snapshotEvents|zeroReading|seqTo: 0` 于 `packages/dsh-cost-panel` 0 命中；`usage-index` 于包内（除 CHANGELOG）0 命中，全仓仅 rules 条款正文 1 处 + docs/todo 历史笔记 3 处（不属本任务范围）；`reasoningFromSeq` 仅存于中英 README / limits / 内部契约的旧→新对照行与 session-usage.spec.ts 白名单负例；旧 `routes{...,reports,buckets}` 形状 0 命中，`routes` 仅 `{provider,model}`。
- 文档与实现一致性抽查：四桶与 `reasoningTokens` 省略条件、`seqFrom`/`seqTo`（空为 0..-1、delta 首窗/后续）、`coverage` 7 字段（complete/sources/gaps/usageReports/reasoningReports/completeTurns/excludedTurns）、4 个来源枚举、6 个缺口码、`reasoningRatio` 条件（累计 + reasoning 可证 + complete + output>0；delta 不输出）、delta 256 项 LRU 与仅 delta 写快照（usage-reader.ts:253/355/377-468）、`session-with-subagents` 合并规则、不可读 vs 真实空会话区分，均与 `usage-reader.ts` / `turn-usage.ts` / `usage-projection.ts` / `tools/session-usage.ts` schema 及 description 一致。
- 门禁证据：`impl-5.4.log` 含 typecheck RC=0、package-test RC=0、build RC=0、lint RC=0、fmt-check RC=0、check-test RC=0、check-all 15 项 RC=0、check-repo-via-pnpm RC=0；首次 `node scripts/check-repo.mjs` 因文件不存在 RC=1 并已记录原因。
