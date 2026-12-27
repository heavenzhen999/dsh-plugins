---
STATUS: APPROVED
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.md
---

## 变更摘要

- 独立核 `git diff`：唯一改动 `packages/dsh-cost-panel/src/shared/config.ts`（+28/−5），落在 `_Boundary_: ConfigProjection` 内，未溢到 `index.ts`、`behaviors/**`、`tests/**`、文档。
- 签名与 design `#### ConfigProjection` 的 Service Interface 逐字一致：`DomainConfigSnapshot { readonly configProviders?; readonly route? }`、`readConfigValues(config, domain?)`；`ConfigValues` 形状未变。
- 三条新契约自建探针实测成立：快照优先（白名单/归一/顺序/`[]` 不复活）、字段缺失走旧 `providers` 行迁移且不读插件旧键、路由深拷贝与独立默认副本（改返回值不污染快照、不撞冻结默认值）。
- 独立 RED 重建：把 `config.ts` 换回 `HEAD` 版跑同一组探针 → 5/6 失败、仅「无快照回落」例通过（该例正是不变量），证明断言可判别、旧实现对第二参视而不见。
- 机械门禁复现实现者数字：`typecheck` RC=2（`shared/config.ts` 0 错）、`test` RC=1（6 文件/27 例，与 4.1 基线同集合）、`build` RC=2（3 错全在 `index.ts`）、`check-repo`/`fmt:check` RC=0；红点全部归 4.1 遗留写面夹具（→4.3）与组合根装配（→5.1）。
- 未改 `CONFIG_DEFAULTS` / `migrateLegacyProviders` / `limitModeOf`，未复制白名单，`shared` 未 import `behaviors`，无新增 IO 与依赖。

## 证据明细

### 1. 边界与改动面（本机实测 2026-12-18）

```
$ git diff --numstat
28	5	packages/dsh-cost-panel/src/shared/config.ts
$ git status --porcelain
 M packages/dsh-cost-panel/src/shared/config.ts
?? .kiro/specs/20261216-cost-panel-storage-domain/task-back/impl-4.2.md
```

删除项：`readConfigValues` 单参签名与 `route: config.route` 直出（domain 路径改为分派）；新增 `cloneRouteConfig()`（私有）与 `DomainConfigSnapshot`（导出）。三处 diff hunk 之外无改动：`CONFIG_DEFAULTS`、`routeDefaults`、`migrateLegacyProviders`、`projectInstance`、`hasLegacyWrite`、`limitModeOf` 逐字未动。

### 2. design 一致性逐条对表

| design 条款 | 实测 |
| --- | --- |
| `DomainConfigSnapshot` 字段与可选性 | `src/shared/config.ts:214-217` 逐字一致（`readonly`；两字段可选） |
| `domain === undefined` 保持旧行为 | `projected = config.configProviders`；`route = config.route` 原样透传（同一引用）；`providers`/`refreshMs` 仍 volatile 现读（`readProviderRow` 循环未动） |
| 快照 `configProviders` 存在 → 白名单投影 + 归一 + 顺序 + `[]` | `domain.configProviders` 交给 `migrateLegacyProviders` 的 `existing` 分支 → `existing.map(projectInstance)`；未另写白名单，未改该函数 |
| 快照字段缺失 → 旧 `providers` 行迁移且不读旧键 | `configProviders: undefined` 传入 → `hasLegacyWrite`/`legacyThresholdsOf` 迁移；`config.configProviders` 在该路径完全未被读取 |
| 快照 `route` 存在 → 独立深拷贝、保留孤儿键与顺序 | `cloneRouteConfig`：`entries.map((e) => ({ ...e }))` + `{ ...limitModeByInstance }`；`shared/route.ts:56-67` 的 `RouteEntry` 字段全为标量，逐项浅拷贝即完整隔离 |
| 快照 `route` 缺失 → 独立默认路由副本 | 复用 `routeDefaults()`：`{ ...ROUTE_CONFIG_DEFAULTS, entries: [], limitModeByInstance: {} }`，两个容器均新建，不与深冻结单例共享 |
| 不引入 IO / 不改既有导出语义 | 无新增 import、无 IO；`CONFIG_DEFAULTS`、`migrateLegacyProviders`、`limitModeOf` 导出与实现未动 |

### 3. 独立行为探针（临时用例，已删除）

自写 6 例探针（不经实现者的 `tmp-impl-4-2.spec.ts`），以 `pnpm exec vitest run … --maxWorkers=1` 执行：

| 断言 | 结果 |
| --- | --- |
| 快照实例数组优先：白名单投影（五键）、`deepseek → deepseek-official` 归一、顺序 `['b','a']`、忽略插件旧实例键 | PASS |
| 快照 `[]` 不复活：即使旧 `providers` 行有 `apiKey` 旧写入痕迹，输出仍为 `[]` | PASS |
| 快照字段缺失：仅从旧行生成 `legacy-deepseek`，插件旧实例键（`openrouter`）未被读取 | PASS |
| 快照路由深拷贝：孤儿键 `ghost`、条目顺序 `['e1','e2']` 保留；改返回值的 `entries`/`limitModeByInstance` 不影响快照 | PASS |
| 快照路由缺失：`{ entries: [], limitModeByInstance: {} }`，`push` 不抛错，`ROUTE_CONFIG_DEFAULTS` / `CONFIG_DEFAULTS.route` 保持空 | PASS |
| 无快照回落：`route` 与 `config.route` 同一引用、`configProviders` 取自插件配置 | PASS |

结果：`Tests 6 passed (6)`，RC=0。探针已删除，`git status` 复归为仅 `config.ts` + 回执 md。

**RED 重建（判据 11「破坏实现后测试是否失败」）**：将 `config.ts` 临时换回 `HEAD` 版跑同一探针 → `Tests 5 failed | 1 passed (6)`，失败恰为新契约五例，通过者为「无快照回落」不变量；随后回填实现版，`sha256` 前后一致（`RESTORED=yes`）。

**新鲜度**：`impl-4.2.log` mtime `02:57:12` 晚于 `config.ts` `02:55:45`，证据产生于最后一次代码改动之后。

### 4. 机械检查（本机实测，2026-12-18）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | RC=2，39 条 TS 错误；`src/shared/config.ts` **0 条**；`src/index.ts` 3 条（→5.1）；`tests/**` 36 条（config-write 14、three-face 4、recovery 4、delete-chain 4、add-instance-chain 4、instances-integration 3、channel-members-e2e 3 → 4.3） |
| test | `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` | RC=1；`Test Files 6 failed | 82 passed (88)`、`Tests 27 failed | 1946 passed (1973)`；失败集合与 4.1 基线逐文件相同，全部为仍按 `configEditor`/`entry` 装配写面的夹具 |
| build | `pnpm -C packages/dsh-cost-panel build` | RC=2，3 条错误全部 `src/index.ts`（写面装配 → 5.1） |
| repo | `node scripts/check-repo.mjs` | RC=0（25 段 / 9 包） |
| format | `pnpm fmt:check` | RC=0（770 文件） |
| 占位标记 | `rg -n 'TBD|TODO|FIXME|HACK|XXX'`（改动文件） | CLEAN |
| 密钥 | 改动文件无凭据字面量（仅 `apiKey` 透传字段名） | CLEAN |
| 投影相关既有套件 | `config.spec.ts`、`config-providers-migration{,-matrix}.spec.ts` | 全部通过（与探针同轮 79 passed） |

中间态归因核验：红面不含任何投影断言；承载 `readConfigValues` 回落路径的既有 `config.spec.ts` / 迁移矩阵套件全绿，说明本任务未回归旧行为。

### 5. requirements 覆盖（1.1, 1.2, 1.3, 4.3, 4.4, 4.6）

- 1.1 / 1.2：领域就绪时实例与路由读值只取快照，`config.configProviders` / `config.route` 在该路径不被读取 → 读侧不再有旧真源。
- 1.3：本任务只改读投影，未新增写回配置的路径（写面已于 4.1 移除 `configEditor`）。
- 4.3：路由空条目、悬挂引用与限制模式缺省的归一/剔除仍在 `behaviors/route-config.ts`，本层不归一（注释与代码一致）。
- 4.4：旧 `providers` 行仍现读、只读兼容；领域无已持久化实例（字段缺失）时仍从旧行生成迁移实例，`[]` 存在时不再迁移 → 区分成立。
- 4.6：本任务提供 5.1 需要的单一投影点（快照优先 / 回落），调度器与路由读取共用该返回值。

### 6. Findings

1. **[Suggestion] 回落路径 `route` 仍为同一引用透传，与领域路径的深拷贝不对称**。design 明确要求「保持现有行为」，故不构成缺陷；但 4.3 若想给回落路径加引用隔离断言会与 design 冲突，需先改设计。风险面：`behaviors/config.ts:118` 的 schema 默认路由对象是 `.default({...})` 的共享字面量，回落路径把该对象直接交给消费方，历史行为如此，不在本任务范围。
2. **[FYI] 快照实例 id 不判唯一**：`migrateLegacyProviders` 的 `existing` 分支只做白名单投影，重复 id 原样保留。design 未规定唯一性（写入侧 zod 也未判），本任务不擅自加，属读取归一面/写入校验的后续裁决点。
3. **[FYI] 本任务无入版测试**：投影正式矩阵归 4.3（tasks.md 第 102–105 行已列），临时用例按票面授权删除；本次评审以自建探针 + RED 重建独立补齐证据，不视为缺口。
4. **[FYI] `impl-4.2.md` 首段四行未用 `---` 包裹**（与 4.1 同），不影响判读。

### 7. 结论

实现真实、完整、在边界内：接口与 design 逐字一致，快照优先/回落/深拷贝三项契约经独立探针与 RED 重建双重验证成立；机械红点全部可归因 4.3（夹具）与 5.1（组合根），本任务边界内零缺陷。`APPROVED`。
