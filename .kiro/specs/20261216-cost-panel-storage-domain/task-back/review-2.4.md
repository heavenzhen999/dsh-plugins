---
STATUS: APPROVED
TASK: 2.4
RC: 0
EVIDENCE: task-back/impl-2.4.md
---

## 变更摘要

- 结论 APPROVED：唯一改动 `packages/dsh-cost-panel/tests/behaviors/storage-domain.spec.ts`（+340/−3），全部落在 `_Boundary_: CostPanelDomainStore 测试_` 内，`src/**` 与其它测试文件零改动。
- 原 12 例（schema/常量/三态/字段语义/往返）标题与断言逐字保留；3 行删除仅为模块首部的 2 行注释与 1 行 `DEFAULT_ROUTE_WINDOW` 导入改写。
- 新增 12 例（生命周期与读面 5 / 首次导入 2 / 写入与失败 5）：服务缺席标 `// degrade: cost-panel-storage-domain` 且延迟提供后同实例恢复、域被别处打开/存量非法/版本不匹配均 `failed` 且持久记录原样、`close()` 幂等与关闭后拒绝读写、新 store 重开读回；导入单次 `put` 成功才 `ready`、失败不半写不重试；成功写立即可见且两字段互不覆盖、校验失败不落域、普通后端失败保旧值、`unknown-state` 转失败重开恢复、并发/连续写不互相覆盖。
- 独立复跑：定向 24/24、全量 87 文件 1948/1948、typecheck、build、check-repo、fmt:check 六项均 RC=0；`git diff HEAD -- src` 为空，工作树只有本任务测试文件与未跟踪回执。
- 覆盖任务 2.4 全部列项，无阻断项；3 条 Suggestion / FYI 均不构成代码缺陷。

## 证据明细

### 机械验证（本次独立执行）
- `pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/storage-domain.spec.ts --maxWorkers=1` → RC=0，1 文件 / 24 例。
- `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1`（全量）→ RC=0，87 文件 / 1948 例。
- `pnpm -C packages/dsh-cost-panel typecheck` → RC=0；`build` → RC=0；`node scripts/check-repo.mjs` → RC=0（25 段 / 9 包）；`pnpm fmt:check` → RC=0（768 文件）。
- 占位标记 `TBD|TODO|FIXME|HACK|XXX` → 0 匹配；密钥/凭据模式（`sk-`/`api_key`/`secret`/`password`/`bearer`）→ 0 匹配；`describe`/`it` 标题的票号/坐标形态 → 0 匹配。
- 隔离面：改动文件与夹具均无 `process.env` / `homedir` / `.dsh` / `http(s)://` / `fetch` / 文件读写调用，全部经 `tests/stubs/storage-domain.ts` 内存夹具驱动（该夹具本次未改动）。
- 工作树：`git status --porcelain` 仅 ` M tests/behaviors/storage-domain.spec.ts` 与 `?? task-back/impl-2.4.md`；`git diff --stat HEAD` = 1 文件 +340/−3；`git diff HEAD -- packages/dsh-cost-panel/src` 为空。

### 覆盖核对（任务 2.4 原文 → 用例）
- 领域声明与记录校验：`98-118`（域名/版本/单表/无备份跳过）、`120-137`（缺失字段与 `[]` 三态）、`139-168`（label/阈值默认与缺 id、缺 kind、空 sourceProviderId、±越界拒绝）、`170-210`（路由默认窗口、非法 window/limitMode/缺必填拒绝、孤儿键保留）、`212-249`（顶层与实例内未知键剥离、往返顺序与幂等）。
- 生命周期与读面：`252-270`（服务缺席 `unavailable`、快照未就绪、写拒绝、告警仅一次，`provide()` 后同实例恢复并可写；标记位于 253 行）、`272-288`（别处已打开 → `already-open`、持久记录原样）、`290-304`（存量非法 → `invalid-record`、记录未删）、`306-323`（版本不匹配 → `version-mismatch`、版本戳与记录不动、失败态不重试打开）、`325-345`（`close()` 幂等、关闭后 `snapshot/ensureReady/写` 均未就绪、新 store 重开读回）。
- 写入与失败：`349-376`（导入单次 `put` 成功才 `ready`、`history` 仅 open+put、持久值等于导入值、就绪监听一次）、`378-396`（导入 `put` 失败 → `failed`、无半写、不重试）、`400-417`（写后快照与介质立即可见、实例+路由互不覆盖）、`419-439`（校验失败即拒绝、`history` 长度不变、快照与状态不变）、`441-460`（普通后端失败以同一 error 拒绝、旧值保持、仍 `ready`、可重试成功）、`462-480`（`unknown-state` 转 `failed`、句柄关闭、重开读回持久态）、`482-511`（并发 `Promise.all` 与四次交替写后两字段均保留）。
- 用例总数 24（`grep -c '^\s*it('` = 24），断言均落在可观察状态（快照、`status()`、`lastError().code`、夹具 `history/persisted/openedNames`），不是全绿摆设。

### 需求 / 设计一致性
- 需求 1.1/1.2（写后读取立即反映）、1.4（非法拒绝且不覆盖）、1.5（打开冲突、关闭后重开读回）、2.1（导入先持久化成功）、2.4（缺失/空数组/已有数据三态）、3.1（成功即生效）、3.2（失败上报且旧数据不被覆盖）、3.4（服务缺席可观测 + 延迟可用恢复）、5.1（内存夹具、不碰真实目录）逐条有对应用例；2.2/2.5 的旧键保留与非法旧值导入归任务 3.x 边界，本任务未越界。
- design.md 289–356（store 契约）、587–613（Error Handling 表：打开失败、导入失败、校验失败、普通后端失败、`unknown-state`、服务缺席）、619–631（Testing Strategy 单测三项）、662–666（Security：无凭据/不读真实目录）与实现及用例逐条对齐，无静默替换；降级登记行按 design 653–656 归 6.1，本任务只落标记（与 tasks.md 60/62 一致）。
- 变异自证可核对：`impl-2.4.log:13-23` 记录 `mergeField` 实例补丁分支被破坏后仅「并发与连续写实例和路由互不覆盖」1 例失败（RC=1），还原后 `git status --porcelain` 无输出；本次复核 `git diff HEAD -- src` 为空，源码与提交一致，未回退已完成工作。

### FINDINGS
1. Suggestion：`325-345` 的 `expect(first).toBe(second)` 把「`close()` 重复调用返回同一个 Promise 对象」固定为契约，属实现细节；`status()`/`openedNames()` 已能证明幂等，改为行为断言（或断言夹具 `close` 只发生一次）更抗重构。当前实现满足、非缺陷。
2. Suggestion：design 303 的「`close()` 先停止新写并等待本地队列落定后再关句柄」在本次用例中只覆盖了「关闭完成后拒绝写」，未覆盖「有在途写时 `close()` 等待其落定」；任务 2.4 原文未列该项，故不阻断，建议后续补一例。
3. FYI：design 628 的「后端失败 reject 且内存保持旧值、`lastError` 更新」与已批准实现不符——普通后端失败仅 `warn`，`lastError` 只在打开/导入/读失败与 `unknown-state` 更新（design 299/591/593 与 Error Handling 表亦未要求普通失败更新 `lastError`）。按权威行为章节实现无误，测试口径正确；建议后续规格修订收紧 628 措辞，避免与实现冲突。
4. FYI：`// degrade: cost-panel-storage-domain` 尚无登记数据行（归 6.1，且其代码位置依赖组合根的 `ctx.get('storageDomain')` 装配任务）。`check-repo` 的 degrade 段当前只反查「已登记行必须带标记」故不报错；登记落库前该降级点未受门禁绑定，非本任务缺陷。
5. FYI：变异自证使用 `git checkout -- <src 文件>` 还原。最终树 `src/**` 零差异、无残留改动，未触及已完成工作，本轮不构成「破坏性重置」违规；但其后若出现「先暂存再还原」的操作，会有丢改风险，建议自证一律改用副本还原。

无阻断项，无 2.4 范围内的缺陷。
