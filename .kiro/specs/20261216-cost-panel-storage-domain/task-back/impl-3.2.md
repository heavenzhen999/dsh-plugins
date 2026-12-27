STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md

## 变更摘要

- 新增唯一文件 `packages/dsh-cost-panel/tests/behaviors/storage-migration.spec.ts`（523 行 / 25 例）。基线即全绿（被测实现 3.1 已完成，本任务只写测试）。`src/**` 与既有测试文件零改动，`tasks.md` 未动，未建提交，未碰主工作区。
- 夹具全内存：配置用生产 schema `Config`（`src/behaviors/config.ts`）解析原始配置得到 volatile 值面；配置编辑、延迟器、告警出口皆为用例内替身，不读真实 `~/.dsh`、用户配置目录或网络（扫描命令零命中）。
- 导入规划（14 例）：领域为空 + 旧实例非空数组 → 投影后的实例数组；`configProviders: []` → 规划空数组（空态不当缺失）；领域记录 `{}` → 按空领域照常规划；旧实例键缺失 → `undefined`（旧 `providers` 行迁移继续生效）；仅旧路由键 → 只规划 `route` 且键集合恰为 `['route']`；领域已有实例字段 / 已有路由字段 → `undefined`（旧值不覆盖）；白名单投影（`apiKey` 与未知键不入领域记录，键集合恰为五个值面键）；阈值是副本（改待导入状态不污染解析配置）；通道别名归一（`deepseek` → `deepseek-official`，取常量不写死）；原始配置不可得 → 存在性回落解析配置键且不发起清理；旧实例形状非法 / 旧路由窗口取值越界 → `parseCostPanelDomainState` 失败、旧键原样保留、不调度清理、不告警；规划是纯读（不取配置编辑与条目、不产生配置写）。
- 旧键清理（11 例）：有旧键时 `scheduleCleanup` 只排队一条延迟任务，defer 触发前不写配置，触发后调用 `edit(entry, change)` 删除 `configProviders` 与 `route`、保留 `refreshMs` / `providers`，且对已清配置再跑同一 change 返回同一对象（不空写）；原始配置无旧键时既不调度也不编辑（解析后 `route` 的 schema 默认值不算旧键）；重复调度合并为一条任务；成功只写一次（后续调度与重试都不再编辑）；原始配置不可得 → 不清理、`retryCleanup()` 返回 `false` 且不告警；`edit` 被拒 → 告警携带错误对象、保持可重试，下一次成功且累计只成功写一次；成功写入后的 `retryCleanup()` 直接完成清理、再重试不写；缺配置编辑服务（`// degrade: cost-panel-config-editor` 标记）与缺 loader 条目各自告警，服务/条目恢复后重试成功；并发 `retryCleanup()` 返回同一在途 Promise 且只编辑一次；`dispose()` 调用延迟器的取消函数、之后不再接受新调度，被取消的排队任务即使仍被唤醒也不产生配置写。

## 证据明细

- 定向测试（等价于验收命令 `pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/storage-migration.spec.ts`，附 `--maxWorkers=1` 单 CPU）：`RC=0`，1 文件 / 25 例全过。全量日志见 `task-back/impl-3.2.log`。
- 单包全量：`pnpm -C packages/dsh-cost-panel test` → `RC=0`，88 文件 / 1973 例全过（较 3.1 的 1948 例 +25，与本文件用例数一致）。
- `pnpm -C packages/dsh-cost-panel typecheck` → `RC=0`（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-cost-panel build` → `RC=0`（宿主与 client 两个产物均 Build complete）。
- `node scripts/check-repo.mjs` → `RC=0`（扫描 25 段 / 9 包；degrade 三向校验通过，新标记的能力键与登记一致）。
- `pnpm fmt:check` → `RC=0`（770 文件全合规）。
- 扫描 `rg -n "\.dsh|DSH_HOME|/home/|/Users/" packages/dsh-cost-panel/tests/behaviors/storage-migration.spec.ts` → `RC=1`（零命中，未触真实用户目录）。
- 追加自检 `pnpm exec oxlint --config .oxlintrc.json --deny-warnings <新文件>` → 0 warnings / 0 errors。
- 覆盖核对：tasks.md 第 79–86 行列项逐条有对应用例（导入矩阵 6 项、投影/归一共 2 项、非法值 1 项 → 实为非法实例与非法路由两例、清理 7 项拆为 11 例）；design `## Testing Strategy` 的 LegacyStorageMigration 三组条目与 `#### LegacyStorageMigration` 的不变量（成功只一次、并发合并、卸载取消、change 幂等、不依赖 store）均有断言。

### CONCERNS

- 「旧值非法」两例只能以解析后替换字段的方式构造（生产 schema 在加载期就会拒绝这些形状），因此覆盖的是 `planImport` → `parseCostPanelDomainState` 的失败面与「失败路径不触发清键」；store 侧导入 `put` 失败的旧键保留属 2.x 与 4.x 集成面，本文件不越界。
- 原始配置不可得（非 loader 装配）时，schema 给 `route` 的默认值使「回落存在性」判定为存在，故待导入状态会一并带上默认路由；用例按 design 的回落口径钉住该行为，并在该情形断言不发起清理。若后续认为该口径不宜导入默认路由，需先改 design 再改实现与本用例。
- `cost-panel-config-editor` 的降级登记行文位置仍指向 `config-write.spec.ts`，本文件只是新增同键标记用例；登记行 spec 列的迁移属收口任务，`check-repo` 当前已绿。
- `ConfigEditorLike` 的双声明（3.1 已报 CONCERNS，由 4.1 移除 `config-write.ts` 侧依赖后收敛）本任务未动；本文件只从 `storage-migration.ts` 取类型，不新增第三处声明。
