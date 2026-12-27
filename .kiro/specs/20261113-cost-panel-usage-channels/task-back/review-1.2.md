# Review · 2026-11-13 · 20261113-cost-panel-usage-channels · 任务 1.2

## Review Verdict

- VERDICT: APPROVED
- TASK: 1.2 配置双面补齐两家（_Boundary: 配置值与 schema 面_，_Requirements: 6.1_）
- MECHANICAL_RESULTS:
  - Tests: PASS（任务判据）/ FAIL（全包既定连带）
    - 命令：`cd packages/dsh-cost-panel && pnpm typecheck` → **RC=2**，仅 **3 条** `error TS`：`src/behaviors/balance/registry.ts`（4.1）、`src/behaviors/harness-providers.ts`（4.2）、`src/behaviors/pricing-table.ts`（4.4）；日志 `/tmp/rv-tc-1.2.log`。1.1 基线为 12 条（含 1.2 归属 5 条测试 + `index.ts` / 设置卡 / 两个 config 面），现全部落在 4.1/4.2/4.4 三个归属文件，与控制器裁决的判据逐字吻合。
    - 命令：`cd packages/dsh-cost-panel && npx vitest run --maxWorkers=1` → **RC=1**，`Tests 12 failed | 738 passed (750)`、`Test Files 7 failed | 20 passed (27)`；日志 `/tmp/rv-test-1.2.log`。1.1 基线为 `Tests 40 failed | 709 passed (749)`、`Test Files 10 failed | 17 passed (27)`（`/tmp/rv-test-1.1.log`）。
    - 失败清单单调性：新旧失败文件集合为同一组的真子集（apply 5→0、credential-chain 3→0、scaffold 1→0、config 20→1、cache 1→1、balance 3→3、scheduler 2→2、routes/index 3→3、pricing-table 1→1、settings.spec.tsx 1→1）；剩余 12 例逐条核为「CHANNELS 仍三通道」「PRICING 仍三家」「members 恒三家」「R2 三家面板」计数断言，全部在 1.1 旧清单内，**无新类别**。
  - TBD/TODO grep: CLEAN（diff 新增行 `TODO|TBD|FIXME|HACK|XXX` 0 命中；改动的两处 src 文件内无遗留占位）
  - Secrets grep: CLEAN（diff 新增行无 key/凭据字面量；`apiKey` 仅注释与透传引用）
  - Static checks: PASS（`pnpm typecheck` 见上；未引入运行时敏感依赖，无 type-only import 当值用）
  - Boundary: WITHIN（`src/shared/config.ts`、`src/behaviors/config.ts`、`tests/behaviors/{apply,cache,config,credential-chain,scheduler,scaffold}.spec.ts`、`tests/routes/index.spec.ts`，全部在 `_Boundary` 声明内；未改 registry.ts / harness-providers.ts / pricing-table.ts / panels/view.ts / shared/types.ts；`panels/view.ts`、`shared/types.ts`、`tests/shared/types.spec.ts`、`docs/todo/20261114-cost-panel-rail-colors.md` 均由 1.1 产出，1.2 未再触碰——时间戳与 1.1 回执 `FILES_CHANGED` 一致）
  - Boundary audit: CLEAN（未把下游行为推入上游：schema 面只补键与默认值，类别判定仍留在 4.3 的 `provider-panel.tsx`；未新增跨边界隐藏依赖）
  - RED phase: VERIFIED（`/tmp/red-1.2.log`：先改测试，实现前 `config.spec.ts` 21 例红；新增用例在实现前以 `TypeError: Cannot read properties of undefined (reading 'apiKey')` @ `shared/config.ts` `readConfigValues` 按 `PANEL_PROVIDERS` 五键投影处失败，实现后转绿——证明用例有效而非搭架子）

- FINDINGS:
  1. FYI — 默认值单点成立，无字面量复制。`CONFIG_DEFAULTS.providers` 五行全为 `rowDefaults()`（`shared/config.ts:102-111`），`rowDefaults()`（`:86-93`）只引用 `DEFAULT_WARN_THRESHOLD` / `DEFAULT_LOW_THRESHOLD_PERCENT` / `DEFAULT_PROGRESS` / `DEFAULT_QUOTA_CONFIG`，后者上游是 `behaviors/quota.ts` 的 `DEFAULT_QUOTA_THRESHOLDS`；schema 侧（`behaviors/config.ts:83-144`）逐个 `.default(...)` 与 `.volatile()` 均指向 `CONFIG_DEFAULTS.providers.deepseek.*`，`defaultConfig` 用 `defaultRow()` 派生，与 design.md:156（`R-1-HS-CFG-5` 单真源）一致。
  2. FYI — 五键完整且顺序正确：`providers` schema 与 `defaultConfig` 的键序为 `deepseek / opencode-go / openrouter / command-code / open-design`，与 `shared/types.ts:22-28` 的 `PANEL_PROVIDERS` 逐位相同；`.volatile()` 随 `providerRow()` 对新两行自动生效，配置面因此可投影到设置卡（需求 6.1 的「相同项目集合」）。
  3. FYI — 旧三键兼容有真覆盖：`config.spec.ts:265-293` 以三键 + 行内缺键（`openrouter: {}`）输入，断言解析后两家新通道取四个默认值、旧三键显式值不被覆盖、`refreshMs` 不变；配合 `readConfigValues` 按 `PANEL_PROVIDERS` 五键投影，缺键由 schema default 补齐（既有代码路径，非为过测试新增旁路）。
  4. FYI — 注释口径已按类别收紧且与 design 一致：`quotaSchema` 「判定**订阅窗口类**通道」（`behaviors/config.ts:31-40`）、`lowThresholdPercent` 「只对 `PROVIDER_KINDS[id] === 'percent'`：`opencode-go` / `command-code` / `open-design`」、`progress`「仅订阅窗口类」、`warnThreshold`「五家都显示」、`Config` 值面「五键/五家」；与 design.md:435-456 的 `PROVIDER_KINDS` 表逐项对应。`quota` 注释「设置卡每行都渲染对应输入框」经核验为真（`provider-panel.tsx:289-336` 有 quota 三行输入）。
  5. FYI — `src/index.ts` 与 `cost-panel-settings-card.tsx` 未改是正确取舍：两者先前的 `TS2322` 源于 `CONFIG_DEFAULTS` 缺键，补行后 typecheck 已证消解；任务未要求改它们，未改不构成缺口。
  6. Suggestion（非阻塞）— `config.spec.ts` 新用例对 `progress` 断言用了字面量 `{ dimension: 'rolling' }` 而非 `DEFAULT_PROGRESS`；测试钉默认值本身合理，仅一致性上的可选收敛。
  7. FYI — 剩余 `settings.spec.tsx` R2「三家面板」失败属 4.3（设置卡判据改造，design.md:457-467），1.2 未越界去改；已在 1.1 基线同例存在，不构成新类别。

- REMEDIATION: 无（APPROVED，无需整改）

- SUMMARY: 配置值面与 schema 面按 design 与需求 6.1 补齐五键，默认值仍单点、旧三键配置可解析且有 RED→GREEN 真覆盖，注释口径改为订阅窗口类；改动全在边界内，typecheck 只剩 4.1/4.2/4.4 三条、全量失败 40→12 例且无新类别。
