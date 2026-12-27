---
STATUS: DONE
TASK: 4 figma 配置面落成 enabled 真字段与服务端工具门控
VERDICT: APPROVED
EVIDENCE: task-back/review-4.md
---

## 变更摘要

任务 4 的五类改动全部落地，且都在 `_Boundary: figma 配置面（shared / behaviors / index）_` 内：`src/shared/config.ts`、`src/behaviors/config.ts`、`src/index.ts` 加三份对应测试，共 6 文件；`packages/dsh-figma-mcp/src/client/**` 零改动（`git status --porcelain` 无命中）。核心判据逐条实核通过：

1. **门控范围**（需求 4.5）：`syncTools()` 只包住 `registerFigmaTools`；`makeRoutes(routeDeps).routes.map(…register)` 在 effect 内无条件执行，`loader/volatile-update` 的监听器只调 `syncTools()`，不碰路由。测试不只断言路由表，还用真实 `IncomingMessage` / `ServerResponse` 走了一次 status handler，断言 200 与 `state === 'unmounted'`。
2. **重挂正确性**：单一机制 `disposeTools` 游标 + `syncTools()`（门未变不动、变化时 dispose-before-register），与 `packages/dsh-open-in-editor/src/index.ts` 的 `sync()` 同构；订阅点同为 `ctx.on('loader/volatile-update')`，未自创第二套。监听器 disposer 被取到（`off`）并在 effect 清理中调用，其后 `h.emit` 断言 `definitions` 仍 5、`liveTools` 为空，覆盖「卸载后不再触发」；dispose 侧 `disposeTools` 回置 undefined，故重复触发不重复注册/不重复 dispose。
3. **三处口径**：`ConfigValues = { enabled: boolean }`、`CONFIG_DEFAULTS = { enabled: true }`、schema `.default(CONFIG_DEFAULTS.enabled).volatile()`，运行期钉住在 `tests/behaviors/config.spec.ts`（`dict` 键恰一项、`meta.volatile`、`meta.default === true`、round-trip 保留 false）。三个文件头的「配置值面是空面 / 空 schema / 不再有第二个开关」旧话均已就地改写，`rg '空面|空 schema|空对象|无字段|第二个开关'` 在改动文件零命中，无新旧并存。
4. **RED 有效**：`/tmp/t4-red.log` 为 `Test Files 2 failed | 16 passed (18)`、`Tests 13 failed | 449 passed`，13 条均在用例体内失败（含 [6/13]、[8/13] 两条 TypeError），不存在测试收集失败。
5. **无客户端夹带**：`src/client/**` 零改动；客户端既有用例（register 4 + settings-card 19）在绿测中照常通过。

非阻塞发现三条（均不构成拒绝理由）：

- **Suggestion**：`task-back/impl-4.md` 证据节写「13 条均为 `AssertionError`」不准确——实为 11 条 `AssertionError` + 2 条 `TypeError`（`parse(...).enabled.get is not a function`、`Cannot read properties of undefined (reading 'get')`）。两者同属用例体内失败，RED 结论不变，建议回执口径改为「13 条均为用例体内失败」。
- **FYI**：`design.md` 与 `tasks.md` 写的是字面量 `.default(true)`，实现落成 `.default(CONFIG_DEFAULTS.enabled)`。取值等价，且与仓内 `dsh-ui-plus` / `dsh-open-in-editor` / `dsh-session-notification` 等包同款（默认值单一真源），并由 schema 默认值断言兜住，属可接受落法而非静默换设计。
- **Suggestion**：`src/index.ts` 的 `VolatileConfigSeam` 手工声明 `{ enabled: { get(): boolean } }`，与 schema 输出无静态咬合；将来加第二个字段时此处不会报错，只能靠 `tests/behaviors/config.spec.ts` 的 dict 键断言从测试侧兜住。

## 证据明细

- 改动面：`git status --porcelain` = 6 个 `M`（3 src + 3 tests）+ 未跟踪 `task-back/impl-4.md`；`git diff --stat` 296 insertions / 59 deletions。
- 绿测证据新鲜度：`/tmp/t4-green3.log` mtime 15:20:22 晚于全部改动文件的最新 mtime（`tests/tools/index.spec.ts` 15:20:19），故未重跑全量；日志尾部 `Test Files 18 passed (18)` / `Tests 462 passed (462)`，含 `tests/tools/index.spec.ts (18 tests)`。
- typecheck：`/tmp/t4-typecheck2.log` 为 `$ tsc --noEmit` 且无错误输出（mtime 同 15:20:22）。
- RED 明细：`/tmp/t4-red.log:83-336`，13 个 `[n/13]` 块，文件名与用例名与新增四类用例逐条对应。
- 门控代码位置：`packages/dsh-figma-mcp/src/index.ts` 的 `toolsEnabled` / `syncTools` / effect 内 `syncTools()` + 路由注册 + `off` 清理；路由不门控的可观察证据在 `tests/tools/index.spec.ts` 的「enabled 为假 → 0 个工具，但两条路由仍注册且状态查询可答」与「真→假切换」两条。
- 模式对照：`packages/dsh-open-in-editor/src/index.ts:94-107`（`sync()` + `events.on('loader/volatile-update')`）与 `packages/dsh-open-design-mcp/src/index.ts`（`.volatile()` 字段经同一事件重判）；figma 未引入另一套事件入口。
- 工具 disposer 语义：`packages/dsh-figma-mcp/src/tools/index.ts:69-85`（disposers 含 `wireWriteApproval`，逆序释放、幂等），故重挂不叠加第二份 pre-execute 钩子；测试断言重注册后 `tools/pre-execute` 仍恰 1 次。
- 占位/密钥检查：改动文件 `rg 'TODO|TBD|FIXME|HACK|XXX'` 与 `rg -i 'api[_-]?key|secret|token|password|bearer '` 均零命中。
- 需求面：需求 4.5 三条（假时 0 个、路由仍答状态查询、真+保存后重注册 5 个）逐条有对应断言；需求 3.1 的卡内表达式由票 5.2 / 5.3 承接，本票只供字段面，不越界。
