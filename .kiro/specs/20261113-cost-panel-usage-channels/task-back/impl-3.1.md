STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: typecheck=2（3 条 error TS，仍全部落在 registry.ts / harness-providers.ts / pricing-table.ts）；vitest=1（`Test Files 7 failed | 22 passed (29)`、`Tests 12 failed | 794 passed (806)`，失败类别与开工前完全一致，新增 `command-code.spec.ts` 15 例全绿）
EVIDENCE: /tmp/red-3.1.log · /tmp/green-3.1.log · /tmp/test-3.1.log · /tmp/tc-3.1.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 3.1
- TASK_BRIEF: 新增 `command-code` 适配器：单次 `GET {base}/credits`，裸响应与 `{data: …}` 信封两种形状都能读出 `windowLimits.{fiveHour,weekly}` 两窗；百分比按 `used/cap*100` 自算并截断 `[0,100]`；`cap<=0` 或 `cap`/`used` 不可解析时**只省略该窗、不影响另一窗**（绝不补 0% 或占位值）；`resetAt` 不可解析只省略 `resetsAt`；月窗恒不写、`currency` 恒 `null`、金额字段不写；两窗全无效 → `failureView('command-code','error','no-usage-windows')`；401/403 → `unauthorized`，5xx/超时/网络/非 JSON → `error` 并沿用既有 reason；适配器永不抛错
- FILES_CHANGED: packages/dsh-cost-panel/src/behaviors/balance/command-code.ts（新）、packages/dsh-cost-panel/tests/behaviors/balance/command-code.spec.ts（新）
- REQUIREMENTS_CHECKED: 2.1、2.2、2.3、2.4、2.5、2.6、2.7、2.8、5.2
- DESIGN_CHECKED: 197-214（窗口判定与降级）、320-357（Command Code 适配器）、493-514（Data Contracts & Integration）、515-541（Error Handling）
- RED_PHASE_OUTPUT: 先落测试再实现，`npx vitest run tests/behaviors/balance/command-code.spec.ts --maxWorkers=1` → RC=1、`Error: Cannot find module '../../../src/behaviors/balance/command-code.ts' imported from …command-code.spec.ts`、`Test Files 1 failed (1)` / `Tests no tests`（/tmp/red-3.1.log）
- TESTS_RUN: ① 单文件（实现后）`npx vitest run tests/behaviors/balance/command-code.spec.ts --maxWorkers=1` → RC=0，`Test Files 1 passed (1)`、`Tests 15 passed (15)`（/tmp/green-3.1.log）；② 全量 `npx vitest run --maxWorkers=1` → RC=1，`Test Files 7 failed | 22 passed (29)`、`Tests 12 failed | 794 passed (806)`（/tmp/test-3.1.log）；③ `pnpm typecheck` → RC=2，仅 `src/behaviors/balance/registry.ts`、`src/behaviors/harness-providers.ts`、`src/behaviors/pricing-table.ts` 各 1 条（/tmp/tc-3.1.log）
- CONCERNS: ① 未接线入 `registry.ADAPTERS`（4.1 归属，本任务不触碰 registry.ts），故全量仍为 12 例既定的「三家计数」失败：cache×1、config C6×1、pricing-table×1、scheduler×2、routes/index×3、balance×3、settings.spec.tsx×1——无新增失败类别、无一条落在本任务用例；② `no-usage-windows` 沿用 `opencode-go.ts:55` 既有字面量（design:331 点名位置写成 `failureView(id,'error','no-usage-windows')`，仓库内无该 reason 的常量；新增常量需改 adapter.ts，越界，故不自造）；③ 上游契约未真机验证（design:356 风险），实现意图为「不认识就省略该窗」，最坏降级为 `no-usage-windows`；④ 未做任何 git 写操作，未改 tasks.md、registry.ts、http.ts、adapter.ts、types.ts 与既有适配器，版本与依赖零改动
- EVIDENCE: `src/behaviors/balance/command-code.ts:34-37`（`WINDOW_KEYS` 只映射 `fiveHour→rolling` / `weekly→weekly`，月窗无映射）、`:43-73`（单次 `getJson` → 逐窗解析 → 全空 `failureView('command-code','error','no-usage-windows')` → `okView('command-code', null, ctx.now(), fields)`，主维度 `ctx.dimension ?? 'rolling'` 回填 `percentUsed`/`resetsAt`）、`:81-86`（`readWindowLimits` 解 `data` 信封，非对象回落外层）、`:89-99`（`parseWindow`：`parseAmount` 双向校验、`cap<=0` 省略、`clampPercent`）、`:101-111`（截断 `[0,100]`；`resetAt` 不可解析仅省字段）、`:44-47`（错误统一 `toFailure`，永不抛错）；测试 `tests/behaviors/balance/command-code.spec.ts:93-160`（裸响应 / data 信封 / 单次取数 + Bearer + Accept）、`:165-259`（单窗、cap<=0 与 used 非法逐项、resetAt 非法、月窗与金额字段不写、主维度收编）、`:262-292`（全空降级 + 非对象 windowLimits）、`:295-343`（401/403/500/非 JSON/网络失败）；日志 /tmp/red-3.1.log、/tmp/green-3.1.log、/tmp/test-3.1.log、/tmp/tc-3.1.log

## 变更摘要

1. 新建 `src/behaviors/balance/command-code.ts`（118 行）：导出 `fetchCommandCodeBalance(ctx: AdapterContext): Promise<BalanceView>`，与 design:349 的 Service Interface 逐字一致；`try/catch` 包全程，失败经 `toFailure` 归一（永不抛错）。
2. 请求固定单次 `getJson(`${ctx.baseUrl}/credits`, {apiKey, timeoutMs, fetchImpl})`——鉴权/超时/错误分级全复用 `http.ts`，未新增任何 HTTP 逻辑或依赖。
3. 形状解析：`readWindowLimits` 先试内层 `data`（非对象则回落外层）再取 `windowLimits`；`WINDOW_KEYS` 表把上游键 `fiveHour`/`weekly` 映射到面板维度 `rolling`/`weekly`，**无月窗条目**，故 `monthly` 结构上不可能被写入。
4. 单窗解析严格按 design:330/509/513：`parseAmount` 取 `cap`/`used`，任一不可解析或 `cap<=0` → 返回 `undefined`（该窗省略，循环继续，另一窗照旧下发）；`usedPercent = used/cap*100` 经 `clampPercent` 截断到 `[0,100]`；`resetAt` 走 ISO 字符串/有限数解析，失败只省略 `resetsAt`。
5. 降级：两窗全无效 → `failureView('command-code','error','no-usage-windows')`（沿用 opencode-go 既有 reason 字面量，design:331/531 点名）；成功 → `okView('command-code', null, ctx.now(), fields)`，`currency` 恒 `null`，`percentUsed`/`resetsAt` 由主维度（`ctx.dimension`，缺省 `rolling`）回填，不写 `total`/`used`/`remaining`。
6. 新建 `tests/behaviors/balance/command-code.spec.ts`（343 行、15 例）：直接以 `AdapterContext` 构造调用适配器（registry 接线属 4.1），`fetch` 用 `vi.stubGlobal` 注入，零真实网络。
7. 测试分组：响应形状（裸响应 / data 信封 / 单次取数 + `Bearer` + `Accept: application/json`）、逐窗解析（单窗、`cap<=0` 与 `used` 非法逐项、`resetAt` 非法、月窗/币种/金额字段、`ctx.dimension=weekly`）、全窗无效降级、既有两类失败状态（401、403、500、非 JSON、网络失败）。
