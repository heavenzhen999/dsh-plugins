---
STATUS: READY_FOR_REVIEW
TASK: 2.5
RC: 0
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-2.5-red.log, impl-2.5-red-dispose.log, impl-2.5-green-dispose.log, impl-2.5-mutation.log, impl-2.5-green.log, impl-2.5-typecheck.log, impl-2.5-oxfmt.log
---

# 任务 2.5 回执 — 实现注册器（Registration）

## 变更摘要

本票落注册器的写路径，两处包内文件（均为新增，未改任何既有文件）：

| 文件                                                                | 作用                                                                          |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `packages/dsh-open-design-mcp/src/behaviors/registration.ts`        | `mountServer(ctx, server)` + `MountResult`：唯一持有 disposer 的注册/注销路径 |
| `packages/dsh-open-design-mcp/tests/behaviors/registration.spec.ts` | 11 条单测，管理器全部以桩替换                                                 |

实现要点（逐条对应 `tasks.md:121–122` 与 `design.md:458–481`）：

1. **先注销再注册**：模块级 `active: Registration | null` 持有上一次的注册；`mountServer` 在调用
   管理器注册入口**之前**落掉旧注册——管理器对同名注册同步抛错
   （`mcp-manager: server "<name>" is already configured or registered`，`task-back/api-findings.md`
   第二项），留着旧注册必然撞自己的名字。`dispose` 落定后把 `active` 置空（「注销后不再持有引用」）。
   **清场不破坏「不抛错」**：旧 disposer 抛错由 `disposePrevious()` 就地捕获，本次注册照常进行，
   错误并入本次那唯一一条日志（`previousDisposeFailed=…`）。
2. **只传五键**：`toEntry` 产出 `transport`（恒 `stdio`，解析侧只认 stdio 条目）/ `command` /
   `args` / `env` / `cwd`。`name` 只走 `register(name, entry)` 第一个参数（entry 不接受 `serverName`），
   派生展示字段 `scriptPath` / `dataDir` 不进 entry；`cwd` 缺省传 `''`，与管理器 schema 默认值同值。
3. **失败原样透出、不抛错**：管理器缺席 → 固定文案（含 `mcp-manager` 字样）；管理器抛错 → 取
   `error.message` 原文进 `{ ok:false, message }`，不包装成「未知错误」。
4. **幂等 disposer**：`createRegistration` 先置 `live = false` 再调管理器侧 disposer，第二次调用
   是空操作，管理器侧副作用只有一次；该守卫由测试对管理器侧 disposer 的**调用计数**钉住（见下）。
5. **日志纪律**：每次 `mount` 恰一条——成功 `ctx.logger.info('open-design register: ok name=…')`，
   失败 `ctx.logger.warn('open-design register: failed name=… reason=…')`；两行都不含 `env` 取值
   （键名可以），对应 `design.md:650`、`:679`。
6. **模块级状态的边界**：`active` 的注释写明前提「单进程单 manager」——插件在一个 profile 进程里
   只装一份、管理器只有一个、name 恒为 `SERVER_NAME`；两个独立 manager 共进程时会互销，当前部署
   形态不可达，故不为它加 manager 键。

未触碰：`src/shared/server.ts`、`src/shared/paste.ts`、`tasks.md`、`src/index.ts`（装配归 3.1），
未提交。

## 证据明细

### RED（先写测试再写实现）

首轮：实现为恒失败空壳时全红——
`vitest run tests/behaviors/registration.spec.ts --maxWorkers=1` → RC=1，`10 failed (10)`，首条为
断言级 `expected false to be true`（`impl-2.5-red.log`）。

本轮整改：#2 的新用例在旧实现（清场在 try/catch 之外）下必红——
同一命令 → RC=1，`1 failed | 10 passed (11)`，失败即「旧 disposer 抛错时 `mountServer` 同步抛出」
（`impl-2.5-red-dispose.log`）。

中间一次失败（诚实记录）：`impl-2.5-green-dispose.log` 是「实现已改、但新用例的桩有缺陷」的运行
（RC=1）。缺陷在测试侧：桩的 disposer 实现是 `delete`，用 `mockImplementationOnce(() => { throw })`
覆盖后条目不再被删，第二次注册因条目残留撞同名 → `ok:false`。改为「条目已清、销毁时抛错」的形态
（注销失败的实形）后转绿。

### GREEN（实现后全绿）

```
pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1        → RC=0
  Test Files  10 passed (10) / Tests  109 passed (109)
  ✓ tests/behaviors/registration.spec.ts (11 tests)
```

```
pnpm -C packages/dsh-open-design-mcp typecheck                  → RC=0（tsc --noEmit 无输出）
node_modules/.bin/oxfmt <两个文件>                               → RC=0
node_modules/.bin/oxfmt --check packages                         → RC=0（581 files，零命中）
```

日志：`impl-2.5-green.log`、`impl-2.5-typecheck.log`、`impl-2.5-oxfmt.log`。

### 变异自证（幂等守卫确实被钉住）

删除 `registration.ts` 中 `dispose: () => {` 之后的 `if (!live) return` 一行，重跑本票用例：

```
× dispose 幂等：调两次不抛错，管理器侧的注销副作用只发生一次
Tests  1 failed | 10 passed (11)        （impl-2.5-mutation.log）
```

只有幂等这一条变红（其余 10 条仍绿），证明「桩的 `delete` 天然幂等」不再兜住守卫；随后原样插回
该行（脚本内 `assert` 复原并复核计数），全量套件回到 109 绿。

### 逐条验收 ↔ 用例

| 验收（tasks.md:123）  | 用例                                                              | 断言要点                                                                                                                                                                      |
| --------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 注册参数恰好五键      | 「注册参数恰好是五个注册键…」                                     | `expect(entry).toEqual({transport,command,args,env,cwd})`（非 `toMatchObject`）+ `Object.keys(entry).sort()` 恰为五键；入参自带 `scriptPath` / `dataDir` / `name`，多一键即红 |
| `cwd` 缺省            | 「条目缺 cwd 时传空串…」                                          | `entry.cwd === ''` 且仍是五键                                                                                                                                                 |
| 同名冲突透传          | 「同名冲突：管理器抛出的文本原样进 message…」                     | `expect(result.message).toBe('mcp-manager: server "open-design" is already configured or registered')`；管理器既有条目以 `toBe` 原对象核对未被改动                            |
| 管理器缺席            | 「管理器缺席：回可读文案、不抛错、不误报成功」                    | `ok === false`、`message` 含 `mcp-manager`、调用不抛错                                                                                                                        |
| 连续两次 mount        | 「连续两次 mount：旧 disposer 恰好调用一次…」                     | 首次注册的 disposer `toHaveBeenCalledTimes(1)`、`entries.size === 1`、条目命令已换新值                                                                                        |
| dispose 幂等          | 「dispose 幂等：调两次不抛错…」                                   | 两次调用不抛错，且管理器侧 disposer 的**调用计数恰为 1**（`toHaveBeenCalledTimes(1)`）；条目与 disposer 表均清空                                                              |
| 旧 disposer 抛错      | 「旧 disposer 抛错时仍返回 ok:true…」                             | 清场报错仍 `ok:true`、`entries.size === 1`、新命令生效；本次 mount 日志恰 1 条且含 `dispose boom`                                                                             |
| 注销后再 mount 不重放 | 「第二次 mount 在旧注册已注销后不再重复注销」                     | 注册调用数 +1，`entries.size === 1`                                                                                                                                           |
| 日志恰一条且无 env 值 | 「一次成功的 mount 恰一条日志…」/「一次失败的 mount 恰一条日志…」 | 成败两支各恰 1 行，且每行都不含 `OD_DATA_DIR` 的值与端点值                                                                                                                    |

### 自审

- 无 `TODO` / `FIXME` / `TBD` 残留（`rg` 零命中）；无 mock 实现、无假路径。
- 「不抛错」现在覆盖三条路径：管理器缺席、管理器抛错、旧 disposer 抛错，各有用例。
- 运行时访问均有真实绑定：`ctx.get('mcpManager')`（cordis `get(name, strict)` 取不到即回
  `undefined`）、`ctx.logger.info/warn`（cordis `LoggerService` 的 severity 方法）。
- 无新增运行时依赖、无打包假设变更（测试只注入桩，不 spawn 进程）。
- 越界检查：`git status --porcelain -uall` 的代码面只有两个新增文件。

## 给评审的提示

1. 清场失败的处置是「记日志、继续注册」而非「放弃本次注册」：用户点保存不应因为一次注销报错而
   白做；若注销其实没清干净（管理器侧仍留着条目），随后的 `register` 会撞同名冲突并把管理器原文
   作为失败原因透出，不会静默成功。
2. 新用例的桩有两个形：默认 `delete`（正常注销）、`mockImplementationOnce` 里「先删表再抛错」
   （注销报错的实形）；两者都不改 `makeManager` 的真实同名判定，冲突路径仍由真桩自身的
   `entries.has` 触发。
