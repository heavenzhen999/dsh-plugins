---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 0
EVIDENCE: task-back/logs/impl-2.4-{red,green,test,typecheck,oxfmt,fmtcheck,oxlint}.log
---

# 任务 2.4 回执 · 实现连接测试（行为类，标准 RED → GREEN → REFACTOR）

## 变更摘要

两个新文件，都在 `_Boundary: Probe_` 内：

- `packages/dsh-open-design-mcp/src/behaviors/probe.ts`（新建，222 行）：落地 design.md:525–554 的 Probe 契约。唯一出口 `runProbe(ctx, server, timeoutMs = 15000, deps)`，另导出 `DEFAULT_PROBE_TIMEOUT_MS` 与注入契约 `ProbeDeps` / `ProbeServer`。**包装上游 `probeServer`，不自己实现 stdio 握手**。
- `packages/dsh-open-design-mcp/tests/behaviors/probe.spec.ts`（新建，10 例）：上游探测一律注桩，不 spawn 真实子进程、不握手、不碰真实管理器与配置。

未改 `tasks.md`、未改 `src/shared/server.ts`（只值导入 `SERVER_NAME`，类型导入 `ParsedServer` / `ProbeOutcome`）、未写 2.5 / 3.1 / 3.2 / 组件、未碰 client 半区、未提交、未跑 `pnpm check:all`。

### 1) 逐条照票面与本票事实来源

| 票面 | 落点 |
|---|---|
| 对已保存配置做一次临时建连：握手后列工具，返回工具数、工具名、端点、耗时 | `toProbeConfig()` → 上游 `probeServer` → `toOutcome()` 成功支；`toolCount = toolNames.length` 由同一数组派生，后置条件「两者一致」结构性成立；`endpoint` 取 `env.OD_SIDECAR_CLIENT_ENDPOINT`，缺省回落 `server.command`（design.md:552） |
| 默认超时 15000 ms | `DEFAULT_PROBE_TIMEOUT_MS = 15_000` 作第三参数默认值，并原样传上游 `options.timeoutMs` |
| 失败按上游 `stage` 映射；`timedOut = durationMs >= timeoutMs`，不并入 `stage` | `toOutcome()` 失败支：`stage` / `message` 原样透出，只补 `timedOut`（公式逐字照 `tasks.md:113`，上游无超时标志见 `api-findings.md` 第六项） |
| `ctx` 为入参，单测注桩、生产由装配点传入 | `runProbe(ctx, …)` 首参即 `Context`，原样交给上游；桩的调用实参在成功用例里断言 `toBe(ctx)` |
| 无论成败都清理临时进程；不触碰已注册连接 | 上游在 `finally` 内 close；包装层在 `timeoutMs` 处 `abort()` 让挂起的上游也能走到 close，并最多再等 1 s（`withDeadline`），总耗时上界 = `timeoutMs + 1 s`（design.md:548）。全程不读 `ctx.mcpManager`、不调管理器任何方法 |
| 日志只记一条，且不出现 `env` 的值 | 一次探测恰一次 `log(...)`，行内只有结论 / `stage` / `timedOut` / 耗时；`endpoint` 与失败 `message` 都可能带 env 路径，故**不入日志**（design.md:650、:679） |

### 2) 三处落地取舍

- **上游按需加载**：`await import('@deepseek-ai/dsh-mcp-client')` 放在 `runProbe` 内、`deps.probeServer` 缺省时才触发，而不是顶层值导入。原因见 `CONCERNS` 1——顶层导入会让单测解析图拖进宿主专属包（本仓未安装 `@deepseek-ai/dsh-scope`），首次 GREEN 就是被它挡住的。
- **`Config` 显式拼装**：因上游 schema 与上游模块同包（值导入即触发加载），改为字面量逐项取值，每条来源写进函数注释：`cwd` 缺省 `''`（= 管理器 `ServerEntrySchema` 默认值）、`expandTemplates: true` 与 `failOnStartupError: false`（= 管理器 `toClientConfig` 注册口径）、`closeTimeoutMs` 取 1 s 清理宽限、`toolCallTimeoutMs` 取整次预算（探测不调工具）。
- **两条兜底路径**：上游抛错 → `stage: 'connect'` + 「错误 + cause 链」摘要（`describeError` 逐层 `name: message`，层间 ` <- `，循环引用截断）；`timeoutMs + 1 s` 仍未返回 → `stage: 'connect'` + `timedOut: true` + 自拼的英文摘要（该分支只在病态上游下可达，见 `CONCERNS` 3）。

## 证据明细

### RED（先写测试、实现之前跑出的失败）

```bash
pnpm -C packages/dsh-open-design-mcp exec vitest run tests/behaviors/probe.spec.ts --maxWorkers=1
# RC=1 → task-back/logs/impl-2.4-red.log
 FAIL  tests/behaviors/probe.spec.ts
Error: Cannot find module '../../src/behaviors/probe.ts' imported from …/tests/behaviors/probe.spec.ts
 ❯ tests/behaviors/probe.spec.ts:23:1
 Test Files  1 failed (1)   Tests  no tests
```

当时 `src/behaviors/probe.ts` 尚不存在：10 条断言全部无从判定，失败原因为模块缺失（未用空壳实现顶替，避免「先绿后红」）。

### GREEN（实现到测试通过）

```bash
pnpm -C packages/dsh-open-design-mcp exec vitest run tests/behaviors/probe.spec.ts --maxWorkers=1
# RC=0 → task-back/logs/impl-2.4-green.log
 ✓ tests/behaviors/probe.spec.ts (10 tests) 27ms
 Test Files  1 passed (1)   Tests  10 passed (10)
```

### 全包、类型与格式

```bash
pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1    # RC=0 → task-back/logs/impl-2.4-test.log
#  Test Files  9 passed (9)   Tests  98 passed (98)   （88 + 本票 10）
pnpm -C packages/dsh-open-design-mcp typecheck              # RC=0 → task-back/logs/impl-2.4-typecheck.log
#  $ tsc --noEmit（无输出）
node_modules/.bin/oxfmt <本票两个新文件>                     # RC=0 → task-back/logs/impl-2.4-oxfmt.log
node_modules/.bin/oxfmt --check packages                    # RC=0 → task-back/logs/impl-2.4-fmtcheck.log
#  All matched files use the correct format. 579 files
node_modules/.bin/oxlint --config .oxlintrc.json <本票两个新文件>  # RC=0 → task-back/logs/impl-2.4-oxlint.log
#  Found 0 warnings and 0 errors.
```

### 逐条验收对照

| 票面验收 | 用例 |
|---|---|
| 成功路径 | 「返回工具数与工具名、所用端点与耗时，并按默认 15000 ms 预算调用上游」：`toEqual` 成功支四字段，并断言上游实参（`ctx` 同一对象、`transport: 'stdio'` / `serverName` / 五键 / `cwd: ''` / `expandTemplates: true`、`options.timeoutMs = 15000`、`options.signal instanceof AbortSignal`） |
| 超时路径（桩返回 `{ ok:false, stage:'connect', message:'timeout', durationMs: 15000 }`） | 「超时：由 durationMs >= timeoutMs 判定，不并入 stage」→ `{ ok:false, stage:'connect', timedOut:true, message:'timeout' }`，`toEqual` 精确断言（多出任何字段即失败） |
| 进程非零退出 | 「进程非零退出」→ `stage:'connect'`、`timedOut:false`（42 < 15000）、`message` 原样透出 |
| 另加 `stage:'list'` 映射用例 | 「stage 为 list 时原样映射」→ `stage:'list'`、`timedOut:false` |
| 超时后临时进程在 1 s 内消失 | 「超时后临时进程在 1 s 内消失」：桩只在收到 abort 时落清理标记并 resolve；断言标记恰 1 个、`cleanupAt <= resolvedAt`（清理先于返回）、`resolvedAt - startedAt < 1000`、结果 `timedOut:true`。全程 20 ms 预算，不真起 OS 进程 |
| 探测结果只记一条日志 | 「一次探测只记一条…」：成功一次后 `lines.length === 1`，再失败一次后 `=== 2`（每次恰一条） |
| 日志里不出现 `env` 的值 | 同上：对三条可辨识 env 取值（端点路径、数据目录、`OD_SESSION_TOKEN` 哨兵值）逐条断言 `not.toContain`；日志行内不含 `endpoint` 与 `message`，故不可能带出 env 路径 |
| 探测不触碰已注册连接 | 「探测不触碰已注册连接」：`ctx.mcpManager.register / list / dispose` 与 `ctx.get` 四个 spy 全部 `not.toHaveBeenCalled()` |
| 耗时 / 端点两条附加面 | 「endpoint 缺省时回落到命令路径」、「server 带 cwd 时原样传给上游」 |
| 抛错摘要（`message` = 错误 + cause 链） | 「上游抛错」：`Error('probe blew up', { cause: Error('ENOENT…') })` → message 同时含两段文本 |

### 自审

- 每条验收都是行为断言，不是脚手架：超时与 list 两例用 `toEqual` 全字段比对（多字段、少字段都红），清理例断言「先清理后返回」的时序，日志例断言次数与文本双向，隔离例断言四个入口零调用。
- 探测路径不导入也不调用管理器；`runProbe` 只经 `ctx` 透传给上游，别无他用。
- 两文件 `grep -n 'TBD\|TODO\|FIXME'` 零命中；无占位实现、无只在注释里的路径。
- `git status --porcelain -uall` 只多出本票两个新文件。

### CONCERNS（非阻断，供评审裁决）

1. **上游按需 `await import()`**：顶层值导入会让单测解析图加载 `@deepseek-ai/dsh-mcp-client` 的运行时代码，而它 import 的 `@deepseek-ai/dsh-scope` 在本仓 `node_modules` 里不存在（实测报错见 GREEN 首次尝试）。改成按需加载后单测与 typecheck 均通过；生产首次探测付一次模块解析（之后走 ESM 缓存）。若评审更希望顶层导入，则须给本包 vitest 加 `dsh-scope` 替身（`vitest.config.ts` 的 `stubs` + `tests/stubs/dsh-scope.ts`），属另一处改动面。
2. **`expandTemplates: true`**：与管理器注册口径一致（`dsh-mcp-manager` 的 `toClientConfig` 恒 `true`），故探测验的是「注册后会不会连上」。若评审认为探测不应展开模板（例如刻意只验原样命令），改一行即可。
3. **硬上限分支的合成 `stage`**：`timeoutMs + 1 s` 仍未返回时上游没有阶段可透出，包装层记 `stage: 'connect'` + 自拼英文摘要。该分支只在「abort 后上游仍不返回」的病态情形可达，本票未用假定时器构造（票据未要求，且需要额外 1 s 真实等待）；若评审要求覆盖，可补一例假定时器用例。
4. **`toolCallTimeoutMs: timeoutMs`**：探测不调工具，此字段只为满足上游 `Config` 必填；取值与整次预算同量级，不改变探测语义。
5. **日志不含失败 `message`**：这是「日志不出现 env 值」与「失败原因要可展示」两边的取舍——失败的 `message` 会带端点等路径，故只进 `ProbeOutcome`（展示归 3.4 / 3.7），日志只留阶段与耗时。
