STATUS: DONE
TASK: 2.4
RC: 0
EVIDENCE: task-back/impl-2.4.md

## 变更摘要

- `packages/dsh-cost-panel/tests/behaviors/storage-domain.spec.ts`（唯一改动，`git diff --stat` 为 +340/−3）：在原 12 例 schema/常量组之上，同文件扩为 24 例的完整领域存储契约；原有 12 例的断言口径逐字保留（仅文件首部模块注释随覆盖面扩写、`DEFAULT_ROUTE_WINDOW` 改为与 `RouteConfig` 同一条类型导入）。
- 新增 12 例（全部经 `tests/stubs/storage-domain.ts` 内存夹具驱动，不触碰真实 `~/.dsh`、文件系统或网络）：
  - 生命周期与读面 5 例：服务缺席时 `unavailable` + 读回落 `{ ready: false }` + 写拒绝 + 告警只记一次（带 `// degrade: cost-panel-storage-domain` 标记）、服务延迟提供后同一实例恢复 `ready` 并可写；同一领域被别处打开时 `failed` + `lastError().code === 'already-open'` 且持久记录原样；存量记录非法时 `failed` + `invalid-record` 且记录不被删除；存量版本不匹配时 `failed` + `version-mismatch`、记录与版本戳不动、失败态不重试；`close()` 幂等（同 Promise）并排空句柄、关闭后 `snapshot`/`ensureReady`/写均按未就绪，新 store 重开读回原记录。
  - 首次导入 2 例：`planImport` 返回待写入时先 `put` 一次、成功后 `ready` 且就绪监听者与 `onReady` 各触发一次、持久记录等于导入值；导入 `put` 失败时 `failed`、不进入 `ready`、不产生半写（记录仍缺失）、失败态不再重试打开。
  - 写入与失败语义 5 例：首写 `put`/后续 `update` 后快照立即可见且实例与路由互不覆盖（持久化一致）；写入前校验失败即拒绝且操作历史无任何领域写、快照与状态不变；普通后端失败原样拒绝（`rejects.toBe`）、快照保持旧值、仍 `ready` 且随后可重试成功；`unknown-state` 拒绝后转 `failed`、句柄关闭、`ensureReady` 重开读回持久态（历史含 `close` 与第二次 `open`）；实例写与路由写并发 + 连续交替写后两字段均保留。
- 未改 `src/**`、未改其它测试文件、未改 `tasks.md`、未建提交、未碰主工作区。

## 证据明细

- 定向测试（终态）：`pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/storage-domain.spec.ts` → `RC=0`，1 文件 / 24 例全过。
- 变异自证（证明用例确实守护行为，非全绿摆设）：把 `mergeField` 的实例补丁分支临时改为直接返回 patch（丢弃另一字段），定向测试 `RC=1`，恰好 `并发与连续写实例和路由互不覆盖` 1 例失败；`git checkout --` 还原该源码文件后 `git status` 显示源码干净（还原前后源码零差异）。
- 终态门禁：`pnpm -C packages/dsh-cost-panel test` `RC=0`（87 文件 / 1948 例）；`typecheck` `RC=0`；`build` `RC=0`；`node scripts/check-repo.mjs` `RC=0`；`pnpm fmt:check` `RC=0`（首跑发现本文件格式问题，仅对该文件跑 `oxfmt` 后复跑通过）。
- 真实目录扫描：`rg -n "\.dsh|DSH_HOME|settings\.yaml" packages/dsh-cost-panel/tests/behaviors/storage-domain.spec.ts` → 无匹配（rg `RC=1`），测试不接触真实用户配置目录。
- 命令全文与退出码见 `task-back/impl-2.4.log`；工作树仅该测试文件改动。

### CONCERNS

- `// degrade: cost-panel-storage-domain` 的登记数据行属任务 6.1 边界，尚未落库；当前 `check-repo` 的 degrade 段只反查「已登记行必须在其 spec 带标记」，故多出的新标记不报错，但能力键登记前该降级点尚无门禁绑定。本任务按任务原文只落测试标记，不越界改登记表。
- 未发现生产实现与 design 冲突或缺陷；`src/behaviors/storage-domain.ts` 未作任何修改。
