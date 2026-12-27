# T07 · figma 宿主侧用例改写 — 实现记录

## Task Brief

**范围**：只改 `packages/dsh-figma-mcp/tests/behaviors/**`（除已删除的 `config.spec.ts`）、`tests/routes/**`、`tests/tools/**`、`tests/bundle-entry-id.spec.ts`。不改 `src/**`、`tests/client/**`、`tests/shared/protocol.spec.ts`。

**验收标准（逐条可观察）**

| # | 判据 | 读数 |
| --- | --- | --- |
| 1 | `pnpm -C packages/dsh-figma-mcp exec vitest run tests/behaviors tests/routes tests/tools tests/bundle-entry-id.spec.ts` `RC=0` | `RC=0`，11 文件 / 397 用例全过（`task-back/logs/T07-test.log`） |
| 2 | 上述目录与 `tests/bundle-entry-id.spec.ts` 内 `config.enabled` / `values.enabled` / `BridgeStatusSnapshot.enabled` 0 命中 | `grep` 无输出（`grep_RC=1` = 0 命中） |
| 3 | `pnpm -C packages/dsh-figma-mcp typecheck` `RC=0` | `RC=0`，0 个 `error TS`（`task-back/logs/T07-typecheck.log`） |
| 4 | `tests/behaviors/probe.spec.ts` 与 `tests/behaviors/config.spec.ts` 不存在 | `ls` 无匹配；`tools/index.spec.ts` 用 `existsSync` 锁死 config 用例不重建 |

**完成定义**：旧契约（`enabled` / `readConfig` / `CONFIG_DEFAULTS` / `probe.ts`）的断言全部退场；新契约（无 config 入参、懒挂载、6 字段、只读 `figma_status`、patch 只含 `id`/`name`）由断言证明行为，不是「能编译」。

**设计约束（design.md / requirements.md 原编号）**

- 4.1 / 4.3 / 4.6：`BridgeStatusSnapshot` 恰 6 字段、无 `enabled`；包根无 `Config` 再导出；协议旧字段在测试字段断言中 0 残留。
- 4.5：patch 插入行只含 `id` / `name`，`insert.config` 0 命中。
- 5.1 / 5.5：包加载即注册 5 工具与技能，注册不以配置字段为门；行关闭期间整包不加载（测试面以「无 enabled 门」表达）。
- 5.2 / 5.3：加载后未调用工具前零 spawn；`figma_status` 只读零 spawn；首个需要桥的工具调用挂载且同生命周期只起一个客户端。
- 5.4 / 5.6 / 5.7：probe 复用常驻客户端；挂载失败不抛、原因落状态面；dispose 释放。
- 3.1（背景）：行槽 key 形态不影响本票测试面。

**验证方式**：收窄目录 `exec vitest run` + 整包 `typecheck` + 三条 grep 静态读数。

## RED 证据（改前）

命令与失败摘录（完整日志 `task-back/logs/T07-test-RED.log`、`T07-typecheck-RED.log`）：

```
tests/bundle-entry-id.spec.ts > cordis.patch.yml 的 insert.config 与 CONFIG_DEFAULTS 锁步（单键 enabled）
tests/routes/index.spec.ts  > status 的 enabled 取配置即时值（优先于快照缓存）
tests/tools/index.spec.ts   > 组合根再导出设置表单 schema 与默认值真源
tests/tools/index.spec.ts   > 未传 config 时按 schema 默认值装配（未启用：不造桥、不注册工具…）
tests/tools/index.spec.ts   > enabled 翻转触发重挂，旧桥客户端被释放
tests/tools/index.spec.ts   > 工具注册跟随启用开关（EnableLifecycle）… （5 条）
tests/tools/tool-registry.spec.ts > figma_status：ping 失败也照常返回快照（状态工具本身不失败）
  AssertionError: expected 'ready' to be 'unmounted'
tests/tools/tool-registry.spec.ts > figma_status：插件未连接（isError 文本）→ 快照 state 记为 plugin-disconnected
  AssertionError: expected 'ready' to be 'plugin-disconnected'
```

RED 读数：`Test Files 4 failed | 7 passed (11)` / `Tests 16 failed | 390 passed (406)`；`typecheck RC=2`，`29 error TS`（全部落在本票文件面：`tests/bundle-entry-id.spec.ts`、`tests/routes/index.spec.ts`、`tests/tools/index.spec.ts`、`tests/tools/tool-registry.spec.ts`）。

失败原因均为「测试仍在断言旧契约」（`enabled` / `readConfig` / `CONFIG_DEFAULTS` / `figma_status` 触发 ping），未改 `src/**` 使其变绿。

## GREEN 证据（改后）

```
$ pnpm -C packages/dsh-figma-mcp exec vitest run tests/behaviors tests/routes tests/tools tests/bundle-entry-id.spec.ts
 Test Files  11 passed (11)
      Tests  397 passed (397)
RC=0

$ pnpm -C packages/dsh-figma-mcp typecheck
$ tsc --noEmit
RC=0

$ grep -rn 'config\.enabled\|values\.enabled\|BridgeStatusSnapshot\.enabled' \
    packages/dsh-figma-mcp/tests/behaviors packages/dsh-figma-mcp/tests/routes \
    packages/dsh-figma-mcp/tests/tools packages/dsh-figma-mcp/tests/bundle-entry-id.spec.ts
（无输出，grep_RC=1）
```

用例数从 406 → 397：删除 9 条 `enabled` 翻转/启停门用例，新增懒挂载、`figma_status` 零 spawn、并发合并、6 字段键集、patch 键集等断言。

## 改动逐文件

### `tests/tools/index.spec.ts`（重写）

- harness 删 `initial.enabled` / `config` / `values` / `emit`：`apply(ctx)` 只收 1 参（`expect(apply.length).toBe(1)`），不传 config 不抛。
- 删 `Config` / `CONFIG_DEFAULTS` import 与「组合根再导出 schema」用例；改为动态 import 断言包根无 `Config` 导出 + `tests/behaviors/config.spec.ts` 不存在。
- 删全部 `enabled` 门与翻转用例（9 条），改为：
  - 加载即注册 5 工具 + 审批钩子 + 2 路由，未调用前 `hoisted.clients` / `calls` 均为 0；
  - `figma_status` 未挂载时回 `unmounted` 的 6 字段快照，零 spawn（承接 4 号票追加项）；
  - `figma_files` 首次调用懒挂载，只 spawn 1 个客户端且 ping 恰 1 次；后续调用复用；
  - 并发 `figma_files` + `figma_read` 只 spawn 一次；
  - disposer 收拢：2 路由注销 + 5 工具注销 + 桥 `dispose` 恰 1 次；
  - 技能恒注册（有 / 无 skills 服务两侧），且不触发挂载。

### `tests/routes/index.spec.ts`

- `SNAPSHOT` 删 `enabled`，键序改为 6 字段。
- `makeDeps` 删 `readConfig` 替身；非 loopback 用例改为断言「不读挂载快照、不探测」（`statusReads=0`、`probed=0`）。
- status 用例：响应键集恰 6 个且无 `enabled`；新增「逐请求现取挂载快照，不做字段覆盖」（两次请求返回两份不同快照，`reads=2`）。
- 删「enabled 取配置即时值」用例；test 路由用例标题改为「走挂载面 probe（恰一次）」，正文保留 `probed=1`。

### `tests/tools/tool-registry.spec.ts`

- `SNAPSHOT` 删 `enabled`。
- `figma_status` 三条旧用例改写为：
  - 原样返回 `deps.status()` 的 6 字段快照，`deps.call` 零调用；
  - `unmounted` 读数照常透传，零调用（只读、不触发挂载）；
  - `plugin-disconnected` 读数照常透传，零调用（不 ping、不探测）。

### `tests/bundle-entry-id.spec.ts`

- 删 `CONFIG_DEFAULTS` import 与「`insert.config` 与 `CONFIG_DEFAULTS` 锁步」用例。
- 新用例：patch 子键逐项读出恰为 `['id', 'name']`；`^\s*config:` 0 命中、`enabled` 0 命中；保留 `token` / `proxy` 负例。

## 未改动但已满足的票面项

- `tests/behaviors/mount.spec.ts`：4 号票提交时已按新契约重写，本票核对覆盖「懒挂载 / 并发合并 / 状态区分（四态 + `dependency-missing`）/ 失败不抛 / dispose 复位 / probe 复用同一客户端」全部在场，无需再改。
- `tests/behaviors/probe.spec.ts`：4 号票已删除（逻辑归 mount），`ls` 无残留。

## CONCERNS

1. `src/tools/shared/tool-map.ts` 的 `mapCall('figma_status')` 仍映射 `ping + list_files`，但 `runOnce` 在映射前已 `return statusResult(deps)`，该分支在运行期不可达；`tests/tools/shared/tool-map.spec.ts` 仍断言它（纯函数层面成立）。属 `src/**` 死映射，不在本票边界，未改。
2. 任务票面把 `mount.spec.ts` / `probe.spec.ts` 划给 7 号票，实际由 4 号票同票完成；本票只做核对，未产生改动。
