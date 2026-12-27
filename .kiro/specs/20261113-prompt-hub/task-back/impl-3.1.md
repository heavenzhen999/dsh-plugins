---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

# 票 3.1 整改回执（第 2 轮 · 日志语义） · 守卫流水线与错误信封

## 变更摘要

- ① 日志消息改为纯结构化字段：`dsh-prompt-hub 未预期异常 @ <path> stage=dispatch type=<错误类名>`（`cause instanceof Error ? cause.name : typeof cause`）；上下文仍为 `{ path, stage: 'dispatch' }`。删除 `describeCause`（唯一用途就是拼 `stack ?? name: message`），文件内零残留。
- ① 连带改写同一文件里三处旧口径注释（模块头、接缝文档、流水线第 3 步与 `3'.` 错误出口）：统一成「原文既不进响应也不进日志，日志只记端点 / 阶段 / 错误类名」。
- ② `src/shared/protocol.ts` 的 `internal` 注释就地改为「原文既不进响应也不进日志——日志只记错误码与阶段（设计 §Monitoring），不记模型名与凭据」，旧口径不留残句。
- ③ `tests/routes/prompts.spec.ts` 的接缝用例改成负例：`logError` 调 1 次、第二参 `{ path, stage: 'dispatch' }`、消息 `not.toContain('provider deepseek/secret-model 抛出的内部细节')` 且 `not.toContain('secret-model')`；同时保留响应 500、`code === 'internal'`、`detail` 为 `undefined`、响应体不含原文四条。
- ④ 删掉 `route-face.ts` 里 `parsed === null` 的重复判空，零行为变化。
- 改动只落在 `src/routes/shared/route-face.ts`、`src/shared/protocol.ts`、`tests/routes/prompts.spec.ts` 三个文件；未改 `tasks.md`、未建提交、未触碰 `package.json` / `pnpm-lock.yaml`（其既有改动原样保留）。

## 证据明细

### RED（断言级：先写负例断言，红因是断言不成立）

测试改完、实现未改时（import 指向已存在的 `routes/shared/route-face.ts`，故失败点只能是断言）：

```text
 × 未预期异常的日志只留结构化字段（path/stage/类名），原文既不进响应也不进日志 5ms
 FAIL  tests/routes/prompts.spec.ts > 守卫流水线 · 业务分派与错误信封 > 未预期异常的日志只留结构化字段（path/stage/类名），原文既不进响应也不进日志
AssertionError: expected 'dsh-prompt-hub 未预期异常 @ /api/dsh-promp…' not to contain 'provider deepseek/secret-model 抛出的内部细节'
 Test Files  1 failed | 6 passed (7)
      Tests  1 failed | 102 passed (103)
RED2_RC=1
```

红的那一行正是旧实现的痛处：接缝消息里带着模型名原文——正是评审要禁的东西。

### 修复后验证（两条命令输出全文追加于 `task-back/impl-3.1.log`）

```text
$ pnpm -C packages/dsh-prompt-hub test          # RC=0
 ✓ tests/routes/prompts.spec.ts (19 tests) 12ms
 Test Files  7 passed (7)
      Tests  103 passed (103)

$ pnpm exec tsc -b packages/dsh-prompt-hub      # RC=0（无输出）
```

### 语义自证（实现侧）

```text
route-face.ts:
  const kind = cause instanceof Error ? cause.name : typeof cause
  spec.logError?.(`dsh-prompt-hub 未预期异常 @ ${spec.path} stage=dispatch type=${kind}`, { path, stage: 'dispatch' })
  writePromptHubError(res, 'internal')            // 响应只有码，无 detail、无原文
```

- 全包 `rg 'describeCause|cause\.stack|cause\.message'`：`src/` 内仅 `behaviors/store.ts:255`（数据面既有写法，不属本票）；路由面零命中。
- 断言同时钉住两侧：`payload.error.detail === undefined` + `JSON.stringify(payload)` 不含 `secret-model` + 日志消息不含原文与模型名。

### 产物

| 路径 | 性质 | 变化 |
|---|---|---|
| `packages/dsh-prompt-hub/src/routes/shared/route-face.ts` | 修改 | 日志消息结构化、删 `describeCause`、删重复判空、三处注释改口径 |
| `packages/dsh-prompt-hub/src/shared/protocol.ts` | 修改 | `internal` 注释改为「原文既不进响应也不进日志」 |
| `packages/dsh-prompt-hub/tests/routes/prompts.spec.ts` | 修改 | 接缝用例改为负例断言（19 条用例不变） |
| `task-back/impl-3.1.log` | 追加 | 本轮两条验证命令完整输出 |

### 交下一票的接口面（不变）

- 3.2 / 3.3 的动作文件 `makeGuardedRoute({ path, body, shape, logError: deps.logError, dispatch })`，日志接缝签名 `(message, { path, stage: 'dispatch' }) => void` 不变，只是消息内容从此不含原文。
- 装配期 `src/index.ts` 接 `ctx.logger.warn` 时无需再脱敏——接缝出去的文本本来就只有端点、阶段与错误类名。
