---
STATUS: APPROVED
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.md
---

## 变更摘要
- 改动仅三个文件、均在 `_Boundary:_` 内：`docs/limits/cost-panel.md`（v0.8.0 两条重挂条目改写为 v0.17.0 迁移后事实，新增服务缺席只读降级、旧 `providers` 行只读与回退口径）、`packages/dsh-cost-panel/README.md`（「配置」章重写为「配置与存储」，领域记录字段表 + 插件旧键表）、`docs/standards/2-common-能力降级.md`（仅改/增数据行）。
- 复评（第 2 轮）：上一轮唯一阻塞项已按 REMEDIATION 整改——`README.md:198` 默认单元格改为「键缺省 = schema 默认空路由（原始键缺失即不导入）」，与 `src/behaviors/config.ts:118`、`README.md:191`、`:203` 三方对齐；表格结构未改、无新增段落。
- 门禁独立复核：`node scripts/check-repo.mjs` RC=0（本轮重跑）；`check:all` 9/9、cost-panel 88 文件全绿取自 `task-back/impl-6.1.log`（mtime 04:32，晚于 README 04:31，其后无改动）；`git diff --stat -- packages/dsh-plugin-shared` 空。
- 五处版本 `0.17.0` 一致；条款正文未动；`tasks.md`、`src/**`、`tests/**` 零改动（`config-write.spec.ts:152` 与 `route-face.ts:63` 的过期注释按要求留给 6.2）。

## 证据明细

### A. 整改核实（上轮阻塞项）

- `README.md:198`：`| route | object | 键缺省 = schema 默认空路由（原始键缺失即不导入） | **升级期旧键**：同上 |`——与代码事实 `src/behaviors/config.ts:118`（`route: routeSchema.default({ entries: [], limitModeByInstance: {} })`）不再冲突，也与 `:191`（领域记录「字段缺失 = 取默认路由」）、`:203`（「默认值来源 = … schema `.default(...)`」）自洽。
- 新增表述点明了 `storage-migration.ts:100-113` 必须走 `legacyKeyPresence`（原始键存在性）而非解析值的原因：解析后 `route` 恒有默认空对象，故不能以「值为空」判导入。
- 边界：`git status --porcelain` 仍只有 `docs/limits/cost-panel.md`、`docs/standards/2-common-能力降级.md`、`packages/dsh-cost-panel/README.md` 与两个未跟踪的 `task-back/*.md`；无越界改动。

### B. 逐条核实通过项（限制文档 / README / 登记 / 版本 / 边界）

1. **限制文档已无旧口径**：`docs/limits/cost-panel.md:44` 节标题改为「v0.8.0 起；v0.17.0 改为持久化领域」；原「实例增删改会触发插件重挂」「写入是否重挂未证实」两条已删除并替换为 :46（写入不再重挂、领域版本 1/单表 `state`/唯一键 `current`/字段缺失语义、失败即 `500 write-failed`、存量非法 `open` 拒绝）、:47（仅清旧键触发一次宿主重载、`writeFileAtomic` 回滚归宿主、清键失败只告警并可重试）、:48（服务缺席只读降级：读回落/写失败/迟到惰性恢复）、:49（旧 `providers` 行只读、`configProviders` 缺失才生成、回退版本看不到领域数据）。文件内「重挂|未证实|settings.yaml|掩码」仅余 :42 的工具注册**另一条**未覆盖面（`register()` disposer 与热重载重复注册），与本特性无关。
2. **与代码逐句对齐**：领域声明 `storage-domain.ts:80-87`（`version: 1`、`tables.state`、`STATE_KEY='current'`）＋ `:61-64`（两字段 `optional()`，无默认）；写面 `:330-340` 先 `ensureReady()` 再 `schema.parse` 再入队 `commitField`（`:309-328` 失败时「内存保持写入前状态」并原样抛出）；降级读取 `index.ts:264-269`（未就绪回落 `readConfigValues(cfg)`，服务出现时 `void store.ensureReady()` 惰性打开）；服务缺席 `storage-domain.ts:221-230`（仅告警一次、返回 false 不抛）；清键 `storage-migration.ts:117-145`（无旧键即完成、缺 editor/entry 告警可重试、`edit` 失败告警），重试入口 `index.ts:279-287`（`onCommitted → retryCleanup`）＋ 装配期 `scheduleCleanup`；读投影 `shared/config.ts:232-241`（领域 `configProviders` 缺失才 `migrateLegacyProviders`，领域 `route` 缺失给独立默认副本，无快照回落旧投影）。
3. **README 无过期说法**：全文「重挂」只剩 :177 的新口径「不再…触发插件重挂」；无「旧写面 / 旧 `settings.yaml` / 本地掩码」残留（:97 的「不生成掩码」是凭据面既有事实）。
4. **能力降级登记表**：diff 只有两行数据变动——`cost-panel-config-editor` 行位置 `src/index.ts:172 → :210`、用例 `config-write.spec.ts → storage-migration.spec.ts`；新增 `cost-panel-storage-domain` 行（`ctx-get`、`src/index.ts:191`、`tests/behaviors/storage-domain.spec.ts`）。条款正文与其它 spec 行未动；代码位置实测命中（`index.ts:191/210` 分别为 `ctx.get('storageDomain')`/`ctx.get('configEditor')`），标记实测存在（`storage-domain.spec.ts:253`、`storage-migration.spec.ts:440`，后者正文确为「缺少配置编辑服务 → 告警且可重试」）。`check-repo` 的 `degrade` 段 RC=0。
5. **版本 lockstep**：`package.json:3` / `src/version.ts:11` / `tests/version.spec.ts:27` / `README.md:3` / `docs/limits/cost-panel.md:3` 五处均 `0.17.0`；`check-repo` 的 DEP-2 校验随 RC=0 通过；两份文档内无 `v0.16.*` 残留。
6. **机械检查**：三份改动文件无 `TBD/TODO/FIXME/HACK/XXX`（唯一命中为 `task-back` 的 `sk-back` 误报）、无密钥字面量；`dsh-plugin-shared` 零改动；RED 阶段 N/A（文档与版本面任务，无行为变更）。
7. **测试证据有效性**：`task-back/impl-6.1.log` 产生于最后一次文档改动之后，按「新鲜」判据有效；`cost-panel test: Test Files 88 passed (88)`、`check:all 通过（9 项）` 均在日志内。

### C. 非阻塞观察（明确归属 6.2，不构成驳回理由）

- `packages/dsh-cost-panel/tests/behaviors/config-write.spec.ts:152` 的 `// degrade: cost-panel-config-editor` 已语义过期（其下用例 :153 测的是「存储设施缺席 → 抛错」）；`check-repo` 只校验「登记行 → 标记存在」，不查孤儿标记。归 6.2「清理与迁移无关的过期注释」；登记行已另指 `storage-migration.spec.ts:440`，无 docs/登记口径矛盾。
- `packages/dsh-cost-panel/src/routes/shared/route-face.ts:63` 注释仍写「缺省（宿主未提供 settings 服务）= 不可写」，与写面已改领域 store 不符（新口径见 `config-write.ts:54`），同归 6.2 源码过期注释清理面。
- `docs/limits/cost-panel.md:47` 正文只描述「领域为空 → 导入 → 清键」这一条清键路径；代码在「领域非空但原始旧键仍有残留」时也会 `runCleanup`（`storage-migration.ts:117-124`），标题「仅清旧键会触发重载」仍成立、且同条「清键失败重试」已覆盖该情形，仅表述未穷举，6.2 收口时可顺带点明。
