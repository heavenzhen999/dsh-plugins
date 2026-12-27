---
STATUS: DONE
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.log
---

## 变更摘要

- 新增 `packages/dsh-open-in-editor/src/host/behaviors/last-opened-store.ts`：声明 `open_in_editor` v1 领域（单表 `state`、单键 `current`、`{ lastEditorId: string }` 的 `zod.string().min(1)` 记录 schema 与校验入口），并实现 `makeLastOpenedStore` 的惰性打开、读、写、幂等关闭。
- 存储服务缺席、取服务抛错、打开/读取/写入失败均降级为 `null`/`false` 且不写 `console.error`；打开失败不缓存永久失败、后续调用可重试；关闭等待未决打开、释放句柄、清空状态，重开读回持久记录；所有方法不向调用方抛出。
- 新增 `packages/dsh-open-in-editor/tests/host/behaviors/last-opened-store.spec.ts`（16 用例，内存领域夹具）：领域声明与记录校验、无记录读取、首次写与覆盖写、并发共享打开与最后写入生效、服务缺席/取服务抛错/打开/读取/写入/关闭失败降级与重试、关闭幂等与重开读取，全程断言 `console.error` 未调用。
- 未改 `tasks.md`、已有配置/菜单/图标/协议、组合根或路由；未新增依赖，未创建提交。

## 证据明细

- RED：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/host/behaviors/last-opened-store.spec.ts --maxWorkers=1` → RC=1，`Test Files 1 failed (1)`、`Tests no tests`；关键失败行：`Error: Cannot find module '../../../src/host/behaviors/last-opened-store.ts'`（实现模块尚不存在）。
- 格式化：`pnpm exec oxfmt <两个改动文件>` → RC=0；`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0。
- 目标单测：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/host/behaviors/last-opened-store.spec.ts --maxWorkers=1` → RC=0，`Test Files 1 passed (1)`、`Tests 16 passed (16)`，失败 0。
- 全包测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，`Test Files 35 passed (35)`、`Tests 615 passed (615)`，失败 0。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- 仓库门禁：`node scripts/check-repo.mjs` → RC=0，`check:repo通过（扫描 22 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- 完整日志：`task-back/impl-2.3.log`；实现：`packages/dsh-open-in-editor/src/host/behaviors/last-opened-store.ts`；单测：`packages/dsh-open-in-editor/tests/host/behaviors/last-opened-store.spec.ts`。
