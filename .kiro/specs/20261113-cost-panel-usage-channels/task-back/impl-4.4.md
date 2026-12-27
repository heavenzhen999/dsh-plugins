STATUS: READY_FOR_REVIEW
TASK: 4.4
RC: typecheck=0（`grep -c 'error TS'` = 0）; vitest=0（`Test Files 30 passed (30)`、`Tests 857 passed (857)`）; oxlint=0（0 warnings / 0 errors）
EVIDENCE: /tmp/red-4.4.log · /tmp/tc-4.4-baseline.log · /tmp/tc-4.4.log · /tmp/spec-4.4.log · /tmp/test-4.4.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 4.4
- TASK_BRIEF: 定价页地址表 `PRICING_URL` 的键收窄为「有 token 价表的三家」（`deepseek` / `opencode-go` / `openrouter`），`command-code` / `open-design` 不进入价表键集、`PROVIDER_PRESETS` 不为其新增条目；价表仍恰三家、每家 `pricingUrl` 非空；`pnpm -C packages/dsh-cost-panel typecheck` RC=0
- FILES_CHANGED: packages/dsh-cost-panel/src/behaviors/pricing-table.ts、packages/dsh-cost-panel/tests/behaviors/pricing-table.spec.ts
- REQUIREMENTS_CHECKED: 7.2
- DESIGN_CHECKED: 153-163（Modified Files · `src/behaviors/pricing-table.ts` 条）、469-514（Data Models）
- RED_PHASE_OUTPUT: ① 任务开工基线 `pnpm typecheck` → RC=2，`grep -c 'error TS'` = 1：`src/behaviors/pricing-table.ts(47,7): error TS2739: Type '{...}' is missing the following properties from type 'Readonly<Record<PanelProviderId, string>>': "command-code", "open-design"`（/tmp/tc-4.4-baseline.log）；② 既有 spec `npx vitest run --maxWorkers=1 tests/behaviors/pricing-table.spec.ts` → RC=1，`Tests 1 failed | 14 passed (15)`，失败例 = 「三家齐备且顺序 = PANEL_PROVIDERS」`AssertionError: expected [ 'deepseek', 'opencode-go', …(1) ] to deeply equal [ 'deepseek', 'opencode-go', …(3) ]`——即旧契约「价表 = 面板五家镜像」与收窄后的契约相冲突（/tmp/red-4.4.log）
- TESTS_RUN: ① `pnpm typecheck` → RC=0、`grep -c 'error TS'` = 0（/tmp/tc-4.4.log）；② `npx vitest run --maxWorkers=1 tests/behaviors/pricing-table.spec.ts` → RC=0、`Tests 16 passed (16)`（/tmp/spec-4.4.log）；③ 全量 `npx vitest run --maxWorkers=1` → RC=0、`Test Files 30 passed (30)`、`Tests 857 passed (857)`（/tmp/test-4.4.log）；④ `npx oxlint --config ../../.oxlintrc.json src/behaviors/pricing-table.ts tests/behaviors/pricing-table.spec.ts` → `Found 0 warnings and 0 errors`
- CONCERNS: ① 本任务是纯类型收窄，`PROVIDER_PRESETS` 的运行期数据在 4.4 之前已恰为三家（design 明写「不新增条目」），因此新增的「新通道无价表条目」用例在实现前即绿——它是需求 7.2 的**回归钉**；真正的 RED 由 `typecheck` 的 TS2739 承载（键集缺两家），收窄后 RC 2→0。② 未导出 `PricedProviderId` 与 `PRICING_URL`：按 design「内部类型」保持模块私有，测试只通过 `PROVIDER_PRESETS` 的可观察面断言（三家、非空 `pricingUrl`、新通道缺位），未扩大对客/`/state` 面。③ `PricedProviderId` 用 `Extract<PanelProviderId, 'deepseek' | 'opencode-go' | 'openrouter'>` 而非裸字面量，键拼错即退化为 `never` 并由类型检查拦下；`Record<PricedProviderId, string>` 同时拦住「给新通道加 `PRICING_URL` 键」与「给新通道加预设条目却引用不到 URL」两个方向。④ 未改 `registry.ts` / `credentials.ts` / 适配器 / settings / `shared/types.ts` 的类型契约；未改 `tasks.md`；无新增依赖；无任何 git 写操作。
- EVIDENCE: `src/behaviors/pricing-table.ts:46-60`（`PricedProviderId = Extract<PanelProviderId, 'deepseek' | 'opencode-go' | 'openrouter'>`，注释写明新通道不虚构价表条目；`PRICING_URL: Readonly<Record<PricedProviderId, string>>` 恰三键）；`tests/behaviors/pricing-table.spec.ts:19-31`（「价表条目恰为三家」+「两家新通道不虚构价表条目」：`PANEL_PROVIDERS` 差集 = `['command-code','open-design']`）；`:33-43`（逐家 `pricingUrl` 非空 https 且无首尾空白）；`PROVIDER_PRESETS` 本体未动（仍 3 条、顺序不变）。日志 /tmp/tc-4.4-baseline.log、/tmp/red-4.4.log、/tmp/tc-4.4.log、/tmp/spec-4.4.log、/tmp/test-4.4.log

## 变更摘要

- `pricing-table.ts`：新增模块内部类型 `PricedProviderId = Extract<PanelProviderId, 'deepseek' | 'opencode-go' | 'openrouter'>`（有三家 token 价表者为真子集，键拼错退化为 `never`）。
- `pricing-table.ts`：`PRICING_URL` 由 `Readonly<Record<PanelProviderId, string>>` 收窄为 `Readonly<Record<PricedProviderId, string>>`，对象字面量三键不变、新增注释说明订阅窗口类通道不虚构价表条目。
- `pricing-table.ts`：`PROVIDER_PRESETS` 未新增条目、顺序与字段一字未改。
- `pricing-table.spec.ts`：原「三家齐备且顺序 = `PANEL_PROVIDERS`」按收窄口径改写为「价表条目恰为三家、顺序 = 面板子集顺序」。
- `pricing-table.spec.ts`：新增「两家新通道不虚构价表条目」用例——`command-code` / `open-design` 不在预设表，且 `PANEL_PROVIDERS − 价表键集` 恰为这两家。
- `pricing-table.spec.ts`：逐家断言加「`pricingUrl` 无首尾空白」，保留既有 `^https://` 非空校验。
