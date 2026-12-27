STATUS: DONE
TASK: 4.2
RC: 2
EVIDENCE: task-back/impl-4.2.md

## 变更摘要

- `packages/dsh-cost-panel/src/shared/config.ts` 唯一源码改动（`+28/−5`），按 design `#### ConfigProjection`：
  - 新增导出 `DomainConfigSnapshot { readonly configProviders?: ConfigProviderInstance[]; readonly route?: RouteConfig }`——本层用本地结构类型镜像领域状态，`shared/**` 不 import `behaviors/**`（依赖方向）。
  - `readConfigValues(config, domain?)` 加可选第二参：`projected = domain === undefined ? config.configProviders : domain.configProviders`。领域就绪时快照字段优先；快照字段缺失（`undefined`）原样传下去 → `migrateLegacyProviders({ …, configProviders: undefined })`，仍从 `providers` 行生成迁移实例且**不读**插件配置里的旧实例键；快照 `[]` 原样返回，空态不复活。实例投影/归一完全复用既有 `migrateLegacyProviders` 的 `existing` 分支（`projectInstance` 白名单 + `normalizeChannelId`），未复制白名单、未改该函数语义与导出。
  - `route`：无快照保持原有 `config.route` 透传；快照字段存在 → 新增私有 `cloneRouteConfig()`（`entries` 逐项浅拷贝——条目字段全是标量；`limitModeByInstance` 新建），保留条目顺序与孤儿限制模式键，外层与两个容器、条目对象全部与快照隔离；快照字段缺失 → 复用既有 `routeDefaults()` 给 `{ entries: [], limitModeByInstance: {} }` 独立副本，不与深冻结的 `ROUTE_CONFIG_DEFAULTS` 共享容器。
  - `providers` 与 `refreshMs` 仍从插件配置 volatile 现读（未动）；`CONFIG_DEFAULTS` / `migrateLegacyProviders` / `limitModeOf` 未改；无新增 IO。
- 调用面零改动：第二参可选，生产侧 2 处（`src/index.ts:114`、`src/behaviors/storage-migration.ts:106`）与测试内 3 个 `plain()` 辅助函数按一参调用原样编译——一参即回落路径，等于 5.1 接线前的现行为。
- TDD：临时用例 `tests/behaviors/tmp-impl-4-2.spec.ts` 先 RED（`4 failed | 3 passed`）后 GREEN（`7 passed`），验证后已删除；正式投影矩阵归 4.3，未改任何既有测试文件。

## 证据明细

- 临时用例（RED→GREEN）：RED `RC=1`、`Tests 4 failed | 3 passed (7)`；GREEN `RC=0`、`Tests 7 passed (7)`。RED 的四例正是本任务新契约：快照实例数组优先（含白名单投影/通道归一/顺序）、快照空数组不复活、字段缺失走 `providers` 行迁移且不读旧键、路由深拷贝（孤儿键/顺序/引用隔离）。另外三例（无快照回落、路由缺失独立副本且不撞冻结默认值、`providers`/`refreshMs` 现读）在旧实现下即通过——它们守护「不得回归」的既有行为。
- 包级门禁（全文与退出码见 `task-back/impl-4.2.log`；红项均为 4.1 遗留的已知中间态，按 `docs/规范维护.md` §6.4 由后续任务承接）：
  - `pnpm -C packages/dsh-cost-panel typecheck` `RC=2`：39 条 TS 错误，其中 `src/shared/config.ts` **0 条**；分布为 `src/index.ts` 3 条（→ 5.1）、`tests/**` 36 条（→ 4.3）。
  - `pnpm -C packages/dsh-cost-panel test` `RC=1`：6 文件 / 27 例失败、1946 例通过（88 文件 / 1973 例）；失败集合与基线逐文件一致（diff 为空，与 `task-back/impl-4.1.md` 同一份清单：`config-write` / `instances-integration` / `channel-members-e2e` / `three-face-consistency` / `delete-chain` / `add-instance-chain`）。
  - `pnpm -C packages/dsh-cost-panel build` `RC=2`：3 条错误全部在 `src/index.ts`（写面装配 → 5.1）。
  - `node scripts/check-repo.mjs` `RC=0`（扫描 25 段 / 9 包）。
  - `pnpm fmt:check` `RC=0`（770 文件；`config.ts` 已过 `oxfmt`）。
- 工作树：仅 `M packages/dsh-cost-panel/src/shared/config.ts`（`+28/−5`）；`task-back/` 产物不进 git；无临时文件残留。

### CONCERNS

- 临时用例按票面授权用后即删，故 RED/GREEN 证据只在本日志；4.3 须按 tasks.md 第 102–105 行补齐投影矩阵，本任务的 7 条断言就是矩阵雏形，可直接改写成正式用例（尤其「快照实例字段缺失时不读插件旧键」「快照 `[]` 不复活」「默认路由副本不与 `ROUTE_CONFIG_DEFAULTS` 共享容器」三条是本任务的结构性契约）。
- `route` 的无快照路径仍是 `config.route` 原样透传（不拷贝）——design 明确要求此处「保持现有行为」，故「改返回值不污染」只在领域快照路径成立。若 4.3 想给回落路径也加引用隔离断言，需先裁决（当前 design 未要求，实现会改动既有行为）。
- 快照实例投影复用 `migrateLegacyProviders` 的 `existing` 分支，故领域快照数组里的重复 `id` 不会被去重或拒收——design 未规定该语义（写入侧 zod 也不判唯一），本任务不擅自加；如需「领域实例 id 唯一」应在写入校验或读取归一面另立任务。
- 包级三命令仍红，非本任务可修：`src/index.ts` 的写面装配由 5.1 改传 `store`，`tests/**` 夹具由 4.3 改。派发 4.3/5.1 时请带上上述精确文件清单，避免误判为回归。
