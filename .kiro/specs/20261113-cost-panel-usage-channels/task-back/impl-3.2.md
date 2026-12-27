STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: typecheck=2（3 条 error TS，仍全部落在 registry.ts / harness-providers.ts / pricing-table.ts，无新增）; vitest=1（`Test Files 7 failed | 23 passed (30)`、`Tests 12 failed | 831 passed (843)`，失败类别与开工前完全一致，新增 `open-design.spec.ts` 37 例全绿）
EVIDENCE: /tmp/red-3.2.log · /tmp/green-3.2.log · /tmp/test-3.2.log · /tmp/tc-3.2.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 3.2
- TASK_BRIEF: 新增 `open-design` 两跳适配器：先 `GET {apiUrl}/api/v1/workspaces/current` 取工作区标识、再 `GET {apiUrl}/api/v1/workspaces/{id}/billing/funding-check` 取该工作区窗口，**两跳同一把控制密钥**；窗口按 `durationSeconds` 认窗（`18000`→`rolling`、`604800`→`weekly`，不看数组顺序），未知时长忽略，**同一已知时长重复 → `duplicate-window-duration`**（不任取其一）；额度只按十进制整数字符串（`/^\d+$/` 且安全整数）解析，`limitCredits<=0` 或 `usedCredits` 不可解析 → **只省略该窗、另一窗仍在**，百分比钳到 `[0,100]`；两跳 `workspaceId` 不等 → `workspace-mismatch` 且不展示任何窗口，第一跳缺标识 → `workspace-id-missing` 且不发起第二跳；端点三级回落（显式配置 → 本地档案 `apiUrl` → 默认端点，档案读取走依赖注入、适配器不触 fs）；月窗恒不写、钱包余额不读、`currency` 恒 `null`；适配器永不抛错
- FILES_CHANGED: packages/dsh-cost-panel/src/behaviors/balance/open-design.ts（新）、packages/dsh-cost-panel/tests/behaviors/balance/open-design.spec.ts（新）
- REQUIREMENTS_CHECKED: 4.1、4.2、4.3、4.4、4.5、4.6、4.7、4.8、5.2
- DESIGN_CHECKED: 166-196（Open Design 两跳取数）、197-214（窗口判定与降级）、358-400（Open Design 适配器）、493-514（Data Contracts & Integration）、515-541（Error Handling）
- RED_PHASE_OUTPUT: 先落测试再实现，`npx vitest run tests/behaviors/balance/open-design.spec.ts --maxWorkers=1` → RC=1、`Error: Cannot find module '../../../src/behaviors/balance/open-design.ts' imported from …open-design.spec.ts`、`Test Files 1 failed (1)` / `Tests no tests`（/tmp/red-3.2.log）
- TESTS_RUN: ① 单文件（实现后）`npx vitest run tests/behaviors/balance/open-design.spec.ts --maxWorkers=1` → RC=0，`Test Files 1 passed (1)`、`Tests 37 passed (37)`（/tmp/green-3.2.log）；② 全量 `npx vitest run --maxWorkers=1` → RC=1，`Test Files 7 failed | 23 passed (30)`、`Tests 12 failed | 831 passed (843)`，12 例失败逐条与 3.1 收口时同源（cache×1、config C6×1、pricing-table×1、scheduler×2、routes/index×3、balance×3、settings.spec.tsx×1）（/tmp/test-3.2.log）；③ `pnpm typecheck` → RC=2，仅 `src/behaviors/balance/registry.ts`、`src/behaviors/harness-providers.ts`、`src/behaviors/pricing-table.ts` 各 1 条（/tmp/tc-3.2.log）；④ `npx oxlint --config ../../.oxlintrc.json` 两个新文件 → `Found 0 warnings and 0 errors`
- CONCERNS: ① 未接线入 `registry.ADAPTERS`（4.1 归属，本任务不触碰 registry.ts），故全量仍为 12 例既定的「三家计数」失败，无新增失败类别、无一条落在本任务用例——等价 Feature Flag OFF；② 端点读取走 `OpenDesignDeps.readProfile?` 注入（缺省 `readAmrProfile`），故 Service Interface 比 design:392 多一个可选第二参，`fetchOpenDesignBalance(ctx)` 调用形态不变；显式 `spec.baseUrl` 命中时**不读档案**（少一次无谓 fs 读），档案读取抛错也回落默认端点；③ 第二跳 `workspaceId` 缺失按 `workspace-mismatch` 归因（design:369 只点名「不等」，缺失即不等，且不新增第四个 reason code）；④ `duplicate-window-duration` 只对**已知**时长判定，未知时长的重复出现按「未知一律忽略」处理；⑤ 主维度回填沿用既有口径（`ctx.dimension === 'weekly' ? 'weekly' : 'rolling'`，主维度窗缺失则不回填 `percentUsed`/`resetsAt`）；⑥ 上游契约未真机复验（design:377 记录的 2026-11-12 验证），解析一律「不认识就省略该窗」；⑦ 未做任何 git 写操作，未改 tasks.md、registry.ts、credentials.ts、index.ts、amr-config.ts、http.ts、adapter.ts、types.ts，版本与依赖零改动
- EVIDENCE: `src/behaviors/balance/open-design.ts:62-116`（`fetchOpenDesignBalance`：`resolveApiUrl` → 第一跳 `CURRENT_WORKSPACE_PATH` → 标识校验 `workspace-id-missing` → 第二跳 `funding-check` → 串号 `workspace-mismatch` → `readWindows`/`parseWindows` → 全空 `no-usage-windows` → `okView('open-design', null, ctx.now(), fields)`，全程 `try/catch` 归一 `toFailure`）、`:122-140`（`resolveApiUrl` 三级回落；`readProfileApiUrl` 兜 `readProfile` 抛错）、`:143-176`（`readWindows` 只取 `codingPlan.windows`；`parseWindows` 先查重复再逐窗解析，未知时长 `continue`）、`:179-184`（`parseWindowPercent`：不可解析/`limit<=0` → 省略、钳位）、`:190-196`（`parseCredits` 只收 `/^\d+$/` 安全整数与安全整数本身）、`:199-227`（`clampPercent`、`parseResetsAt` 容错、去尾斜杠、非空字符串、宽松对象判定）；测试 `tests/behaviors/balance/open-design.spec.ts:144-191`（两跳 URL/顺序/同一 Bearer + `Accept`、第二跳 5xx 不保留部分结果、第一跳 401 不发起第二跳）、`:193-303`（倒序数组、仅周窗、`ctx.dimension=weekly`、未知时长忽略、重复时长失败、重复未知时长忽略）、`:305-412`（`limitCredits` 为 `'0'`/负、`usedCredits` 非数字与 `it.each` 七种非法形态、钳到 `[0,100]`、`resetsAt` 非法只省字段）、`:414-467`（串号、第二跳缺标识、第一跳五种缺标识形态且只 1 次请求）、`:469-502`（`codingPlan` 缺失/非对象、`windows` 非数组/空数组、两窗全无效）、`:504-548`（显式配置优先且不读档案、档案优先于默认端点、档案 `null` 与抛错均回落默认端点）；日志 /tmp/red-3.2.log、/tmp/green-3.2.log、/tmp/test-3.2.log、/tmp/tc-3.2.log

## 变更摘要

1. 新建 `src/behaviors/balance/open-design.ts`（227 行）：导出 `fetchOpenDesignBalance(ctx, deps?)`，与 design:392 的 Service Interface 同形（第二参为可选的档案注入缝）。
2. 两跳编排：先 `/api/v1/workspaces/current` 取 `workspaceId`（非空字符串，否则 `workspace-id-missing`，不发起第二跳），再 `/api/v1/workspaces/{id}/billing/funding-check`；两跳都走 `getJson` 并传同一 `ctx.apiKey`，鉴权/超时/错误分级全复用 `http.ts`。
3. 串号校验：第二跳 `workspaceId` 缺失或不等 → `workspace-mismatch`，直接返回失败视图，**不携带任何第一跳结果**（design:195）。
4. 窗口识别：`WINDOW_DURATIONS` 表把 `18000`/`604800` 映射到 `rolling`/`weekly`，与数组顺序无关；未知时长 `continue`；同一已知时长第二次出现即整家 `duplicate-window-duration`。
5. 额度解析：`parseCredits` 只接受 `/^\d+$/` 且 `Number.isSafeInteger` 的字符串（或安全整数本身），小数/科学计数/空格/十六进制/超安全整数/非串一律 `undefined` → 该窗省略；`limit<=0` 同样省略；`percent = used/limit*100` 钳到 `[0,100]`。
6. `resetsAt` 容错（ISO 或 epoch ms），非法只省略该字段；成功视图 `currency: null`、无 `monthly` 键、不写 `total`/`used`/`remaining`，钱包字段（`balanceUsd`/`currency`）根本不读。
7. 端点三级回落 `resolveApiUrl`：`ctx.spec.baseUrl`（显式）→ `deps.readProfile`（缺省 `readAmrProfile`）的 `apiUrl` → `ctx.baseUrl`；显式命中即不读档案，档案抛错按「无档案」降级。
8. 新增 `tests/behaviors/balance/open-design.spec.ts`（550 行、37 例）：直接以 `AdapterContext` 构造调用（接线属 4.1），`fetch` 全程 `vi.stubGlobal` 替身、档案用 `readProfile` 注入，零真实网络、零 fs。
9. 测试分组：两跳编排、窗口识别、额度解析（含 `it.each` 七种非法额度形态）、工作区校验（串号/两种缺标识）、降级、端点三级回落。
10. RED 证据先于实现产生（模块不存在 → 导入失败），实现后单文件 37/37 通过，全量失败仍为既定 12 例、typecheck 仍为既定 3 条、oxlint 两文件 0 warning 0 error。
