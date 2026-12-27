---
STATUS: DONE
TASK: T11
RC: 0
EVIDENCE: task-back/impl-T11.log
---

## 变更摘要

VERDICT=REJECTED。实测凭据：`typecheck` RC=0；全量套件 62 files / 1406 passed RC=0；`check:repo` RC=0；边界内（4 文件，无越界）；RED 证据可信（`Cannot find module '../../src/shared/route.ts'` + 突变 3 failed）；`route` 未入 schema 的透传承诺经实测成立（`Config(raw)` 输出键含 `route` 且值原样，`createConfigProvidersWriter` 的 `{...current}` 不丢该键），故两条 CONCERNS 中「读不回 / 写路径丢弃」的担忧不成立。驳回理由集中在：归一分支零用例、第五字段无 spec 依据即固化为契约、五字段守护声称不成立、读侧归一与票 2.2 的 `route-config` 同名同职责重叠。

## 证据明细

### 机械检查实测

- `pnpm -C packages/dsh-cost-panel typecheck` → RC=0。
- `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1` → RC=0，`Test Files 62 passed`、`Tests 1406 passed`。
- `node scripts/check-repo.mjs` → RC=0（18 段 / 9 包）。
- `TBD|TODO|FIXME|HACK|XXX` 于 4 个改动文件：0 命中。
- 凭据模式（`apiKey` / `token` / `Bearer`）于 `src/shared/route.ts`、`tests/shared/route.spec.ts`：0 命中（`shared/config.ts` 的命中全是既有 `providers` 行迁移代码与注释，非本票新增）。
- `git status --porcelain -uall`：`M src/shared/config.ts`、`M src/shared/types.ts`、`?? src/shared/route.ts`、`?? tests/shared/route.spec.ts`、`?? task-back/impl-T11.md`（+ 两个 `.log`）。与 `_Boundary: shared/route, shared/config, shared/types` 一致，测试与回执属任务自带，无越界。
- `route` 键透传实测（`node --experimental-strip-types` 直接 import `behaviors/config.ts` 的 `Config`）：`Config({providers:{},configProviders:[…],route:{…},refreshMs})` 输出键 `configProviders,providers,refreshMs,route`，`route` 值逐字保留；空配置输出键 `providers,refreshMs`（无 `route`）。CONCERN 2 的「读回」部分成立。

### FINDINGS

1. **Critical（验证无效）· 归一分支零用例**。`readRouteConfig()` 的三个回落分支（`src/shared/config.ts` 的 `routeWindowOf` L392-394、`isUsableEntry` L378-388、`limitModeByInstance` 的 `mode === 'unavailable'` 分流 L431-437）**没有任何用例**。`tests/shared/route.spec.ts` 的 `readRouteConfig` 四例只覆盖：`{}` 空配置、合法配置逐项读出、独立副本、`ROUTE_CONFIG_DEFAULTS` 常量。把 `routeWindowOf` 改成恒返回 `'peak'`、删掉 `isUsableEntry` 对 `instanceId` 的检查、或把 `mode === 'unavailable'` 改成恒真，全量 1406 例仍绿——这三个分支恰是需求 2.1 / 3.1 的可观察行为，也是 2.2 的归一基线。突变检验只做了 `DEFAULT_LIMIT_MODE` 一例。

2. **Critical（spec 合规）· 第五字段 `evaluatedAt` 无依据即固化为契约**。任务原文与 `tasks.md:7` 写「结论五字段」，但 `design.md:464-476` 的 `### Logical Data Model` 只列四行（`tier` / `entriesEmpty` / `recommended?` / `skipped`），`design.md:409-413` 的 `cost_route_pick` API 契约也明写四项；全仓 `design.md` 检索 `evaluatedAt` 零命中。实现者自选 `evaluatedAt` 并在 `route.ts:159-177` 注释里赋予「供界面判断结论是否比余额视图更新」的语义——需求 8.3 的刷新一致性由「单请求内重算」保证，不需要时间戳，且 `design.md:300` 明令判定链「不读时钟」，该字段必然由 `route-store` 侧注入，把一个时钟量塞进了本应无时钟的结论值对象。这不是实现者的隐瞒（CONCERNS 已报），但用测试把它钉成「五字段键集」后，3.4 的工具出参白名单与 4.3 的白名单用例都会围绕它展开，返工面大。按 `kiro-review`「spec 含糊在正确性关键处必须上报而非糊过去」，此点必须在 spec 侧裁决后重落。

3. **Important · 「多一个即红」的守护声称不成立**。`tests/shared/route.spec.ts:8-9` 注释声称「工作台白名单与端点出参都以这一组为准，多一个即红」，但实现手段是 `expect(Object.keys(verdict).sort()).toEqual([...])`——对象字面量的键集快照。给 `RouteVerdict` 加一个可选第六字段，所有字面量仍通过类型检查、键集断言仍为五键、用例全绿。真正的「不多不少」守护需要类型级断言（如 `Exclude<keyof RouteVerdict, VerdictKey[number]> extends never` 加反向覆盖）。同类弱断言还出现在 `RouteEntry`（L121/L124）、`RouteEntryVerdict`（L162）、`RouteRecommendation`（L165）、`ModelCandidate`（L212）。

4. **Important · 读侧归一与票 2.2 的 `route-config` 同名同职责**。`design.md:357-362` 的 `route-config` Service Interface 声明了 `export function readRouteConfig(instances: readonly RouteInstanceView[]): RouteConfig`，`design.md:350-352` 把「非法 `window` → `both`、未知 `LimitMode` → `threshold`、悬空剔除」的归一职责明确归给 `behaviors/route-config`（tasks 2.2 同文，`_Boundary: behaviors/route-config`）。本票已在 `src/shared/config.ts` 落地同名 `readRouteConfig(raw)` 并实现了 window 回落与未知 `LimitMode` 回落两条归一，等于把 2.2 的归一职责先占了位、且与 design 声明的同名函数签名不同。后果：2.2 的实现者要么复用（缺实例剔除，需另加一层），要么再造一个同名归一器，形成两份口径。1.1 的 `_Boundary` 未包含归一职责，任务原文也只要求「追加路由配置（默认空列表 + 空映射）」。

5. **Important · design 要求的 schema 被整体省略且未在 spec 留痕**。`design.md:117`（Directory Structure）、`design.md:167`（Modified Files）都写「`src/shared/config.ts` 加路由配置 schema（条目数组 + 限制模式映射），默认空列表 + 默认 `threshold`」。本票一个 schema 也没加（`behaviors/config.ts` 与 `shared/config.ts` 均无 `route` schema 声明），理由是 schemastery 未声明键透传（实测成立）。方向可接受，但依据只落在代码注释与 `impl-T11.md` 的 CONCERNS 里，`design.md` 的 File Structure Plan 与 Modified Files 仍是旧措辞，`### Revalidation Triggers` 的「路由配置的持久化位置或 schema 默认值变化」也随之失去落点。且 `shared/config.ts:14-16` 的模块注释仍称「默认值……三处消费面（设置卡 / schema 的 `.default(...)` / `defaultConfig`）一律指向 `CONFIG_DEFAULTS`」——`route` 是第四类（只有值面有、schema 与 `defaultConfig` 都无），注释与实现已漂移。

6. **Suggestion · 可变全局常量**。`ROUTE_CONFIG_DEFAULTS`（`route.ts:139`）是可变对象且被导出；`routeDefaults()` 用 spread + 新建两键规避共享引用，但没有 `Object.freeze` 或 `as const` 防线。当前无原地改用法，1.1 的测试也未钉「改 `ROUTE_CONFIG_DEFAULTS` 后是否污染 `CONFIG_DEFAULTS.route`」（现有第 4 例只测「改读出结果不污染入参」）。

7. **FYI · RED 证据可信但日志非实时落盘**。`task-back/impl-T11-red.log`（mtime 16:27:44）晚于 `src/shared/route.ts`（16:27:10）创建，说明 RED 段与突变段是事后合并写入；`tests/shared` 目录 mtime 16:24 与「先写测试」一致，RED 文本（`Cannot find module '../../src/shared/route.ts'` + `Tests no tests`）是缺文件时的真实特征，突变段 `3 failed | 15 passed` 证明测试能反向失败。结论：RED 成立，仅记录日志落地时机不规范。

### 与实现者 CONCERNS 的核对

- CONCERN「`evaluatedAt` 只四行」：**部分成立**——design 确实只列四行，但这正是必须回 spec 裁决的点，而不是可以自行补一个字段并钉死（见 FINDING 2）。
- CONCERN「`route` 未写 schema」：**读回与写路径丢失的担忧不成立**——`Config(raw)` 透传实测通过，`createConfigProvidersWriter` 的 `{...current}` 保留其它键（`src/routes/shared/config-write.ts:107-110`），故 3.1 的端点写入不会被丢。**但**该选择未回写 `design.md`（见 FINDING 5），且未加 schema 意味着 `route` 形状不受校验、默认值真源分裂为「值面常量 + 读侧形参」。

### REMEDIATION

1. 在 `tests/shared/route.spec.ts` 补三条归一分支用例并落盘突变验证：① `window: 'bogus'` → 读出 `both`；② 缺 `id` / `instanceId` / `model` 任一（三种各一例）的条目被剔除；③ `limitModeByInstance` 里未知值（如 `'x'`）→ 读出 `threshold` 且**键保留**。突变验证至少三处（`routeWindowOf` 恒返回 `'peak'`；`isUsableEntry` 去掉 `instanceId` 检查；`mode === 'unavailable'` 改恒真），每处用例必须红，日志追加到 `task-back/impl-T11.log`。
2. 第五字段回 spec 裁决后再落类型：要么在 `design.md` 的 `### Logical Data Model` 与 `cost_route_pick` 的 API 契约补第五字段（含需求依据与产生方），要么把 `tasks.md:7/57/97` 的「五字段」改四字段并从 `RouteVerdict` 删除 `evaluatedAt`。裁决前不得把该字段写进 3.4 的出参白名单，`route.ts` 该字段处加一句「待 spec 裁决」的显式标记（不得留在最终交付里）。
3. 把五字段/键集守护换成类型级断言（`keyof` 互斥检查），或删除 `route.spec.ts:8-9` 里「多一个即红」的过度声称；两者择一，但不留不成立的注释。
4. 归一职责对齐 design：在 `design.md` 的 `## Components and Interfaces`（`route-config` 的 Dependencies 与 Service Interface）登记 `shared/config.ts` 的读侧归一是否属 2.2 的 P0 依赖；若登记，为 2.2 的函数改名（避免两个 `readRouteConfig`），并把「缺 id 条目剔除」与「缺实例条目剔除」的分层写清；若不登记，把 `shared/config.ts` 里的归一一律收归 `behaviors/route-config`，本票只留「空配置给默认值」。
5. 把「`route` 不入 schema、由读侧归一兜底」回写 `design.md` 的 `File Structure Plan` / `Modified Files` / `### Revalidation Triggers`（替换「加路由配置 schema」的旧措辞），并订正 `shared/config.ts:14-16` 的「三处消费面」注释。
