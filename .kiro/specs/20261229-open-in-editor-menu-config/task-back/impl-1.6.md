---
STATUS: READY_FOR_REVIEW
TASK: 1.6
RC: typecheck=0 test=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.6.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.6-red.log
---

## 变更摘要

- `packages/dsh-open-in-editor/src/host/index.ts`（修改）：删除菜单开关 OR 门 `menuInjectionEnabled`、`disposeRoutes` 重挂逻辑与 `VolatileUpdateBus`（`loader/volatile-update`）订阅；`makeRoutes` 改为在单个 `ctx.effect(..., 'open-in-editor: routes')` 内注册一次，卸载时依次释放两条路由。`editorRuntime` / `iconStore` / `lastOpenedStore` 的装配位置与 `last-opened-store` 的幂等关闭 effect 原样保留，模块根 `export { Config }` 不变。
- 同文件 `apply` 仍收 `(ctx, config)` 两参，但配置取值不再参与挂载，故入参改名 `_config`（未使用参数不以 `config` 命名，否则 `eslint(no-unused-vars)` 报错），并同步 TSDoc 与两处注释（去掉「按设置重挂」「路由按设置重挂不重建」的过时表述）。
- `packages/dsh-open-in-editor/tests/host/behaviors/index.spec.ts`（修改）：`makeFakeContext` 去掉 `emit` / `handlers`（已无订阅可触发），只保留 `on` 记录事件；路由用例改为「路由常驻注册与释放」四例——三开关（含 `showCopyDirectory`）全关仍注册两条路由且可达、开关取值变化不重挂（注册次数与可达性均不变）、卸载释放两条路由且重复卸载幂等、模块根 `Config` 仍解析四键且全关取值不阻止注册；「只订阅 loader/volatile-update」用例改为断言零订阅；「volatile 重挂路由不重建存储」改为「开关变化不重挂路由、不重建存储」（句柄保持、记录仍可读、卸载关闭一次）。
- 边界：仅改 `_Boundary: HostCompositionRoot_` 的实现与其 host 测试两文件；未动客户端设置卡与菜单贡献，未改共享包，未引入 feature flag，未改 `tasks.md`，未创建提交。

## 证据明细

- TDD RED：`.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.6-red.log`；先落测试（实现尚未修改）后 `vitest run tests/host/behaviors/index.spec.ts --maxWorkers=1` RC=1，`Test Files 1 failed (1)` / `Tests 3 failed | 7 passed (10)`（`Start at 20:02:13`）。失败签名两类，均为旧门控/旧订阅的行为差异：`AssertionError: expected "vi.fn()" to be called 2 times, but got 0 times`（三开关全关 → 零注册；`Config` 全关取值 → 零注册），`expected [ 'loader/volatile-update' ] to deeply equal []`（仍在订阅 volatile 变更），既有 7 条（inject 面、存储装配与降级等）保持绿。
- TDD GREEN：改实现后同命令 RC=0，`Test Files 1 passed (1)` / `Tests 10 passed (10)`（`Start at 20:03:18`）；随后仅改两处注释，再跑同命令仍 RC=0 / `10 passed (10)`，`pnpm -C packages/dsh-open-in-editor typecheck` RC=0（仅 `$ tsc --noEmit` 一行输出，无诊断）。
- 全包测试 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`：RC=1；37 个测试文件 36 通过、688 条用例 685 通过。3 条红点全在 `tests/client/components/settings/open-in-editor-fields.spec.ts`（「字段数 = 配置项数 = 2」「字段名与包内配置键逐字一致」「默认值表两键全 true」），属 1.2 扩键遗留、由 3.2 / 3.3 的 `fields.ts` 接线承接，本票边界外且未越界修改（与本票改动前后一致）。
- 静态自查：两个改动文件 `oxlint --config .oxlintrc.json --format=unix --deny-warnings` RC=0，无诊断。
- 可观察完成：三开关全关时 `GET /editors` 与 `POST /open-editor` 两条路由仍注册且可达（用例断言 `routes` 集合恰为两条面路径且卸载前 `reachable` 为真），设置卡探测路径不再受菜单开关影响；卸载后两条路由一并释放、重复卸载不二次释放；`/editors` 的读写语义、最近打开项存储的单次装配与关闭语义在用例中复验不变。
- 两份日志内宿主绝对路径按仓规范改写为 `~/...`。
