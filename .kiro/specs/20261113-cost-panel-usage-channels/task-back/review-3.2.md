---
STATUS: APPROVED
TASK: 3.2
RC: vitest=1（12 例既定失败 / 7 文件，与批次基线逐文件同量同集合；open-design.spec 37/37 绿）; typecheck=2（3 个 error TS，仍为 registry.ts / harness-providers.ts / pricing-table.ts）; oxlint=0
EVIDENCE: /tmp/rv-test-3.2.log · /tmp/rv-tc-3.2.log
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.2 Open Design 通道（`_Boundary: Open Design 适配器_`，_Requirements: 4.1–4.8, 5.2_）

- MECHANICAL_RESULTS:
  - Tests: PASS（无新增失败类别）— `npx vitest run --maxWorkers=1` → RC=1，`Test Files  7 failed | 23 passed (30)`、`Tests  12 failed | 831 passed (843)`；本任务产物 `tests/behaviors/balance/open-design.spec.ts` **37/37 全绿**（/tmp/rv-test-3.2.log:206）。12 例失败按文件聚合 = balance 3 / routes/index 3 / scheduler 2 / cache 1 / config 1 / pricing-table 1 / settings 1，与控制器给定的既定 12 例逐文件同量同集合，逐条断言均为「三家 vs 五家（含 open-design）」的 provider 清单期望，**无一条落在本任务用例**。任务原文「测试退出码 0」在既定基线下不可达，已由控制器裁决为批次级提交；本次判据「无新增错误与失败类别」成立。
  - TBD/TODO grep: CLEAN（`open-design.ts` 与 `open-design.spec.ts` 中 TBD/TODO/FIXME/HACK/XXX 零命中）
  - Secrets grep: CLEAN（唯一密钥样式串 `od-test-key-DO-NOT-LEAK` 为 fixture；`sk-`/`ghp_`/`xox[baprs]-`/`AKIA`/`BEGIN` 均零命中；适配器无 `console.*`，`reason`/错误消息不携带凭据，凭据只经 `http.ts` 的 `authorization` 头）
  - Static checks: PASS — `pnpm typecheck` → RC=2，`error TS` 仅 3 条，落在 `registry.ts`（4.1）/`harness-providers.ts`（4.2）/`pricing-table.ts`（4.4）各 1 条，**新文件零 error**；`npx oxlint --config ../../.oxlintrc.json` 两文件 `Found 0 warnings and 0 errors`（108 rules）
  - Boundary: WITHIN — 本任务只新增 `packages/dsh-cost-panel/src/behaviors/balance/open-design.ts`（227 行）与 `tests/behaviors/balance/open-design.spec.ts`（550 行）。mtime 证据：`registry.ts` / `adapter.ts` / `http.ts` / `credentials.ts` / `index.ts` 均 10:46、`types.ts` 10:51、`amr-config.ts` 11:18，全部早于产物（spec 11:44:50、impl 11:46:17）；`package.json` / lockfile 零改动（无新增依赖）；`src/behaviors/balance/` 下无第三个新文件
  - Boundary audit: CLEAN — 适配器只消费 `AdapterContext`、`adapter.ts` 既有工具（`failureView`/`okView`/`toFailure`）与 `http.ts` 的 `getJson`；`ChannelSpec` 在测试侧为 `import type`，无运行时环；调度/缓存/凭据链职责未被拉进本文件（`no-credentials` 仍归 4.2）；文件读取只经 `OpenDesignDeps.readProfile?` 注入缝，适配器自身无 `node:fs` 调用
  - RED phase: VERIFIED — /tmp/red-3.2.log（2419 B）确证 `Error: Cannot find module '../../../src/behaviors/balance/open-design.ts'`、`Test Files 1 failed (1)`、`Tests  no tests`，先落测试后落实现；形态与已批 3.1 同（编译级 RED，非断言级，见 FINDINGS 6）
  - 需求 4.1–4.8 + 5.2 逐条核验（源码 + 用例双向）：
    - 4.1 两跳顺序与同一把密钥：`open-design.ts:70–74`（第一跳 `/api/v1/workspaces/current`）→ `:79–82`（第二跳 `/workspaces/{id}/billing/funding-check`），两处均传 `ctx.apiKey`；用例 spec:145–163 断言 URL 序列 + 两跳 `authorization: Bearer <同一把>` 与 `accept`
    - 4.2 按时长认窗不看顺序：`WINDOW_DURATIONS`（:36–39）`18_000→rolling` / `604_800→weekly`，`:162` 查表；用例 spec:194–217 倒序数组、spec:219–231 仅周窗
    - 4.3 同时长重复 → 失败 + 稳定码：`:166` `duplicate` → `:94–96` `failureView(..., 'duplicate-window-duration')`；用例 spec:263–282（三窗、前两窗同 18000）断言 `status: error` 且 `percentByWindow` 缺失；未知时长重复按忽略（spec:284–298，见 FINDINGS 3）
    - 4.4 只有一窗时只显示该窗：spec:219–231 `windowKeys = ['weekly']`、`percentUsed`/`resetsAt` 不回填
    - 4.5 上限非正 / 额度不可解析 → 省略该窗：`:179–184`；用例覆盖 `'0'`（spec:306–320）、`'-100'`（:322–334）、`'abc'`（:336–349）、以及 `it.each` 七种非法形态（小数/科学计数/前后空格/空串/`0x` 前缀/超安全整数/非字符串，:351–371），每次均断言另一窗仍在
    - 4.6 串号 → 失败且不展示窗口：`:85–88`（第二跳缺失或不等 → `workspace-mismatch`）；用例 spec:415–430、spec:432–442 均断言 `percentByWindow` 为 undefined（不留第一跳部分结果）
    - 4.7 月窗/钱包余额不出现：`:143–147` 只取 `codingPlan.windows`，`percentByWindow` 类型限 `rolling|weekly`（:30），全文无 `balanceUsd`/`currency`/`monthly` 读取；用例 `fundingOf` 故意注入 `balanceUsd: 99.99` + `currency: 'USD'`（spec:112–120），`expectPercentOnly`（:128–134）断言无 `monthly` 键、无 `total`/`used`/`remaining`/`totalAmount`/`usedAmount`
    - 4.8 币种恒空：`:112` `okView('open-design', null, ctx.now(), fields)`；每个成功用例均经 `expectPercentOnly` 断言 `currency === null`
    - 5.2 不显示推测百分比：两窗全无效 → `no-usage-windows`（:99–101），用例 spec:484–497 断言 `percentByWindow` 缺失而非补 0；百分比 `used/limit*100` 后钳 `[0,100]`（:199–201，用例 used=300/limit=100 → 100、used=0 → 0）
    - 端点三级：`:122–130` 显式 `ctx.spec.baseUrl` → `deps.readProfile`（缺省 `readAmrProfile`，:135）`apiUrl` → `ctx.baseUrl`，显式命中不读档案；三级各有用例（spec:505–517 显式且 `readProfile` 未调用、:519–526 档案优先于默认端点、:528–534 档案 null 回落、:536–549 档案抛错回落且视图仍 ok）
    - 永不抛错/失败归一：`:66–115` 全程 `try/catch → toFailure`；`:133–140` 档案读取抛错也降级；25 处调用点全部注入 `readProfile` 替身、`fetch` 全部 `vi.stubGlobal` 替身（spec:69–78），零真实网络、零 fs
    - 测试有效性（破坏即挂）：删钳位 → spec:373–389 挂；改表/换键名 → spec:212–215、219–231 挂；去掉重复判定 → spec:263–282 挂；去掉串号校验 → spec:415–442 挂；`limit`/`used` 放宽为 `parseFloat` → spec:351–371 挂

- FINDINGS:
  1. Suggestion — 倒序用例（spec:194–217）两窗最终百分比都是 25（weekly 500/2000、rolling 25/100），`percentByWindow` 与 `percentUsed` 的期望值对两维相同，因此「按数组位置映射」（`windows[0]`→rolling、`windows[1]`→weekly）的坏实现在该用例下同样通过，用例未独立证明「不依赖数组顺序」。建议把两窗改成可区分数值（如 weekly 40 / rolling 10）。非阻塞兜底：「只有周窗」用例（spec:219–231）在单元素时键集会变成 `rolling`，能杀掉纯位置映射。
  2. Suggestion — 主维度回填（`open-design.ts:105`）写作 `ctx.dimension === 'weekly' ? 'weekly' : 'rolling'`，与 design:489「由主维度（`ctx.dimension`，缺省 `rolling`）回填」以及已批 3.1 / 既有 `opencode-go.ts:60` 的 `ctx.dimension ?? DEFAULT_PRIMARY_DIMENSION` 在 `dimension='monthly'` 时不一致（进度维度是配置面合法取值，`src/behaviors/config.ts:65`）。该取值下本适配器把 5h 窗的百分比回填进 `percentUsed`/`resetsAt`，卡片主值取自 5h 窗而配置维度写的是月窗；`percentByWindow`（真正的窗口展示面）不受影响，故不阻塞。若要逐字对齐 design 并固化口径，改成 `ctx.dimension ?? 'rolling'`（月度无窗即不回填）或补一条 `dimension='monthly'` 用例。
  3. FYI — `duplicate-window-duration` 只对**已知**时长判定，未知时长的重复出现按「未知一律忽略」放行（`open-design.ts:162–167`，用例 spec:284–298）。design:370 同时写了「同 duration 两次 → error」与「未知 duration 忽略」两条，取后者解释已在 CONCERNS ④ 披露；建议 4.x 真机/契约复核时把该项口径钉住。
  4. FYI — Service Interface 比 design:392 多一个可选第二参 `OpenDesignDeps`（档案注入缝，缺省 `readAmrProfile`）；`fetchOpenDesignBalance(ctx)` 调用形态不变，registry 接线（4.1）不受影响。该参数是「档案读取走依赖注入、适配器不触 fs」这条任务边界的实现手段，接受；差异已披露，4.1 接线应保持单参调用。
  5. FYI — 第二跳缺 `workspaceId` 归因 `workspace-mismatch`（未新增第四种 reason）。design:369 只点名「不等」，在 reason 集合固定、`client` 只按 `status` 选文案的前提下这是保守归类，已在 CONCERNS ③ 披露。
  6. FYI — RED 属编译级（模块不存在）而非断言级；与已批 3.1 同形，且任务产物在实现后单文件 37/37 全绿，可作行为面证据的替代，不构成 RED 缺失。
  7. FYI — `balance/open-design.ts` 经 `amr-config.ts` 传递性依赖 `node:fs`（适配器自身零 fs 调用）。`rg` 核验 client 面不导入 `behaviors/balance/**`，浏览器包不受影响；4.1 接线须继续只在 host 面引用该模块。
  8. FYI — 12 例既定失败与 3 条 TS 错误源于 1.1 扩展的 `PanelProviderId`/provider 行与 4.1/4.2/4.4 归属文件，与本任务产物无交集；按控制器裁决不计入本次判据。

- REMEDIATION: 无（APPROVED）。可选跟进（不阻塞）：FINDINGS 1 的倒序用例改用可区分数值；FINDINGS 2 的主维度公式与 design:489 对齐。
- SUMMARY: 两跳适配器与 37 例用例严格落在「Open Design 适配器」边界内，需求 4.1–4.8 与 5.2 逐条有源码与用例双向证据，验证结果为「零新增错误、零新增失败类别」。
