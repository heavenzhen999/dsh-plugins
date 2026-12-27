---
STATUS: APPROVED
TASK: 3.1
RC: vitest=1（12 例既定失败 / 7 文件，与本批次基线同集合同数量；command-code.spec 15/15 绿）; typecheck=2（3 个 error TS，仍为 registry.ts / harness-providers.ts / pricing-table.ts）; oxlint=0
EVIDENCE: /tmp/rv-test-3.1.log · /tmp/rv-tc-3.1.log
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.1 Command Code 通道（`_Boundary: Command Code 适配器_`，_Requirements: 2.1–2.8, 5.2_）

- MECHANICAL_RESULTS:
  - Tests: PASS（无新增失败类别）— `npx vitest run --maxWorkers=1` → RC=1，`Test Files 7 failed | 22 passed (29)`、`Tests 12 failed | 794 passed (806)`；本任务产物 `tests/behaviors/balance/command-code.spec.ts` **15/15 全绿**（/tmp/rv-test-3.1.log:208）。12 例失败按文件聚合 = balance 3 / routes 3 / scheduler 2 / cache 1 / config 1 / pricing-table 1 / settings 1，与控制器给定的既定 12 例逐文件同量同集合；逐条断言均为「三家 vs 五家（含 command-code / open-design）」的 provider 清单期望（log:219–483），无一条触及 `command-code` 适配器或其用例。任务原文的「退出码 0」在既定基线下不可达，已由控制器裁决为批次级提交；本次判据「无新增错误与失败类别」成立。
  - TBD/TODO grep: CLEAN（`command-code.ts`、`command-code.spec.ts` 中 TBD/TODO/FIXME/HACK/XXX 零命中）
  - Secrets grep: CLEAN（唯一密钥样式串 `cc-test-key-DO-NOT-LEAK` 为 fixture，且 401 用例显式断言 `JSON.stringify(view)` 不含该串，spec:308）
  - Static checks: PASS — `pnpm typecheck` → RC=2，`error TS` 仅 3 条且全为 TS2739，落在 `registry.ts` / `harness-providers.ts` / `pricing-table.ts`（即控制器点名的 4.1 / 4.2 / 4.4），**新文件零 error**；`npx oxlint --config .oxlintrc.json` 对两文件 `Found 0 warnings and 0 errors`（108 rules）。
  - Boundary: WITHIN — 本任务只新增 `packages/dsh-cost-panel/src/behaviors/balance/command-code.ts`（118 行）与 `packages/dsh-cost-panel/tests/behaviors/balance/command-code.spec.ts`（343 行）。`git status --porcelain packages/dsh-cost-panel/src/behaviors/balance/` 仅 `?? command-code.ts`，`registry.ts` / `http.ts` / `adapter.ts` **未被修改**；`types.ts`(10:51)、`shared/config.ts`(11:09)、`behaviors/config.ts`(11:09) 的 mtime 均早于本任务产物（spec 11:33、adapter 11:34、impl 报告 11:35），属 1.1/1.2/2.1/2.2 遗留面；`package.json` / lockfile 零改动（无新增依赖）、无环境变量开关、未接线进 registry（4.1 归属）。
  - Boundary audit: CLEAN — 适配器只消费 `AdapterContext` 与 `adapter.ts` 既有工具、`http.ts` 的 `getJson`，无反向依赖 registry（测试里的 `ChannelSpec` 为 `import type`，无运行时环）；未把调度/缓存/凭据链职责拉进本文件；未越界替换 design 强制选项。
  - RED phase: VERIFIED — impl-3.1.md 给出 `RED_PHASE_OUTPUT`：先落测试、`Cannot find module '../../../src/behaviors/balance/command-code.ts'`、RC=1、`Test Files 1 failed` / `Tests no tests`；/tmp/red-3.1.log 存在（2412 B，含 `command-code.spec.ts (0 test)`），与任务验收面相关且非空。
  - 需求 2.1–2.8 逐条核验（源码 + 用例双向）：2.1 两窗百分比/重置时间见 spec:94–121；2.2 `readWindowLimits`（command-code.ts:81–86）先取内层 `data`、非对象回落外层，裸响应与信封两种形状各有用例（spec:94、123）；2.3 `parseWindow`（:89–99）`cap<=0`/`cap`/`used` 不可解析 → `undefined` 省略该窗，用例覆盖 `cap=0`、`cap<0`、`used='n/a'`、`used=null`、`cap=Infinity`（spec:180–203），全程无 0%/占位值；2.4 单窗只下发该窗、主维度缺失仅省 `percentUsed`（spec:166–178、197）；2.5 两窗全无效 → `failureView('command-code','error','no-usage-windows')`（:59–61），`no-usage-windows` 为 design:331/531 点名、且 `opencode-go.ts:55` 既有同一字面量（仓内无该 reason 常量，抽常量须改 `adapter.ts` 属越界），非自造；2.6 `WINDOW_KEYS`（:34–37）只有 `fiveHour→rolling` / `weekly→weekly`，结构上月窗不可写入，用例还显式传入 `monthly` 并断言键集仅两窗（spec:221–244）；2.7 401/403 → `unauthorized`（经未改动的 `http.ts:71–73` + `toFailure`），用例 spec:296–314；2.8 5xx→`http-500`、超时→`timeout`、网络→`network-error`、非 JSON→`invalid-json`（`http.ts:63–82`），用例覆盖 500/网络/非 JSON（spec:316–342），`fetchedAt: 0` 保证下一轮重试；5.2 无推测百分比，缺数据即省略，`used>cap`/负 `used` 按 design:513 截断 `[0,100]`（spec:221–244）；永不抛错由全程 `try/catch → toFailure` 保证（:44–74），网络失败用例以 `resolves` 断言（spec:334–342）；Service Interface 与 design:349 逐字一致。

- FINDINGS:
  1. Suggestion — 超时分支（`http.ts:63–65`）在本任务无直接用例；design:355 的校验清单未列该条，且 `http.ts` 未改动（既有基础设施），不阻塞。若要与 2.8 的「超时」逐字对齐，可加一条 `AbortController`/fake-timer 用例。
  2. FYI — `parseAmount` 走 `Number.parseFloat`，`'50abc'` 会解析为 50，比需求 2.3 的「无法解析为数值」略宽；与 design:509 指定的 `parseAmount` 及既有 `opencode-go` 口径一致，属共享工具既定行为，非本任务引入。
  3. FYI — `readWindowLimits` 在内层 `data` 为对象而 `windowLimits` 只在外层时会忽略外层；这与 design:330「先取内层 `data`（若为对象）再取 `windowLimits`」逐字一致，记录判定依据而非缺陷。
  4. FYI — 12 例既定失败源于 1.1 扩展的 `PanelProviderId`/provider 行（断言期望已含 `command-code`/`open-design`），与本任务产物无交集；按控制器裁决不计入本次判据。

- REMEDIATION: 无（APPROVED）。
- SUMMARY: 新增适配器与用例严格落在「Command Code 适配器」边界内，需求 2.1–2.8 与 5.2 逐条有源码与用例双向证据，验证结果为「零新增错误、零新增失败类别」。
