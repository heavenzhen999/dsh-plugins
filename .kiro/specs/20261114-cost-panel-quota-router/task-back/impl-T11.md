---
STATUS: DONE
TASK: T11
RC: 0
EVIDENCE: task-back/impl-T11.log
---

## 变更摘要

1. 结论值对象定为**四字段**：`tier` / `entriesEmpty` / `recommended?` / `skipped`；删掉自补的 `evaluatedAt`（判定链不读时钟，需求 8 也无新鲜度要求）。
2. `shared/config.ts` 的**读侧归一全部移除**（`readRouteConfig` / `routeEntryOf` / `routeWindowOf` / `isUsableEntry`）：window 回落、悬空条目剔除、未知限制模式回落三条归一归票 2.2 的 `behaviors/route-config`，本票只保留 `limitModeOf()`（缺键 = 阈值档）与值面默认 `routeDefaults()`；`readConfigValues()` 对 `route` 原样透传。
3. **补路由配置 schema**（`behaviors/config.ts`）：`routeEntrySchema`（三键必填 + 可选 `reasoningEffort` + `window` 默认 `both`）、`limitModeDictSchema`（`z.dict` 两档）、`routeSchema`（条目数组默认空 + 映射默认空），并在 `Config` 与 `defaultConfig` 挂上；空配置 `Config({})` 读出即「空列表 + 空映射」，`limitModeOf` 读作 `threshold`。
4. 键集守护改为**类型级互斥**：`ExactKeys`（`keyof` 双向覆盖）+ `ExactMembers`（字符串字面量联合双向覆盖），对 `RouteVerdict` / `RouteEntry` / `RouteEntryVerdict` / `RouteRecommendation` / `ModelCandidate` 与三张成员表各一条 `AssertTrue`；删掉「多一个即红」的不成立声称与三处对象字面量 `Object.keys` 快照。
5. `ROUTE_CONFIG_DEFAULTS` **深冻结**（两层容器都冻结，经 `frozenRouteConfig()` 建），并加「改不污染 `CONFIG_DEFAULTS.route`」用例；`routeDefaults()` 注释与冻结现状对齐。
6. 订正两处注释漂移：`shared/config.ts` 顶部的「三处消费面」改为「消费面 + route 指向 `ROUTE_CONFIG_DEFAULTS`」，并写明 schema 不在本文件（`R-1-HS-CFG-1`）；`types.ts` / `behaviors/config.ts` 的 `route` 键注释改为「schema 带默认」的现状。
7. 同步 `tests/behaviors/scaffold.spec.ts` 的顶层 schema 键集断言（新增 `route` 后必红，属连带改动）。

## 证据明细

- RED（整改轮，测试先落盘再改实现）：`typecheck` → `TC_RC=2`，6 条 TS 报错（`evaluatedAt` 缺失 ×2 + 类型级互斥 `Type 'false' does not satisfy 'true'` ×4）；单文件 → `TEST_RC=1`，`Tests 6 failed | 18 passed (24)`，失败含「空配置经 schema 默认化」「非法时段 / 非法限制模式被拒」「条目缺必填键被拒」「常量深冻结」。时间戳 16:53:35 / 16:53:38 为当时实时写入，见 `task-back/impl-T11.log` 首段。
- 突变检验（证明类型级守护真生效）：给 `RouteVerdict` 补回 `evaluatedAt` → `MUTATE_TC_RC=2`（`TS2741` ×2 + `ExactKeys` 报 `false`）；改回 → `RESTORE_TC_RC=0`。同一日志。
- GREEN：`typecheck` `RC=0`；`vitest run --maxWorkers=1` `RC=0`，`Test Files 62 passed`、`Tests 1412 passed`；本票单文件 `Tests 24 passed`（新增 6 例：schema 默认化、条目缺省 window、非法值拒绝、缺必填键拒绝、默认常量同形、冻结与不污染）。
- 声明产出：`tsc -p tsconfig.build.json --noEmit` `RC=0`。
- 门禁：`oxlint --deny-warnings` `RC=0`；`oxfmt --check` `RC=0`；`check-repo` `RC=0`；`check-standards` `RC=0`。
- 冻结有效性实测：`Config({})` 后 `Object.isFrozen(route/entries/map)` 均 `false`（schema 克隆默认值，不共享单例），两次解析互不影响；常量本身 `Object.isFrozen` 全 `true`，就地 `push` / 赋值抛 `TypeError`（用例钉住）。
- 文件面：`M src/behaviors/config.ts`、`M src/shared/config.ts`、`M src/shared/types.ts`、`M tests/behaviors/scaffold.spec.ts`、`?? src/shared/route.ts`、`?? tests/shared/route.spec.ts`；未提交、未改 `tasks.md` / `design.md`。
