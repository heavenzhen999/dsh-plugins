---
STATUS: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要

- 独立核实交付面：`git status --porcelain` 仅两个未跟踪文件（`tests/behaviors/storage-migration.spec.ts`、`task-back/impl-3.2.md`），零个被修改的跟踪文件 —— `src/**`、既有测试、`tasks.md` 均未动，与 `_Boundary: LegacyStorageMigration 测试_` 一致。
- 文件形态与设计 File Structure Plan 一致（`packages/dsh-cost-panel/tests/behaviors/storage-migration.spec.ts`），523 行 / 25 例（导入规划 14 + 旧键清理 11），无 `.only` / `.skip` / 占位标记 / 网络与真实用户目录访问。
- tasks.md 第 77–83 行列项逐条有名用例对位（见证据明细 §2）：导入矩阵 6 项、白名单与通道别名归一 2 项、非法旧值 2 项、清理 11 项含 degrade 标记、并发合并、成功只一次、dispose 取消。
- 门禁实测全绿：定向 25/25 `RC=0`；全量 88 文件 / 1973 例 `RC=0`；`typecheck` / `build` / `node scripts/check-repo.mjs` / `pnpm fmt:check` 均 `RC=0`。
- 变异灵敏度实测：同时破坏三处实现（route 存在性判定、`inflight` 在途合并、`disposed` 门）→ 9 例失败；`git checkout` 恢复后工作区回到两个未跟踪文件，断言非空壳（非 RED 造册，属评审期对抗验证）。
- 非阻塞建议 3 条（夹具伪取消、`就绪后才发起` 在 migration 层不可观测、非法值用例的「旧键不清」断言偏弱），均不改变 APPROVED。

## 证据明细

### 1. 机械检查（每条命令一次运行，输出落盘，只取 RC 与尾部）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 定向测试 | `pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/storage-migration.spec.ts --maxWorkers=1` | `RC=0`，1 文件 / 25 例全过（`/tmp/r32-directed.log`） |
| 全量单包 | `pnpm -C packages/dsh-cost-panel test` | `RC=0`，88 文件 / 1973 例全过（`/tmp/r32-test.log`） |
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | `RC=0`（`tsc --noEmit` 无输出） |
| build | `pnpm -C packages/dsh-cost-panel build` | `RC=0`（宿主 + client 两产物 Build complete） |
| 仓库门禁 | `node scripts/check-repo.mjs` | `RC=0`（扫描 25 段 / 9 包；degrade 三向校验通过） |
| 格式 | `pnpm fmt:check` | `RC=0`（770 文件合规） |
| 占位标记 | `TBD\|TODO\|FIXME\|HACK\|XXX` 于新文件 | CLEAN（0 命中） |
| 密钥/网络/真实目录 | `homedir\|process.env\|fetch(\|https?://` 于新文件 | CLEAN（0 命中）；测试全内存夹具 |
| 跳过标记 | `\.only\|\.skip\|\.todo\(` 于新文件 | CLEAN（0 命中） |
| 边界 | 交付文件清单 | WITHIN：仅 `tests/behaviors/storage-migration.spec.ts`（+ 回执 md） |
| RED | 变异实验（见 §4） | VERIFIED（非造册，评审期对抗验证） |

### 2. tasks.md 列项 → 用例对位（行号为 `storage-migration.spec.ts`）

- 领域为空 + 旧实例键存在（非空数组 / `[]`）：149、157；领域记录 `{}` 视为空领域：165。
- 旧实例键缺失 → 不规划任何字段（旧 `providers` 行迁移继续生效）：173。
- 仅旧路由键存在 → 只规划 `route` 且键集合恰为 `['route']`：181。
- 领域已有实例字段 / 已有路由字段 → `undefined`，旧值不覆盖：192、200。
- 旧实例投影白名单（`apiKey` 与未知键不入领域记录，键集合恰为五个值面键）：208；阈值副本不污染解析配置：220；通道别名归一（取 `DEEPSEEK_OFFICIAL_CHANNEL` 常量、不写死）：234。
- 原始配置不可得 → 存在性回落解析配置键且不发起清理：243。
- 旧值非法：实例缺 `id`、路由窗口取值越界 → `parseCostPanelDomainState` 抛错、旧键原样、不调度、不编辑：262、286。
- 规划纯读（不取配置编辑与条目）：300。
- 清理推迟到 defer 触发后、删除两个旧键保留 `refreshMs`/`providers`、change 幂等不空写：325；无旧键不调度不编辑：349；重复调度合并一条任务：363；成功只一次：380、426；原始配置不可得不清理且返回 `false`：399。
- `edit` 被拒 → 告警携带 Error、可重试且累计只成功一次：408；缺配置编辑服务（`// degrade: cost-panel-config-editor`，第 440 行）→ 告警、恢复后成功：441；缺 loader 条目 → 告警、恢复后成功：458。
- 并发 `retryCleanup` 返回同一在途 Promise 且只编辑一次：476；`dispose` 调用取消函数、之后不再接受新调度、被唤醒的排队任务不产生配置写：503。

### 3. design 一致性

- `#### LegacyStorageMigration` 的不变量均有断言：清键仅在原始配置确有旧键时发起（349/399）、删除两键保留其它键（325/344-346）、成功后不再写（380/426）、并发合并（476）、卸载取消（503）、失败/缺 editor/缺 entry 保持可重试（408/441/458）。
- 原始配置不可得时回落解析配置键、且该情形不发起清理（243）与设计第 366 行口径一致；`route` schema 默认值不被当作旧键（349）与设计第 369–371 行一致。
- 降级标记覆盖配置编辑读取口（第 440 行 `// degrade: cost-panel-config-editor`），`check-repo` 三向校验 `RC=0`；登记行仍指向 `config-write.spec.ts` 属收口任务（design 第 162、656 行），不在 3.2 边界内。
- 测试只用生产 schema（`src/behaviors/config.ts` 的 `Config`）与生产校验（`parseCostPanelDomainState`），未复制一份字段白名单或自建校验实现。

### 4. 对抗验证（变异灵敏度）

在 `src/behaviors/storage-migration.ts` 上临时施加三处破坏后重跑定向用例：`RC=1`，9 例失败（含「并发重试合并为一次在途清理」「卸载取消未触发的延迟清理」「重复调度合并为一次延迟任务」及导入规划用例），随后 `git checkout --` 恢复，`git status --porcelain` 回到两个未跟踪文件、`git diff --stat HEAD` 为空。结论：用例对实现行为有真实约束力，不是空壳或同义反复。

### 5. 发现（均非阻塞）

1. `Suggestion`（夹具保真度）：`makeDefer` 的取消函数是伪取消（第 115–118 行把 `cancel` 自身推入 `cancels`，不从 `tasks` 移除），因此 503 行用例里 `dispose()` 后 `defer.tasks` 仍为 1，「未触发的延迟清理被取消」实际由实现内的 `disposed` 门兜住。当前实现两者兼有、用例能杀出问题（去掉 `disposed` 门即失败），故不构成空壳；但若实现改成只依赖 `cancel`，测试会误报。建议让 cancel 真从队列移除，并把「真实取消」与「disposed 兜底」拆成两例。
2. `Suggestion`（层边界表述）：tasks.md 第 79 行的「导入成功/就绪后才发起」在 `LegacyStorageMigration` 接口上没有 ready 输入（design 第 377 行明确该门在组合根），unit 层只能断言「推迟到 defer 触发后执行、无旧键不调度」（325/349）。建议在 design 第 632 行的单测清单里把该条改为「清键不立即发生（deferred）」，就绪门交由 `apply.spec.ts` 集成用例承载，避免后续评审按字面判缺口。
3. `Suggestion`（断言强度）：262/286 两例的「旧键不被清理」以 `editor.calls === 0` 与原始对象未被改写体现，而 `planImport` 本身不触碰清理路径，该断言偏弱（真正的「导入校验失败 → 不清键」在 store/组合根面）。建议在注释里点明该断言的性质，或由集成面补一条显式用例；当前非阻塞。

### 6. 结论

实现与设计口径一致、覆盖任务原文全部列项、门禁与变异实验均通过，无生产缺陷、无越界改动、无既有测试删减或弱化。判定 APPROVED；上述 3 条建议留待收口或后续任务消化，不阻断 3.2 关闭。
