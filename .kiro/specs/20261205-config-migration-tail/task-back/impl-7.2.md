---
STATUS: DONE
TASK: 7.2
RC: 0
EVIDENCE: task-back/logs/impl-7.2-test.log; task-back/logs/impl-7.2-fmt-lint.log; task-back/logs/impl-7.2-accept.log
---

# 回执：7.2 dsh-cost-panel 组合入口去掉默认值兜底

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-cost-panel/src/index.ts` | import 去掉 `defaultConfig`；`apply` 改 `config ?? ConfigSchema({})`；`apply` JSDoc 改为「未传 config 交空对象给 schema、默认值只由 `.default(...)` 给」 |
| `packages/dsh-cost-panel/src/behaviors/config.ts` | 删 `defaultConfig` 导出与 `defaultRow()`；删因此失效的 `type ConfigValues` / `ConfigProviderRow` 类型 import；文件头 JSDoc 就地改写为「schema 是唯一落点、不另立默认值常量」 |
| `packages/dsh-cost-panel/src/shared/config.ts` | 三处 JSDoc 去掉「组合入口 `defaultConfig`」表述（值面真源 `CONFIG_DEFAULTS` 不变） |
| `packages/dsh-cost-panel/src/shared/types.ts` | `configProviders` JSDoc 去掉 `defaultConfig` 引用，并修正原「schema 侧 `.default([])`」的失实说法（该键刻意无默认） |
| `packages/dsh-cost-panel/src/client/components/settings/settings-model.ts` | JSDoc「默认值三处同一常量」改为两处（`initialDraft` + schema `.default(...)`） |
| `packages/dsh-cost-panel/tests/behaviors/scaffold.spec.ts` | 「defaultConfig is exported」改为「不再导出」断言 |
| `packages/dsh-cost-panel/tests/behaviors/apply.spec.ts` | 新增 2 条用例（未传 config 的装配等价 + 源码扫描） |
| `packages/dsh-cost-panel/tests/behaviors/config.spec.ts` | 删 `defaultConfig` import；新增 `defaults()` / `schemaDefaults()` 两个测试内取默认值助手；6 组默认值断言改看 schema 缺省 |
| `packages/dsh-cost-panel/tests/behaviors/route-model.spec.ts` | route 默认值断言改看 `ConfigSchema({})` 输出（`CONFIG_DEFAULTS.route` 一侧不变） |
| `packages/dsh-cost-panel/tests/behaviors/config-providers-migration.spec.ts` | `defaultConfig` 的基座/展开改为 schema 缺省与 `CONFIG_DEFAULTS` |
| `packages/dsh-cost-panel/tests/behaviors/config-providers-migration-matrix.spec.ts` | 同上（导入 + 5 处展开） |
| `packages/dsh-cost-panel/tests/behaviors/balance/balance.spec.ts` | 两处配置基座由 `defaultConfig` 换值面真源 `CONFIG_DEFAULTS` |
| `packages/dsh-cost-panel/tests/behaviors/scheduler.spec.ts`、`cache.spec.ts` | 注释里的「与 `defaultConfig` 同形」改为「与值面默认行同形」 |

未改 `src/routes/state.ts`（7.4 作业面）、未改 `tasks.md`、未 `git add` / `git commit`、未碰其它包。

## 改法说明

1. **默认值只留 schema**：`ConfigSchema` 的每个叶子 `.default(...)` 继续逐一引用 `CONFIG_DEFAULTS`（值面真源未动、未写第二份字面量）；`behaviors/config.ts` 只剩 `providerRow()` 与 `Config` 两项导出，组合根不再有兜底常量。
2. **组合入口**：`apply` 由 `config ?? ConfigSchema(defaultConfig)` 改为 `config ?? ConfigSchema({})`——实测 `ConfigSchema({})` 与旧形态逐字段等价：`providers` 五行由 schema 补齐（5 / 5 / `{rolling}` / quota 20-10-10）、`route` 为空列表 + 空映射、`refreshMs` 300000、`configProviders` 仍为 `undefined`（迁移闸门不被误关）。
3. **`parse` 口径差异**：票面/design 写 `ConfigSchema.parse(config ?? {})`，但本包 schema 来自 `@deepseek-ai/schemastery` 3.18.4，schema 是**可调用对象**、**没有 `.parse` 方法**（`node` 实测 `typeof schema.parse === 'undefined'`，直接调用会抛 `TypeError: outer.parse is not a function`）。故按可调用形态落成 `ConfigSchema({})`，与同 spec 兄弟票 7.3（`dsh-figma-mcp` 已落 `ConfigSchema({})`）同形；语义与票面等值，未给 schema 加包装（越界）。
4. **删 `defaultConfig` 的连带**：测试里对它的引用分两类收敛——(a)「默认值应是什么」的断言改看 schema 缺省（`plain({})` / `ConfigSchema({})`），比手写常量更有判定力（`schemaDefaults()` 走原始输出，能看穿未知键是否被透传）；(b)「构造一份完整值面配置」的基座改用值面真源 `CONFIG_DEFAULTS`（迁移面需保持 `configProviders` 不预填，故 `{ providers }` / `snapshot()` 里不展开该键）。两处都不新增默认值字面量。
5. **新增用例（需求 7.1 / 7.2 / 7.3）**：
   - `apply(ctx)` 不传 config：工具注册恰为 `['session_usage','cost_route_pick']`；`/state` 200、`refreshMs` 300000、五家 `cardConfig` 为 5 / 5 / `rolling`、`instances = []`、整轮零 `fetch`；
   - 源码扫描：`src/index.ts` 不含 `defaultConfig`、`ConfigSchema(defaultConfig)` 零命中、含 `ConfigSchema(config ?? {})`。

## 受影响用例（逐条）

- `tests/behaviors/scaffold.spec.ts`
  - 改写：「defaultConfig is exported」→「defaultConfig 不再导出（默认值只由 schema 的 `.default(...)` 承载）」，断言 `'defaultConfig' in mod === false`。
- `tests/behaviors/apply.spec.ts`（新增 2 条）
  - 新增「T7 · 未传 config 时：工具注册 / 读数 / 配置页默认取值与传默认值一致」。
  - 新增「T7 · 源码不再套用 defaultConfig：`ConfigSchema(defaultConfig)` 零命中」。
- `tests/behaviors/config.spec.ts`
  - 新增测试内助手 `defaults()`（= `plain({})`）与 `schemaDefaults()`（= `ConfigSchema({})` 原始输出）。
  - C1「provider 行无 enabled / forceInCarousel」「providers 恰好五家」改看 `schemaDefaults()`（原始输出，保留「未声明键不被透传」的判定力；若走值面投影会因逐键重建而变恒真）；「refreshMs defaults to 300000」改看 `defaults().refreshMs`。
  - C2 校验基座 `base()` 由 `{...defaultConfig}` 改为 `{}`（schema 自行补默认，校验语义不变）。
  - C5「apiKey 缺失仍解析通过」入参改 `{}`。
  - C7「带已裁剪键仍可解析」只给单行 + `priceOverrides`（其余键由 schema 补默认），断言取值不变。
  - C10 `parseRow()` 改为「只给 deepseek 一行」，缺键由 schema 补；「`defaultConfig.providers.*` 同步带默认值」与同条 quota 断言改为「schema 缺省 → 值面投影后五家行同步带默认值」（取值仍是 5 / 5 / `{rolling}` / 20-10-10 与 `DEFAULT_QUOTA_CONFIG`）。
  - C11「schema 不带 `configProviders` 默认值」改断言 `'configProviders' in ConfigSchema({}) === false`；「无实例时投影为空数组」入参改 `{}`。
- `tests/behaviors/route-model.spec.ts`
  - 「值面默认常量与组合入口默认值同形」→「值面默认常量与 schema 默认同形」：新增 `ConfigSchema({}).route` 断言，`CONFIG_DEFAULTS.route` 一侧不变。
- `tests/behaviors/config-providers-migration.spec.ts`
  - 旧行基座 `defaultConfig.providers[id]` → `CONFIG_DEFAULTS.providers[id]`；`refreshMs` 同理。
  - 5 处 `plain({ ...defaultConfig, providers/configProviders: … })` 删去基座展开（schema 补默认，语义等价）。
  - 「无旧配置痕迹」用例入参由「显式默认行」改为 `{}`（默认值唯一来源即 schema）。
- `tests/behaviors/config-providers-migration-matrix.spec.ts`
  - 同上：导入改 `CONFIG_DEFAULTS`、`legacyProviders()` / `snapshot()` / 「全默认行」分支换真源。
  - 「已持久化 / 未持久化」两分支的 `loaded` 改为 `{ providers, configProviders: [] }` / `{ providers }`（不展开基座）。
- `tests/behaviors/balance/balance.spec.ts`
  - `schedulerConfig()` 与 `fiveChannelConfig()` 的基座由 `defaultConfig` 换 `CONFIG_DEFAULTS`；调度器判 `hasInstances = (configProviders ?? []).length > 0`，`[]` 与原 `undefined` 都是「无实例」，行为不变。
- `tests/behaviors/scheduler.spec.ts`、`tests/behaviors/cache.spec.ts`
  - 仅注释措辞，无断言变化。

净计数：删除 0 条、新增 2 条 → 全包 82 文件 / 2065 → **2067** 用例（文件数不变）。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `grep 'ConfigSchema(defaultConfig)' packages/dsh-cost-panel/src`（实际取递归形式 `grep -rn`） | **0 命中**，`RC=1` | `task-back/logs/impl-7.2-accept.log` |
| `grep -rn 'defaultConfig' packages/dsh-cost-panel/src` | **0 命中**，`RC=1`（注释也一并清掉） | 同上 |
| `pnpm -C packages/dsh-cost-panel test` | **RC=0**，`Test Files 82 passed (82)`、`Tests 2067 passed (2067)`（基线 82 / 2065，净 +2） | `task-back/logs/impl-7.2-test.log` |
| `pnpm -C packages/dsh-cost-panel typecheck` | **RC=0**（`tsc --noEmit` 无输出；tsconfig 含 `tests/**`） | 同上 |
| `oxfmt --check`（14 个改动文件） | **RC=0**，`All matched files use the correct format.` | `task-back/logs/impl-7.2-fmt-lint.log` |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings`（同 14 文件） | **RC=0**，0 error / 0 warning | 同上 |
| `grep -n '^export ' packages/dsh-cost-panel/src/behaviors/config.ts` | 只剩 `providerRow` 与 `Config` | `task-back/logs/impl-7.2-accept.log` |

证据新鲜度：`impl-7.2-test.log` 是最后一次代码改动（`config.spec.ts` 加 `schemaDefaults()`）之后重跑的读数；`impl-7.2-fmt-lint.log` 与 `impl-7.2-accept.log` 同样取自终态，之后未再改代码。

## 边界与疑点

1. **边界**：只动 `packages/dsh-cost-panel/{src,tests}` 与 spec `task-back/**`；未动 `src/routes/state.ts`（7.4）；未动 `tasks.md`；未 `git add` / `git commit`；未碰其它包。工作区里 `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` 与 `packages/dsh-figma-mcp/**` 有**开工前既存**的未提交改动（其它并行任务的面），本票未触碰。
2. **票面 `.parse` 形态（需评审确认）**：schemastery 3.18.4 无 `.parse`，本票取 `ConfigSchema({})`（兄弟票 7.3 同形）。若评审坚持逐字 `.parse`，需另加包装层，越出本票边界，不建议。
3. **`lib/` 旧产物**：`packages/dsh-cost-panel/lib/index.js`（15:40 构建）里仍有 6 处 `defaultConfig`。它是构建产物、不在本票 `src/tests` 边界内，本次未重建；验收 grep 按票面只查 `src`（0 命中），重新构建后自然消失。
4. **规则面残余（不在本票边界）**：`docs/standards/1-host-配置与设置.md` 的 `R-1-HS-CFG-1` / `R-1-HS-CFG-5` 条文仍把 `defaultConfig` 列为 `behaviors/config.ts` 的落点与违规示例；门禁 `scripts/check-repo.mjs` 的 CFG-5 子项二只在「当值取用」时报，删掉导出后本包更干净而非转红。条款文字与判据收口属规则面，本 spec 未派承接票，留集成方裁。
5. **`configProviders` 注释顺手修正**：`shared/types.ts` 原文写「schema 侧 `.default([])` 与之对齐」，与实况（该键刻意无默认、`meta.default = undefined`）不符；本票改为实际口径，属同一票内的就近纠错，未改任何行为。
