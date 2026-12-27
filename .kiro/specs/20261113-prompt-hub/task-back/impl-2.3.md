# 票 2.3 证据 · 词库编排服务（`behaviors/prompt-service`）

## 结论

| 门禁 | 命令 | 退出码 |
|---|---|---|
| RED（断言级：类型骨架 + 行为桩，测试文件不动） | `pnpm -C packages/dsh-prompt-hub exec vitest run tests/behaviors/prompt-service.spec.ts --maxWorkers=1` | `RED_RC=1`（**20 failed** / 3 passed / 23） |
| GREEN（真实实现） | `pnpm -C packages/dsh-prompt-hub test --maxWorkers=1` | `TEST_RC=0`（6 files / **84** tests，`prompt-service.spec.ts` **23** 条） |
| 类型 | `pnpm -C packages/dsh-prompt-hub typecheck` | `TYPECHECK_RC=0` |

原始输出（真落盘，非回执转述）：

- RED：`.kiro/specs/20261113-prompt-hub/task-back/impl-2.3-red.log`
- GREEN + 类型：`.kiro/specs/20261113-prompt-hub/task-back/impl-2.3.log`

RED 分两段留证，第二段才是票面要求的「断言失败」：

1. **RED-1（测试在前）**：测试文件先落盘、被测模块尚不存在 → `Test Files 1 failed | 5 passed`，原因是无法解析 `../../src/behaviors/prompt-service.ts`。这一步只证明「测试先于实现」，不算证据主体。
2. **RED-2（断言级）**：补上**类型骨架 + 行为桩**（`list()` 恒 `[]`、三个写操作恒回 `ok` + 占位条目）后重跑，同一份测试文件得到 **20 条 `AssertionError`**，无一条是模块缺失或类型错误。3 条恰好在桩上就能过（`list` 不触发 `save`、空串清标题、源级守卫），属预期。

代表性失败：

```text
× 按 updatedAt 降序返回，与存储顺序无关：AssertionError: expected [] to deeply equal [ 'newest', 'middle', 'old' ]
× 正文为空 → invalid-entry（detail 指向 body/empty），且不落盘：AssertionError: 期望失败分支，实际成功
× 注入时钟回退时，updatedAt 不早于既有最大值：AssertionError: expected '1970-01-01T00:00:00.000Z' to be '2026-11-13T00:00:30.000Z'
× 新增 → 更新 → 删除 后重新装配读到的顺序与内容一致：AssertionError: expected [] to deeply equal [ 'a' ]
```

## 产物

| 路径 | 性质 | 说明 |
|---|---|---|
| `packages/dsh-prompt-hub/src/behaviors/prompt-service.ts` | 新建 | `createPromptService` / `PromptService` / `PromptError` / 三个结果类型；排序、时间单调、串行化写、CRUD 编排 |
| `packages/dsh-prompt-hub/tests/behaviors/prompt-service.spec.ts` | 新建 | 23 条用例（假 store 编排断言 + 真实 store 往返 + 源级守卫） |

零新增依赖：只用 2.1 的 `normalizeEntry`（值导入）、2.2 的 `StoreWriteError`（值导入）与 `PromptStore`（类型导入），`id` 缺省用全局 `crypto.randomUUID()`。未导入任何 `node:` 模块（源级守卫用例钉住）。

## Task Brief（实现前据 spec 合成）

**验收标准**

- 需求 4.2：`list()` 按 `updatedAt` 降序；`create` 后新条目在首位；`update` 刷新 `updatedAt` 后回到首位。
- 需求 4.3：更新改写正文 / 标签（以及标题）并刷新 `updatedAt`，`id` 与 `createdAt` 不变。
- 需求 4.4：`remove` 后列表不含该条、磁盘文档不留痕迹，无回收站字段、无恢复入口；再删同 id → `not-found`。
- 需求 4.1（服务层可观察面）：正文为空 / 标签超限的草稿不得落盘，回 `invalid-entry` 且 `details` 指向字段。

**完成定义**：`src/behaviors/prompt-service.ts` 提供 `createPromptService(options): PromptService`，四方法签名与设计 §Service Interface 一致；`tests/behaviors/prompt-service.spec.ts` 覆盖四种操作的顺序与幂等语义。

**设计约束**（逐条落点见下表）：编排只在服务层，不做 HTTP 解析、不碰文件系统；校验只经 `normalizeEntry`；落盘只经 `PromptStore.load/save`；`id` 创建后不变；`updatedAt` 单调不减；删除无回收站。

**验证方式**：`pnpm -C packages/dsh-prompt-hub test`（全包，`RC=0`）+ `pnpm -C packages/dsh-prompt-hub typecheck`（`RC=0`）。

## 口径裁决：需求 4.1「标题或正文为空禁止保存」 vs 需求 4.6「空标题走显示兜底」

**裁决：服务层只拒绝空正文（`body/empty`），空标题合法。** 依据四条，逐条可查：

1. 需求 4.6 为「标题为空」定义显示兜底（正文首行前 40 字符），说明该形态的条目必须能被创建——否则 4.6 描述的路径不可达。
2. 设计 §Domain Model 的不变量原文：「`title` 可为空（显示兜底在 UI 层，需求 4.6）；`body` 非空」。
3. 设计 §System Flows 剪藏时序：`POST create with body and source`，**不带标题**，走同一个 `PromptService.create`（需求 5.x）。服务层若拒绝空标题，剪藏入口直接断路。
4. 2.1 已落地的 `normalizeEntry` 正是这个口径（空标题合法、空正文 `body/empty`），而本票「校验只经 2.1」是硬约束。

因此需求 4.1 的「标题为空禁止保存」被读作 **`EntryForm` 表单层的就地提示**——设计 §Testing Strategy 把「标题/正文为空禁存」挂在 `tests/client/components/panels/entry-form.spec.tsx`（UI 票，不在本票边界内）。两处不是矛盾，而是分层：表单拦手误，服务层保证剪藏 / API 直连路径可用。已在模块 docblock 就地记录该裁决与依据。

## 用例面（`tests/behaviors/prompt-service.spec.ts`，23 条）

**列表（需求 4.2，4 条）**：降序与存储顺序无关；同 `updatedAt` 稳定保序（新增在前依赖此）；每次从存储读取、不缓存（外部改动下次可见）；`list` 不触发 `save`。

**新增（需求 4.2 / 4.1，7 条）**：置顶 + `id`/时间取注入值 + **落盘载荷也是降序**；空标题合法且存储 `title` 保持空串；空正文 → `invalid-entry` + `details=[{field:'body',reason:'empty'}]` 且零 `save`；标签超 10 → `invalid-entry`（`too-many,limit:10`）；同草稿连建两次得两个 `id`、后建在前（新增不幂等）；写失败 → `store-write-failed`（带 `path`/`operation`）且列表无幽灵条目；并发两次新增不丢条目。

**更新（需求 4.3，6 条）**：刷新 `updatedAt` + 正文/标签更新 + `id`/`createdAt` 不变 + 回到首位；未给字段保留原值（合并语义）；同一 patch 重复应用内容不变且 `updatedAt` 不减（幂等）；显式空串清标题；未知 id → `not-found` 零 `save`；patch 把正文改空 → `invalid-entry` 且原条目原样保留。

**删除（需求 4.4，3 条）**：删除后列表与落盘载荷均不含该条、载荷字符串里连 id 痕迹都没有（无回收站字段）；再删同 id → `not-found`；未知 id → `not-found` 零 `save`。

**时间单调性（1 条）**：注入时钟回退时 `updatedAt` 取既有最大值，且新条目仍在首位。

**真实存储往返（1 条）**：`os.tmpdir()` 沙箱内 `createPromptStore` 上跑「新增×2 → 更新 → 删除」，另起一个 store 实例重新装配后读到的顺序与内容一致，磁盘文本不含已删正文（证明顺序语义不只在内存里成立）。

**源级守卫（1 条）**：剥注释后断言模块源码无 `node:` 导入、无 `require(`、无 `http/https/fastify` 导入、无 `fetch(`，且确实从 `./store.ts` 取存储面（不解析 HTTP、不碰 FS 的可执行形态）。

## 设计 / 需求对照

| 条款 | 落点 |
|---|---|
| 4.1 空正文禁存（服务层侧） | `create`/`update` 先 `normalizeEntry`，`errors` 非空即 `invalid-entry`，零 `save` |
| 4.2 新增进首位、按更新时间排序 | `nextUpdatedAt` 保证 `updatedAt ≥ 既有最大` + `sortByUpdatedAtDesc([entry, ...entries])`，落盘与返回同序 |
| 4.3 更新刷新 `updatedAt` | `update` 保留 `id`/`createdAt`，`updatedAt` 取 `max(now, 既有最大)`，重新排序后落盘 |
| 4.4 删除不可恢复 | `remove` 只写剩余条目；无 `trash`/`deletedAt` 字段；二次删除 `not-found` |
| 4.5 标签上限 / 去重 | 全部委托 `normalizeEntry`（本模块无标签逻辑） |
| 4.6 空标题 + 显示兜底 | 服务层不写回标题、不产出 `displayTitle`（`PromptEntry` 无该字段），派生留给 UI |
| 设计 §Service Interface | `PromptService { list, create, update, remove }`；`CreateResult` 逐字同形；错误码取设计 §Error Handling 词表 |
| 设计 §PromptService 不变量 | `id` 不变、`updatedAt` 单调不减、降序列表、删除无回收站 |
| 设计 §PromptService 边界 | 无 HTTP 解析、无 FS：源级守卫用例钉住 |
| 设计 §Implementation Notes | 存储面装配期单例注入（本模块接 `store`）；读改写串行化 |

## 与设计的偏差（如实记录）

1. **`PromptError` / `UpdateResult` / `RemoveResult` 的形状设计未定义**——设计 §Service Interface 只给了 `CreateResult = { ok:true; entry } | { ok:false; error: PromptError }` 的示意，`PromptError` 本身只有一句「`PromptError`」词。本票按同一判别式补全：`invalid-entry` 带 `details: readonly PromptFieldError[]`，`not-found` 无附加，`store-write-failed` 带 `path` + `operation`（直接来自 2.2 的 `StoreWriteError`，满足设计 §Monitoring「host 侧日志记错误码与阶段」）。HTTP 状态码映射不进服务层（属 3.2）。
2. **`details` 用数组而非单对象**——设计 §Data Contracts 演示的是单个 `{ field:'tags', reason:'too-many' }`。一份草稿可同时踩正文与标签两条错，且 `PromptFieldError` 是 2.1 的既有联合类型；用数组可无损承载，路由侧放 `detail` 时取首条或整体放入都不会丢信息。
3. **`remove` 回 `{ ok: true, removed }`**——设计未定返回形状。回被移除条目便于路由回执 / 客户端 toast，且不构成恢复入口（服务面只有 `remove`，没有 `restore`、没有回收站）。
4. **服务层也串行化写操作**——设计把「进程内写队列」写在 `PromptStore`，但它只覆盖 `save`；「读 → 改 → 写」的窗口在服务层，两个并发新增会各读到同一份旧文档而互相覆盖。故服务层加一条 promise 链（前次失败不卡后续），并用并发用例钉住。
5. **`updatedAt` 取 `max(now, 既有最大)`**——设计只写不变量「单调不减」。该取法同时解决「时钟回退 / 同毫秒连写时新增仍须在首位」（需求 4.2），否则同毫秒两条只能靠插入序碰运气。
6. **`createdAt` 取同一时刻**——设计未区分创建与更新的初始值；创建时两者相同，符合 `updatedAt ≥ createdAt`。

## 自审

- 票面四种操作的顺序与幂等语义均有对应用例，`RC=0`；`TEST_RC=0` 覆盖全包 6 个文件 84 条，`faces-layout.spec.ts` 的共用面 / 客户端落点守卫仍绿（新文件在 `src/behaviors/`，无 `node:` 导入）。
- 无 `TODO` / `TBD` / `FIXME`；无 mock / 桩 / 假路径残留——RED 阶段的行为桩已被真实实现整份替换（`cmp` 不适用，两版为不同文件内容，已由 GREEN 全绿证明替换完成）。
- 运行时命名空间访问均为真实绑定：`StoreWriteError` 走 `instanceof`（值导入），`normalizeEntry` 为值导入，`crypto.randomUUID()` 为 Node 22 全局 API（`tsconfig.base.json` 的 `lib` 含 DOM、`types: ["node"]`，类型可用）。
- 未改 `tasks.md`、未创建提交、未越出 `behaviors/prompt-service` 边界：只新增 `src/behaviors/prompt-service.ts`、`tests/behaviors/prompt-service.spec.ts`，另有 `task-back/` 证据三份。
