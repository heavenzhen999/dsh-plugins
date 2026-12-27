---
STATUS: APPROVED
TASK: 4.1
RC: vitest=1（`Test Files 3 failed | 27 passed (30)`、`Tests 5 failed | 840 passed (845)`；5 例全部归 4.2 / 4.3 / 4.4；`scheduler.spec.ts` 28/28 绿、`balance.spec.ts` 37/37 绿）; typecheck=2（`error TS` 仅 `harness-providers.ts` / `pricing-table.ts` 各 1 条）; oxlint=0
EVIDENCE: /tmp/rv2-test-4.1.log · /tmp/rv2-tc-4.1.log
---

## Review Verdict（第 2 轮复评）

- VERDICT: APPROVED
- TASK: 4.1 注册两条通道并钉住顺序与类别（`_Boundary: registry_`，_Requirements: 1.1, 1.3, 5.1, 7.2_）

- MECHANICAL_RESULTS:
  - Tests: PASS（无新增失败类别，且新增连带已清零）— `npx vitest run --maxWorkers=1` → RC=1，`Test Files 3 failed | 27 passed (30)`、`Tests 5 failed | 840 passed (845)`。失败全集：`routes/index.spec.ts` 3（4.2）、`settings.spec.tsx` 1（4.3）、`pricing-table.spec.ts` 1（4.4），与控制器给定的归属逐一对应，无一落在本任务面。较第 1 轮（4 文件 / 12 例）再降：`scheduler.spec.ts` 由 7 红转为 **28/28 全绿**（含 5 例本任务连带 + 2 例 1.1 起既有红），`balance.spec.ts` 保持 37/37 绿。
  - TBD/TODO grep: CLEAN — `registry.ts` / `open-design.ts` / `balance.spec.ts` / `scheduler.spec.ts` 中 TBD/TODO/FIXME/HACK/XXX 零命中。
  - Secrets grep: CLEAN — 四文件无 `sk-` / 密钥字面量；测试只经 `TEST_KEY` 与 `PANEL_PROVIDERS.map(...)` 类派生，未新增凭据样本。
  - Static checks: PASS — `pnpm typecheck` → RC=2，`error TS` 2 条，恰为 `src/behaviors/harness-providers.ts`（4.2）与 `src/behaviors/pricing-table.ts`（4.4），与控制器预期逐文件一致（基线 3 条已减 1）；`npx oxlint --config ../../.oxlintrc.json` 四文件（含本轮改动的 `scheduler.spec.ts`）→ `Found 0 warnings and 0 errors`（108 rules）。
  - Boundary: WITHIN — 本轮唯一改动是 `tests/behaviors/scheduler.spec.ts` 的期望值与夹具（`git diff` 9 个 hunk 全部在该文件；首行注释「三家」→「五家」、`makeConfig` 早前已补两行）。工作区文件集合与第 1 轮完全一致（同 14 个 `M` + 同一批未跟踪文件），**`registry.ts` 与本轮零 diff**，`harness-providers.ts` / `pricing-table.ts` / `credentials.ts` / `index.ts` / `tasks.md` 未被触碰；`package.json` / lockfile 未改（需求 7.2 无新增依赖成立）。
  - Boundary audit: CLEAN — 期望值改为 `PANEL_PROVIDERS` 派生（`[...PANEL_PROVIDERS]`、`PANEL_PROVIDERS.length`、`PANEL_PROVIDERS.map(() => 'no-credentials')`）后，测试与 1.1 的成员清单唯一真源同源，不再出现第二份通道名单；未为凑绿引入 `expect.any` / `toBeGreaterThan` 之类放宽，断言强度只升不降。
  - RED phase: VERIFIED（沿用第 1 轮）— /tmp/red-4.1.log 的 5 红与本轮全绿形成前后对照；本轮为整改轮，新增断言无需另起 RED。
  - 需求 1.1 / 1.3 / 5.1 / 7.2 复核（源码面本轮未变，结论沿用并补轮级证据）：
    - 1.1 两条通道进入注册面：`CHANNELS` 五条（registry.ts:41-72）、`ADAPTERS` 五条映射（:111-117），两家 `kind: PROVIDER_KINDS[...]` = `'percent'`。
    - 顺序与端点：`CHANNELS` 顺序 = `PANEL_PROVIDERS`（types.ts:22-28），`balance.spec.ts:85-91` 三重钉住（字面量五元序列 + `[...PANEL_PROVIDERS]` + `toHaveLength(5)`）；两家默认端点 `https://api.commandcode.ai/alpha/billing`（registry.ts:63）与 `https://amr-api.open-design.ai`（:69）逐字等于 design.md:157，由 `balance.spec.ts:110-120` 的 `toMatchObject({kind:'percent', defaultBaseUrl})` 钉住，另有 `kind === PROVIDER_KINDS[id]`（:122-126）钉一致性。
    - **1.3（本轮新增闭环）**：轮级证据已绿——`scheduler.spec.ts:92-104`「start：立即跑一轮，五家一律发请求，出口恒为五家固定顺序」（`fake.calls` 与 `getBalances()` 顺序均 `[...PANEL_PROVIDERS]`）；`:414-427`「无凭据 → 五家零网络请求，占位恒为 no-credentials」；`:114-122` / `:280-292` / `:348-353` 的一/二/三轮计数全部由 `PANEL_PROVIDERS.length` 倍数派生。加上 `balance.spec.ts:449-460` 的五家状态序列 `['ok','error','unauthorized','unauthorized','error']`，「五家各自独立快照、任一家失败不改变其余四家」（需求 1.3 / 5.1）在 registry 层与调度层各有一处绿色断言。
    - 7.2 无新增依赖：registry 只引本地适配器模块，清单未动。
  - design 一致性：与 design.md:157 逐字对应，`kind` 引用 `PROVIDER_KINDS`（design:454）；本轮整改未触及 design 规定的结构或依赖方向。

- FINDINGS:
  1. **无阻塞项。** 第 1 轮唯一的 Important（5 例新增红无其它任务承接、需求 1.3 缺轮级绿色证据）已按 REMEDIATION 逐处修好，且修复方式是把硬编码的「三家」换成因源派生，而非放宽断言——这一形态比「改成 5」更可维护，后续通道数再变也不会复发同类红。
  2. Suggestion（结转，非本轮遗留）— `open-design.ts:104-115` 的主维度回填修正在第 1 轮已核验为正确、最小、与 design.md:488/489 及 `command-code.ts:64-65` 口径同构；但它落在 3.2 已 APPROVED 的源码面，建议在 6.1 的跨任务一致性核对里登记「4.1 修正 3.2 适配器主维度回填」这一事实，便于维护者追溯。
  3. FYI — 剩余 5 例红（`routes/index.spec.ts` 3 / `settings.spec.tsx` 1 / `pricing-table.spec.ts` 1）与控制器既定归属同量同集合，分别由 4.2 / 4.3 / 4.4 收口；本任务不再有连带。
  4. FYI — `registry.ts:138` 的 `spec.kind === 'unsupported'` 为改动前既有的单值比较，不属任务所禁的「`CHANNELS` 表内类别字面量」，无需处理。

- REMEDIATION: 无（本任务已达可接受状态；批次收口前按既定归属等 4.2 / 4.3 / 4.4 与 6.1）。

- SUMMARY: registry 的注册面与断言质量原本即达标，本轮把 `scheduler.spec.ts` 的计数期望全部改为 `PANEL_PROVIDERS` 派生后该文件 28/28 全绿、剩余 5 例红全部落在 4.2/4.3/4.4 归属，需求 1.3 的轮级证据补齐，typecheck 与 lint 亦符合控制器预期，准予通过。
