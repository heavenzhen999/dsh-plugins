---
STATUS: APPROVED
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.md
---

## 变更摘要

- 独立复核 `git diff`：仅 8 个测试文件改动（+416/−124），`src/**`、`tasks.md`、迁移矩阵 `config-providers-migration*.spec.ts` 零改动；无 `tasks.md` 勾选残留。
- 写面覆盖齐备：实例写落盘等待（闸门证明挂起期未 resolve）、后端/未就绪/校验失败原样上抛、存储缺席抛错、深拷贝、`[]` 不写 `undefined`、`onCommitted` 仅成功后一次；路由写 FIFO 配对、前者失败不污染后者、同步受理延迟上报、深拷贝、只通知成功那次。
- 投影覆盖齐备：快照字段存在（含 `[]` 不回落）、字段缺失走旧 `providers` 行迁移且不读旧实例键、五键白名单投影（凭据键不进、通道归一）、`route` 三层容器深拷贝 + 孤儿键保留、默认副本两次投影不共容器、无快照回落（`route` 同引用、空数组不复活）、`providers`/`refreshMs` 现读。
- 断言无删减：`config.spec.ts` 为纯增（+141，旧 45 例保留）；4 个 client/三面文件仅替换夹具注入，断言与请求日志一字未动。
- 剩余 8 例红经独立复核归因下游：`src/index.ts:169–184` 仍以 `{configEditor, entry}` 构造写面 → `deps.store` 为 `undefined`；typecheck/build 恰 3 处错误全在该文件（32/181/184）；两个失败文件均真实 import `apply`，非 4.3 断言弱化。
- 变异自检：把实例写改成不 clone/不 await、`settled` 改 `pop()` 后 config-write 17 例中 8 例红，说明用例对实现敏感；源码已按字节还原（`diff -q` 通过）。
- 门禁：定向 72/72 RC=0、check-repo RC=0、fmt RC=0；包级 RC=1 只剩 8 例下游红；`// degrade: cost-panel-config-editor` 保留且与登记行一致（收口归 6.1）。

## 证据明细

### 机械检查（本次评审实测，工作区 `~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-11829294`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 定向测试 | `pnpm -C packages/dsh-cost-panel exec vitest run --maxWorkers=1 tests/behaviors/config-write.spec.ts tests/behaviors/config.spec.ts` | RC=0，2 文件 72/72（config-write 17、config 55） |
| 包级测试 | `pnpm -C packages/dsh-cost-panel run test --maxWorkers=1` | RC=1，`2 failed | 86 passed (88)`、`8 failed | 1983 passed (1991)` |
| typecheck | `pnpm -C packages/dsh-cost-panel run typecheck` | RC=2，恰 3 处 `error TS`，全在 `src/index.ts`（32、181、184） |
| build | `pnpm -C packages/dsh-cost-panel run build` | RC=2，同 3 处 |
| check-repo | `node scripts/check-repo.mjs` | RC=0（25 段 / 9 包） |
| 格式 | `pnpm fmt:check` | RC=0（770 文件） |
| TBD/TODO/FIXME/HACK/XXX | 8 个改动文件逐文件 `grep -c` | 0 处 |
| 密钥模式 | 同上（`sk-…` / `Bearer …`） | 0 处；夹具用 `stub-placeholder:` 前缀 |

### 边界遵守

- 改动文件面：`tests/behaviors/{config-write,config,instances-integration,channel-members-e2e}.spec.ts`、`tests/client/components/settings/{delete-chain,add-instance-chain}.spec.tsx`、`tests/{three-face-consistency,recovery-three-face}.spec.tsx`；`git status --porcelain` 未出现任何 `src/**`、`tasks.md`、`tests/stubs/**`、迁移矩阵文件。
- 四个 client/三面文件属 `_Boundary: ConfigWriteSurfaces 测试` 的写面夹具面：4.1 已删除 `ConfigEditorLike` 导出并把 `ConfigWriteDeps` 收窄为 `{store, onCommitted?}`，不随之改（注入或类型）即 typecheck 必红，故为编译前置而非越界新作；diff 仅替换 editor 替身为 `{writeConfigProviders, writeRoute}` 存储桩（delete-chain 保留「抛错即一个字节不写」语义），断言行零改动。
- `instances-integration.spec.ts` / `channel-members-e2e.spec.ts` 只把已删除的导出类型换成文件内等价结构类型（两处 +8/−1），仍以 `configEditor` 注入夹具——属 tasks.md 5.3（`_Depends: 5.2`）的 apply 级夹具迁移面，本任务不预写；事实正确。

### 剩余 8 例红的归因核实（非 4.3 缺陷）

- `src/index.ts:169–184`（现文件）仍写 `const configWriteDeps = { configEditor: …, entry: … }` 并传给 `createConfigProvidersWriter` / `createRouteConfigWriter`；而 `src/behaviors/config-write.ts:55–59` 只读 `deps.store` → 运行时 `TypeError` → 路由按既有映射回 `500 write-failed`。同处正是 typecheck/build 仅剩的 3 处错误，归 5.1。
- 两个失败文件在 `apply` 处 `await import('../../src/index.ts')`（instances-integration:182、channel-members-e2e:229），即由组合根构造写面；文件内 `writeConfigProviders` 出现次数为 0，4.3 的领域存储桩无法注入 `apply` 内部 deps。
- 失败断言原文：`AssertionError: POST /instances 未返回 200: expected 500 to be 200`（instances-integration:248）——断言仍在，未放宽；`✓ 写入失败 → 500 write-failed（创建与删除），/state 逐字节不变` 仍绿，错误映射面未被削弱。
- 归因链：5.1 接线后仍需 5.2/5.3 给 apply 级夹具补领域存储注入（服务缺席时按设计应写 `write-failed`），故这 8 例的最终转绿本就不在 4.3 边界内。

### 写面覆盖对照（design `#### ConfigWriteSurfaces` / tasks 4.3）

- 实例写等待成功：`config-write.spec.ts:111–130`（落盘闸门，挂起期 `settled=false` 且未记账）。
- 失败原样上抛：`:132–138`（后端）、`:140–150`（`not-ready` / `invalid-record`）、`:153–164`（存储缺席，带降级标记）。
- 不触配置编辑：`:166–178`（依赖键集 `['store']`，契约面已无 editor/entry）。
- 只回调成功：`:180–192`（失败零次）、`:194–206`（回调自身抛错不改写已落盘结论）。
- 路由按序等待 / 失败隔离：`:210–227`（前者失败不污染后者、失败那次不记账不通知）、`:229–239`（落盘顺序 = 发起顺序）、`:241–255`（同步受理、延迟上报）、`:257–261`（空槽直接 resolve）。
- 路由深拷贝与提交计数：`:263–277`、`:279–300`。
- 相对旧版 9 例，仅两例随能力消失而下线（`configEditor` 缺失、loader `entry` 缺失——4.1 已移除该依赖），非有效断言删减；其余语义均有对应用例。

### 投影覆盖对照（design `#### ConfigProjection`）

- 快照存在 / 空数组不回落：`config.spec.ts` 新增 `config projection · 领域快照` 第 1–2 例。
- 字段缺失走旧行迁移且不读旧键：第 3 例；旧行无痕迹输出 `[]`：第 4 例。
- 白名单投影（凭据键不进、通道归一）：第 5 例。
- `route` 深拷贝三层容器 + 孤儿键：第 6 例；默认副本独立可 push：第 7 例。
- 无快照回落（迁移 + `route` 同引用 + 空数组不复活）：第 8–9 例；`providers`/`refreshMs` 现读：第 10 例。
- 既有旧行迁移矩阵（`config-providers-migration*.spec.ts`）与 45 例旧断言零改动：`git status` + diff 纯增可证。

### 测试质量（变异自检，已还原）

- 变异点：实例写 `await deps.store.writeConfigProviders(cloneJson(next))` → `void … (next)`；路由 `pending.shift()` → `pending.pop()`。结果：17 例中 8 例红（含落盘等待、深拷贝、失败零回调、FIFO 配对、提交计数）。
- 还原：`cp /tmp/cw-orig.ts src/behaviors/config-write.ts` 后 `diff -q` 通过，工作区无残留；最终状态见上表各命令实测。

### RED 阶段

- `task-back/impl-4.3.log`：改测试前定向 6 文件 `24 failed | 53 passed (77)`、包级 `27 failed | 1946 passed (1973)`、typecheck 按文件分组含 `src/index.ts` 3 处与测试 36 处；与本次复现存量一致（27 → 8，差额即本任务修复面）。

### 非阻塞观察

1. （FYI）`instances-integration.spec.ts` / `channel-members-e2e.spec.ts` 现自带一份 `ConfigEditorLike` 结构类型，5.3 迁移夹具时应一并删除，避免与已删导出长期并存。
2. （Suggestion）写面「不触配置编辑」目前由「deps 键集只有 `store`」+ 类型收窄保证；若希望运行时也直接证伪，可在夹具里加一个 `configEditor` 计数桩并在用例末尾断言零调用（现结构证明已足够，故不阻塞）。
3. （FYI）`config-write.spec.ts` 用本地两方法 `Pick` 替身而非 `tests/stubs/storage-domain.ts`；与 design 的 `ConfigWriteDeps.store: Pick<…>` 一致，单元层面更贴缝，共享夹具已由 storage-domain 系列覆盖。
