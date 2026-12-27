STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: typecheck=2（3 个 error TS，全部落在 registry.ts / harness-providers.ts / pricing-table.ts）; vitest=1（12 例失败 / 7 个文件，开工前 40 例 / 10 个文件，单调减少且无新类别；1.2 归属的配置键集/默认值用例全绿）
EVIDENCE: /tmp/red-1.2.log · /tmp/tc-1.2.log · /tmp/test-1.2.log · /tmp/green-1.2-config.log

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 1.2
- TASK_BRIEF: `CONFIG_DEFAULTS.providers` 补 `command-code` / `open-design` 两行（数值仍只经 `DEFAULT_*` → `rowDefaults()` 单点，不复制字面量）；设置表单 `Config` schema 的 providers 由三键扩到五键且组合入口 `defaultConfig` 同步补行；「仅 `opencode-go` 消费」类注释改为订阅窗口类（`PROVIDER_KINDS[id] === 'percent'`）口径；既有配置键集/默认值测试改五键并通过，且新增「只含旧三键的配置仍能解析、缺键取默认」用例
- FILES_CHANGED: packages/dsh-cost-panel/src/shared/config.ts、packages/dsh-cost-panel/src/behaviors/config.ts、packages/dsh-cost-panel/tests/behaviors/config.spec.ts、tests/behaviors/apply.spec.ts、tests/behaviors/cache.spec.ts、tests/behaviors/credential-chain.spec.ts、tests/behaviors/scheduler.spec.ts、tests/behaviors/scaffold.spec.ts、tests/routes/index.spec.ts（后六个均在 packages/dsh-cost-panel/ 下）
- REQUIREMENTS_CHECKED: 6.1
- DESIGN_CHECKED: 153-163（Modified Files，config 两条）、435-456（通道类别常量）、469-514（Data Models）
- RED_PHASE_OUTPUT: 先改测试再实现，`npx vitest run tests/behaviors/config.spec.ts --maxWorkers=1` → RC=1、21 例失败（/tmp/red-1.2.log）。新增用例失败信息：`providers 恰好五家` → `expected [ 'deepseek', 'opencode-go', …(1) ] to deeply equal [ 'command-code', 'deepseek', …(3) ]`；`只含旧三键的配置仍能解析` → `TypeError: Cannot read properties of undefined (reading 'apiKey')` @ `src/shared/config.ts:152`（`readConfigValues()` 按 `PANEL_PROVIDERS` 五键投影，缺 `command-code` 行）；`PROVIDER_IDS has exactly 5 entries` 在实现前亦为反例（旧断言 3）
- TESTS_RUN: `pnpm typecheck` → RC=2，仅 3 条 error TS（registry.ts:95、harness-providers.ts:125、pricing-table.ts:47，均属 4.1/4.2/4.4）；`npx vitest run tests/behaviors/config.spec.ts`（实现后）→ RC=1，36 passed / 1 failed（唯一失败 = C6 `CHANNELS 顺序 = PANEL_PROVIDERS`，待 4.1 扩通道）；`npx vitest run --maxWorkers=1` → RC=1，`Tests 12 failed | 738 passed (750)`、`Test Files 7 failed | 20 passed (27)`
- CONCERNS: ① typecheck 仅剩 4.1/4.2/4.4 归属三条，与完成判据一致（12 → 3）。② 全量失败 40 → 12 例、10 → 7 个文件；剩余失败逐条核对均为「三家/三键」计数断言（CHANNELS 仍三通道 → scheduler 2、balance 3、routes/index 3、cache 1、config C6 1；pricing-table 1；settings.spec.tsx R2 1 属 4.3 的设置卡断言），与开工前同类别、无一新增。③ 未改 `src/index.ts` 与 `src/client/components/settings/cost-panel-settings-card.tsx`：两者的 `TS2322` 由 `CONFIG_DEFAULTS` 缺键连带产生，补行后自动消解（typecheck 已证），故无需改文件。④ `tests/client/components/settings/settings.spec.tsx` 的 R2「三家面板」与 4.3 设置卡面捆绑，不在本任务文件面，未动。⑤ 版本号（0.6.0）与依赖清单零改动；未做任何 git 写操作
- EVIDENCE: `src/shared/config.ts:102-112`（`CONFIG_DEFAULTS` 五行，全部 `rowDefaults()`）、`:74-93`（`rowDefaults()` 逐行独立对象，数值只引用 `DEFAULT_*`）、`:124-136`（低额阈值/进度维度注释改为订阅窗口类口径）、`:142-145`（Config 五键值面注释）；`src/behaviors/config.ts:71-80`（quota 默认值注释改「订阅窗口类 + 当前只有 `opencode_go_quota` 读 opencode-go 一行」）、`:136-145`（`Config` schema 五键）、`:161-173`（`defaultConfig` 五行）；`tests/behaviors/config.spec.ts:55-95`（五键断言 + 新增旧三键解析用例）、`:145-147`（`PROVIDER_IDS has exactly 5 entries`）；五处夹具与 `scaffold.spec.ts:83`（`toHaveLength(5)`）；日志 /tmp/red-1.2.log、/tmp/tc-1.2.log、/tmp/test-1.2.log、/tmp/green-1.2-config.log

## 变更摘要

1. `src/shared/config.ts`：`CONFIG_DEFAULTS.providers` 补 `'command-code'` / `'open-design'` 两行，值均为 `rowDefaults()`——数值单点仍在 `DEFAULT_*`（quota 上游 `DEFAULT_QUOTA_THRESHOLDS`），零字面量复制；`rowDefaults()` 逐行返回独立对象，五行互不共享嵌套引用。
2. `src/behaviors/config.ts`：设置表单 `Config` schema 的 providers 三键 → 五键（新键在末尾，顺序 = `PANEL_PROVIDERS`）；组合入口 `defaultConfig` 同步补两行 `defaultRow()`。
3. 注释收紧：`ProviderRowConfig.lowThresholdPercent` / `progress` 由「仅 `opencode-go`」改为订阅窗口类（`PROVIDER_KINDS[id] === 'percent'`，列明三家）；`warnThreshold`「三家」→「五家」；`Config` 值面「三键/三家」→「五键/五家」；schema 侧 `quotaSchema` 由「判定 Open Code Go」改为订阅窗口类口径并点明当前消费方仍只有 `opencode_go_quota`。
4. 测试：`tests/behaviors/config.spec.ts` 键集断言五键、`PROVIDER_IDS` 五条且顺序固定；新增「只含旧三键的配置仍能解析：两家新通道缺键取默认（不报错）」，同时钉住旧三键显式值不被默认覆盖、`refreshMs` 不被改动。
5. 五处配置夹具（apply / cache / credential-chain / scheduler / routes-index）补两家行，`scaffold.spec.ts:83` 的 `PANEL_PROVIDERS` 长度断言 3 → 5。
6. 未改 `src/index.ts`、`src/client/components/settings/cost-panel-settings-card.tsx`（连带错误由补行消解），未改禁止文件（registry.ts / harness-providers.ts / pricing-table.ts / panels/view.ts / shared/types.ts），未改 `tasks.md`，版本与依赖零改动。
