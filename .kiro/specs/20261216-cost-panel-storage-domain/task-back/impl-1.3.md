STATUS: DONE
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.md

## 变更摘要

- 新增 `packages/dsh-cost-panel/tests/stubs/storage-domain.ts`：内存存储领域夹具（`createStorageDomainFixture()`），按宿主 `open(spec)` 缝实现——open 时用 spec 的 zod schema 校验存量记录（`invalid-record` 带 `detail.table/key` 与 cause）、按域名单开（`already-open`）、`close()` 排空写链后释放名称、关闭后同步读抛 `closed` 且写拒绝 `closed`、`update` 缺键 `missing-key`。
- 读为同步内存 `table.get/entries/keys/size`；写为串行异步链——先持久化成功、再改内存、最后发 `domain/changed`。测试控制面：`failWrites()`（普通后端失败，内存与事件不变）、`failWritesUnknownState()`（隔离该域，读写均拒、`close()` 仍可用）、`failOpen()`、`holdWrites()`（卡住持久化以断言「未落盘前内存/事件不变」）、`seed()`/`persisted()`（预置与查看介质）。
- 操作历史 `history()` 记录 open/close/put/update/delete/deleteMany 的 `applied | failed | skipped` 与错误码；事件面 `events()`、`emit` 回调（监听器抛错不影响已提交写入）与 `emitChange()`，供 apply 测试直接接 `ctx.emit('domain/changed', …)`。
- 新增 `packages/dsh-cost-panel/tests/stubs/storage-domain.spec.ts`：21 个用例覆盖 open 校验/单开/重开读回、写链持久化优先与串行、失败注入、unknown-state 隔离、关闭语义与幂等、历史与事件分发、两夹具实例介质隔离。
- 未改生产源码 `src/**`、既有测试与 `tasks.md`；未创建提交。夹具只用 `import type` 取宿主类型，结构上可赋值给设计的 `StorageDomainFacilitySeam`（类型探针 RC=0）。

## 证据明细

| 命令（仓根） | 退出码 | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel exec vitest run tests/stubs/storage-domain.spec.ts`（RED，实现前） | 1 | `Cannot find module './storage-domain.ts'`（Test Files 1 failed） |
| `pnpm -C packages/dsh-cost-panel exec vitest run tests/stubs/storage-domain.spec.ts`（GREEN） | 0 | 21 tests passed |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 无诊断 |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 86 files / 1924 tests passed |
| `pnpm -C packages/dsh-cost-panel build` | 0 | lib 与 client 产物构建完成 |
| `node scripts/check-repo.mjs` | 0 | check:repo 通过（25 段 / 9 包） |
| `pnpm exec oxlint <两个新增文件>` | 0 | 0 warnings / 0 errors |

全量命令输出见 `task-back/impl-1.3.log`（各命令落盘日志的尾部与退出码）。

### 待确认事项（不阻断本任务）

- 事实：宿主 `@deepseek-ai/dsh-storage-domain@0.2.2-rc.5` 的运行时 `lib/index.js` 依赖 peer `@deepseek-ai/dsh-storage`（lockfile 声明 `0.2.2-rc.5`），该包当前未安装；`node -e "import('@deepseek-ai/dsh-storage-domain')"` 报 `ERR_MODULE_NOT_FOUND: Cannot find package '@deepseek-ai/dsh-storage'`。
- 影响：本夹具因此不运行期导入该包（类型经 `import type` 解析正常），错误用同形类 `StorageDomainFixtureError`（`name` 取 `DomainError` / `StorageError`，带 `code` 与 `detail`）代替宿主错误类；消费方按 `code` 分支不受影响。后续任务若在运行期取 `defineDomain` / `domainTable` / `DomainError`（`src/behaviors/storage-domain.ts` 需要），会命中同一缺包。
- 恢复办法：把 `@deepseek-ai/dsh-storage@0.2.2-rc.5` 与宿主 storage-domain 一并加入本包 devDependency 与 lockfile（依赖面任务，超出本任务边界）。
