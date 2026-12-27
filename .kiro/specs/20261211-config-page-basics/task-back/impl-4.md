STATUS: READY_FOR_REVIEW
TASK: 4 figma 配置面落成 `enabled` 真字段与服务端工具门控
RC: 0
EVIDENCE: RED 13 条断言失败 / 449 passed（/tmp/t4-red.log）；实现后 figma 单包 test 462 passed RC=0（/tmp/t4-green3.log）、typecheck RC=0（/tmp/t4-typecheck2.log）

## 变更摘要

- `src/shared/config.ts`：`ConfigValues` 改为 `{ enabled: boolean }`、`CONFIG_DEFAULTS` 为 `{ enabled: true }`；文件头「配置值面是空面」整段改写为「只有 `enabled` 一项」的两层启用语义（行开关管加载、本字段管工具注册）。
- `src/behaviors/config.ts`：`Config` 改为 `z.object({ enabled: z.boolean().default(CONFIG_DEFAULTS.enabled).volatile() })`（默认值指向值面真源，与仓内其它五包同款写法）；文件头改为 volatile 投影与门控口径。
- `src/index.ts`：`apply(ctx, config?)` 接收配置；`syncTools()` 按 `config.enabled.get()` 挂/摘工具（门未变不动、变化时 dispose-before-register），订阅 `ctx.on('loader/volatile-update')`，监听器 disposer 与工具 disposer 收拢进同一条 `ctx.effect`；路由注册不门控（恒注册 2 条、不随配置重挂）。
- `tests/behaviors/config.spec.ts`：schema 面（dict 恰一键、volatile 标记、default 为 true）与值面（`CONFIG_DEFAULTS` = `{ enabled: true }`、解析后 `.get()` 为 true、round-trip 保留 false）。
- `tests/tools/index.spec.ts`：新增「工具注册的服务端门控」五条（真→5 个、假→0 个且 status 路由实调回 200、真→假 dispose 一次、假→真重注册 5 个、重复触发幂等不抛错）；补「省略 config 按默认」与「卸载后再触发不产生注册」。
- `tests/shared/protocol.spec.ts`：值面断言由空对象改为 `{ enabled: true }`。
- 改动面 = 边界内 6 文件；未动 `src/client/**`、未改 `tasks.md`、未提交、无 TODO / TBD / FIXME。

## 证据明细

- RED：`/tmp/t4-red.log` RC=1，`Tests 13 failed | 449 passed (462)`，13 条均为 `AssertionError`（断言级，无收集失败）。
- 实现后 test：`/tmp/t4-green3.log` RC=0，`Test Files 18 passed (18)`、`Tests 462 passed (462)`。
- 实现后 typecheck：`/tmp/t4-typecheck2.log` RC=0。
