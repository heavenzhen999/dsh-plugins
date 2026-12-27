---
STATUS: DONE
TASK: 4.1
RC: 0
EVIDENCE: task-back/spike-llm.md
---

## 变更摘要

- 结论：**可用**。`LlmRuntime.stream(options: GenerateOptions)` 自带「解析 adapter → 解析 model → 落地默认/校验 → 派发」全链，手搓 `GenerateOptions` 一次 `for await` 即可聚合出单轮文本，无需 `prepareCall` / `resolveCallConfig` 参与调用路径。
- 可用性探针（4.2）用 `listProviders()` + `resolveModelInfo(provider, model, signal)`：未知 provider 抛 `NO_ADAPTER`、未知 model 抛 `UNKNOWN_MODEL`，两者都是 reject 而非空数组。
- `AbortSignal` 走 `options.signal` 一条路：进入 adapter 的 `prepareCall` 与 stream 派发；中止落成 `finish.reason = { kind: 'aborted', failure }`，不抛。
- 全部错误（含 adapter throw、迭代 throw）被归一成**终止性 `finish` 分片**，`failure.code` 即 `LLM_FAILURE_CODES` 的键，4.4 直接按它映射。
- 宿主 `stream` **不自动重试、不加超时**：超时须由调用方自带 signal。`retryPolicy` 只是随 `prepareCall` 返回的元数据，`stream` 路径上无人消费。
- 本票零源码改动，交付物只有本文件（见文末 `git status --porcelain`）。
- 4.3 的遗留决策（本票不解决）：`@deepseek-ai/dsh-llm` 的类型只能 `import type`，且 `packages/dsh-prompt-hub/package.json` 目前没有这条依赖——取值 import 会把宿主包内联进产物（cost-panel 先例），4.3 需在「加 devDep 类型依赖」与「结构化最小面」间二选一。

## 证据明细

### 0. 结论站队

**可用**：宿主存在完整、可单轮聚合的 LLM 调用面。4.2–4.5 按「先探可用性、再单轮 stream、再按 `failure.code` 映射」的正常路径实现，**不需要**走「润色整体降级为不可用」的分支；降级只保留「`ctx.llm` 未挂载 / provider/model 无效」这一条真实可达的 `model-unavailable` 分支（design.md §Host / Model / PolishService，`design.md:386-393`；requirements 6.4）。

对应设计声明：LLM 只经宿主 `ctx.llm`、不自建 client 侧适配层（`design.md:43-51` 的 Allowed Dependencies，第 46 行；`design.md:389`、`design.md:416` 的「调用面由前置 spike 决定」）。本票结论正是那条待验证项的答案。

### 1. 取证来源（按优先级）

| 来源 | 状态 | 用途 |
|---|---|---|
| DSH 宿主 checkout `packages/llm/llm/src/index.ts`（1237 行） | 可读，全文只读 | 主证据，下列行号均指此文件 |
| 已安装 `node_modules/.pnpm/@deepseek-ai+dsh-llm@0.1.1-rc.2_*/node_modules/@deepseek-ai/dsh-llm/lib/types/*.d.ts` | 可读 | 交叉核对 `0.1.1-rc.2` 的公开面与 `declare module` 绑定 |
| 本 worktree `packages/dsh-cost-panel/src/index.ts`、`packages/dsh-git-worktree/{src,package.json}` | 可读 | 「插件如何拿到宿主服务」的仓内先例 |
| 宿主 `packages/llm/llm/src/{types,call-config,error,message,assembler}.ts` | 可读 | 类型定义溯源 |

注：本 worktree 根 `node_modules/@deepseek-ai/` 不存在（只有 `node_modules/.pnpm/` 与各包私有 `node_modules/`），`rg -l 'class LlmRuntime' node_modules/@deepseek-ai` 无可搜目标，故直接采用票面点名的宿主路径（第 1 优先来源未被替换，第 2 条只是并行核对）。

### 2. 面清点：签名与语义（每条附行号）

| 面 | 签名 | 行号 | 语义判定 |
|---|---|---|---|
| `stream` | `stream(options: GenerateOptions): AsyncIterable<StreamChunk>` | `index.ts:1185-1187` | **可用**。同步返回 `AsyncIterable`，无 `@Remote`（`:1174-1184` 的注释亦只描述 host 内消费），故只能在宿主进程里调用 |
| `streamWithRegistration` | `private`（`ctx.waterfall(this, 'llm/stream', options, …)`） | `index.ts:1189-1199` | 所有 stream 调用都过 `llm/stream` waterfall；宿主侧监听方可能记录请求（含 provider/model），「不落模型名」只约束本插件自己的日志与响应 |
| `adapterStream` | `private async *`，`prepared` 缺省时**自己**做解析 | `index.ts:1083-1172` | 关键证据：`prepared === undefined` 分支内联 `adapter.prepareCall(provider, model, options.signal)` → `normalizeModelInfo` → `resolveCallWithInfo(options, modelInfo)` → `dispatch`（`:1094-1098`），即 `stream` 单调用即等价于「prepareCall + resolveCallConfig」两件 |
| `prepareCall` | `prepareCall(config: LlmCallConfig, signal?: AbortSignal, configure?: ConfigureCall): Promise<PreparedLlmCall>` | `index.ts:975-1033` | 可选前置面。返回的一次性句柄带 `config` / `retryPolicy` / `modelInfo` 与 `stream(options)`（`:1004-1031`）；`INVALID_PREPARED_CALL` 守「只能派发一次」与「config 必须等于已解析值」（`:1015-1023`）。**本特性不需要**：多一层句柄却不提高能力 |
| `resolveCallConfig` | `resolveCallConfig(config: LlmCallConfig, signal?: AbortSignal): Promise<LlmCallConfig>` | `index.ts:913-915` | **不进调用路径**。文档明说「standalone query does not bind a later dispatch」（`:906-908`），只做「默认物化 + reasoning effort 校验」（`resolveCallWithInfo` `:927-961`），单独调用拿到的 config 仍要再传一次给 `stream`，属多余往返 |
| `listProviders` | `@Remote listProviders(): LlmProviderInfo[]` | `index.ts:497-501` | 同步、按注册顺序返回 `{ id, name }`（`types.ts:230-235`）；`id` 即 `GenerateOptions.provider` 的路由键 |
| `listConfigurableProviders` | `@Remote listConfigurableProviders(): LlmConfigurableProvider[]` | `index.ts:569-572` | 只读目录面（含**未激活**的 dormant 路由）。`displayName` 在此（`types.ts:252-263`）——design 的「provider 显示名真源」指的正是这一条（`design.md:388`） |
| `listModels` | `async listModels(provider: string): Promise<LlmModelInfo[]>` | `index.ts:733-764` | 列举某 provider 的 catalog；provider 未注册时经 `registration()` 抛 `NO_ADAPTER`（`:1035-1039`）；metadata 非法/重复抛 `INVALID_CATALOG`（`:748`）。**不含**「这个 model 是否真能解析」的判断（`:766-769` 注释：catalog membership is advisory） |
| `resolveModelInfo` | `async resolveModelInfo(provider, model, signal?): Promise<LlmResolvedModelInfo>` | `index.ts:775-781`（实现 `:783-790`） | **4.2 的正解**：未知 provider → `NO_ADAPTER`（`:1037`）；adapter 不认识该 model → adapter 抛 `UNKNOWN_MODEL`（宿主内实例：`packages/llm/llm-pi-ai/src/adapter.ts:330`）。两件都是 reject |
| `LlmRuntime` 类体起点 / 服务名 | `export class LlmRuntime extends TypertRemoteService`，`super(ctx, 'llm')` | `index.ts:369`、`:377-379` | 服务名 = `llm`，故 `ctx.llm` / `ctx.get('llm')` |
| 远程面清点 | 仅 3 处 `@Remote`：`listProviders:497`、`listConfigurableProviders:569`、`remoteDiscoverModels:657` | `index.ts` | `stream` / `listModels` / `resolveModelInfo` / `resolveCallConfig` / `prepareCall` **均不在远程面**，印证 design「client 一律走本包 host 路由」 |

### 3. 步骤化调用序列（可用路径）

**步骤 1 — 拿到 `ctx.llm`（惰性、可缺省）**
仓内先例不是 `inject`，而是**惰性 `ctx.get` + 结构化最小面断言**：`packages/dsh-cost-panel/src/index.ts:175-181`（`credentials` 缝）、`:193-199`（`settings` 缝），两处都带注释说明「加载期可能尚未挂载，故读取延迟到调用时」。照抄形态：

```ts
const llmSeam = () => { try { return ctx.get('llm') as LlmSeam | undefined } catch { return undefined } }
```

返回 `undefined` 即润色不可用（`model-unavailable`，非重试）。**不要**把 `llm` 写进 `inject`：`packages/dsh-prompt-hub/src/index.ts:14,36` 目前 host 侧零服务依赖，硬 inject 会让插件在未装 llm 的 profile 下加载失败，与 requirements 6.4「不静默失败、指引设置卡」冲突。

**步骤 2 — 解析 provider/model 可用性（4.2 的判据）**

1. `listProviders()` → `LlmProviderInfo[]`（`:498`）；`provider` 不在返回的 `id` 集合内 → 不可用。
2. `resolveModelInfo(provider, model, signal)`（`:775`）→ 成功即「provider 有效且 model 可解析」；reject 且 `code ∈ {NO_ADAPTER, UNKNOWN_MODEL}` → 不可用。**不要**用 `listModels` 的成员判断代替：catalog 是 advisory（`:766-769`），会给出假阴性/假阳性。
3. （可选）`listModels(provider)`（`:733`）仅供设置卡/下拉渲染，不参与判定。

实参形状：`provider: string`、`model: string`、`signal?: AbortSignal`（`LlmCallConfig` = `{ provider, model, reasoningEffort?, temperature?, maxTokens?, stop? }`，`call-config.ts:31-34` + `:16-21`）。

**步骤 3 — 组装 `GenerateOptions` 并发起单轮调用**

```ts
const options: GenerateOptions = {
  provider, model,                                   // 必有：路由键 + 精确 model id（types.ts:564-567）
  messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],  // 必有（types.ts:576）
  system: SYSTEM_PROMPT,                             // 一次性调用者的系统提示槽（types.ts:577-581，注释明写 one-shot callers）
  signal,                                            // 取消/超时唯一通道（types.ts:594）
  temperature: 0.3, maxTokens: 4096,                 // 可选采样面（types.ts:586-587）
  // purpose: 'polish',                             // 可选：辅助调用的中立分类（types.ts:595-605）；需先 merge-extend LlmRequestPurposeMap，本特性可不填
  // sessionId 省略 —— 仅 agent-loop 用于 replay 游标分离（types.ts:595-599）
}
```

`messages` 元素用 `RequestUserInput` 形态（`{ role: 'user', content: readonly ContentBlock[], id?: never, source?: never }`，`types.ts:530-536`；`RequestMessage` 联合在 `:539`）即可，**无需** `createUserMessage`（它会带 id/source，`message.ts:246-253`），也不需要任何会话身份。**注意**：这是宿主 checkout 的请求面；已安装 `0.1.1-rc.2` 的类型声明吃不下这种无身份形状（类型层面需窄化，见 §9 第 5 条）。

**步骤 4 — 聚合文本**

`stream(options)` 产出的分片协议见 `types.ts:496-508`（`block-start` / `text-delta` / `reasoning-delta` / `tool-call-delta` / `block-end` / `usage` / `finish`）。润色只要文本：

- 以 `block-end` 的 `block.type === 'text'` 为权威值（`block-end` carries the assembled block，`types.ts:490-494`、`:501`），按 `index` 收集后按首次出现顺序拼接（顺序语义见 `assembler.ts:38-96`（`order` 在 `:40`、`:52`；公开聚合口 `blocks()` 在 `:158`））。
- `text-delta` 只用于流式进度/预览，不作为终值来源（`assembler.ts:62-68` 与 `:77-84`：`block-end` 先到即封口，后到的 delta 被丢弃；`blocks()` 见 `:158`）。
- `finish` 必为最后一个分片（`types.ts:490-494`：「Adapters emit usage before the terminal finish and nothing afterward」）。
- 宿主提供了 `BlockAssembler`（`assembler.ts:38`，`push()` / `blocks()` / `interruptedBlocks()`）可直接完成聚合，但它是**值导出**——取值 import 的产物风险见第 7 节；十几行的自聚合更省事。

**步骤 5 — 交付结果**

`finish.reason.kind === 'stop'` 且聚合文本 `trim() !== ''` → `{ ok: true, text }`；其余按第 6 节映射成 `PolishErrorCode`。design 的接口形状见 `design.md:399-407`（`PolishResult` / `PolishService.polish({ text, provider, model, signal })`）。

### 4. 最小调用样例（形态示例，不落源码）

```ts
// 仅类型 import：不进产物（第 7 节）
import type { GenerateOptions, StreamChunk } from '@deepseek-ai/dsh-llm'

async function polishOnce(llm: { stream(o: GenerateOptions): AsyncIterable<StreamChunk> },
                          provider: string, model: string, prompt: string, signal: AbortSignal) {
  const texts = new Map<number, string>()
  let reason: Extract<StreamChunk, { type: 'finish' }>['reason'] | undefined
  const options: GenerateOptions = {
    provider, model, system: SYSTEM_PROMPT, signal,
    messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
    temperature: 0.3,
  }
  for await (const chunk of llm.stream(options)) {
    if (chunk.type === 'block-end' && chunk.block.type === 'text') texts.set(chunk.index, chunk.block.text)
    else if (chunk.type === 'finish') reason = chunk.reason
  }
  const text = [...texts.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]).join('')
  if (reason?.kind === 'stop' && text.trim() !== '') return { ok: true as const, text }
  return { ok: false as const, reason }   // 由 4.4 的映射层转成 PolishErrorCode
}
```

要点：① 全部 I/O 在一个 `for await` 里；② 无 `prepareCall`/`resolveCallConfig`/`listModels` 参与；③ 分片处理是纯类型消费，宿主包在运行期**不被 import**。

### 5. 所需类型及其来源路径

| 类型 | 宿主源码路径:行 | 已安装包内路径 | 用途 |
|---|---|---|---|
| `GenerateOptions` | `packages/llm/llm/src/types.ts:564-606` | `lib/types/types.d.ts:332` | 单轮请求（`provider`/`model`/`messages`/`system`/`signal`/`temperature`/`maxTokens`/`stop`/`purpose`） |
| `RequestMessage` / `RequestUserInput` | `packages/llm/llm/src/types.ts:530-539` | **不存在**：rc.2 的 `lib/types/*.d.ts` 对这两个名字零命中（实测），`messages` 直接声明为 `Message[]`（`types.d.ts:343`），元素要求 `id`/`source`（`message.d.ts:120-129`） | `messages` 元素；宿主 checkout 收「无身份的一次性用户输入」，rc.2 的类型不吃这种形状（见 §9 第 3、5 条） |
| `StreamChunk` | `packages/llm/llm/src/types.ts:496-508` | `lib/types/types.d.ts:287` | 分片联合（含 `block-end` / `finish`） |
| `FinishReason` / `FinishReasonMap` | `packages/llm/llm/src/types.ts:163-172` | 同名 | `kind: 'stop' \| 'tool-calls' \| 'max-tokens' \| 'aborted' \| 'error'`（后两者带 `failure`） |
| `LlmFailure` | `packages/llm/llm/src/types.ts:48-66` | 同名 | `{ message, code, status?, providerRetryAfterMs?, requestId?, offloadImages? }` |
| `BuiltinLlmFailureCode` / `LLM_FAILURE_CODES` | `packages/llm/llm/src/error.ts:17-73` | `lib/types/error.d.ts` | 失败码全集 + `retryChoice` 标注 |
| `LlmCallConfig` / `LlmCallControls` | `packages/llm/llm/src/call-config.ts:16-34` | 同名 | 仅探针与 `prepareCall` 需要；调用路径不引入 |
| `LlmProviderInfo` / `LlmConfigurableProvider` | `packages/llm/llm/src/types.ts:230-235` / `:252-263` | 同名 | `listProviders` / 显示名 |
| `LlmResolvedModelInfo` | `packages/llm/llm/src/types.ts`（`resolveModelInfo` 返回） | 同名 | 4.2 判定结果，顺带可读 `context` / `defaultMaxTokens` / `reasoning` |
| `LlmRuntime` | `packages/llm/llm/src/index.ts:369` | `lib/types/index.d.ts:217` | 服务本身；`lib/types/index.d.ts:26-29` 有 `declare module '@deepseek-ai/cordis' { interface Context { llm: LlmRuntime } }`，故 `ctx.llm` 直接有类型 |
| `PreparedLlmCall` / `PreparedAdapterCall` | `packages/llm/llm/src/index.ts:184-215` | 同名 | 仅当 4.3 决定走 `prepareCall` 时引入（本票结论：不需要） |

### 6. `AbortSignal` 传导

1. **唯一入口是 `options.signal`**（`types.ts:594`）。`stream(options)` 自己不造 signal、不加超时（`index.ts:1185-1187` 直接转 `streamWithRegistration`，后者只做 waterfall，`:1189-1199`）。
2. 派发前：`adapter.prepareCall(options.provider, options.model, options.signal)`（`:1095`）——模型解析阶段可被中止。
3. 派发中：`dispatch(options)` 把同一个 options（含 signal）交给 adapter 的 stream（`:1098`、`:1137`）。`forAdapter()` 只重写 assistant 消息的 replay 状态（`:1042` 起），不动 signal。
4. 中止的**结果形态**：adapter 因 signal 抛出后，`adapterFailureChunk(error, options.signal)` 判定 `signal?.aborted || failure.code === 'ABORTED'` → 产出 `{ type: 'finish', reason: { kind: 'aborted', failure } }`（`:1202-1211`），**不向调用方抛异常**。
5. 调用方提前 `break`：generator 的 `finally` 会 `iterator.return()` 关闭上游（`:1166-1171`），不会泄漏连接。
6. 因此 requirements 6.6 的「取消」可用两条等价实现：(a) 路由层把 `req.signal` 传进 `polish`（design `design.md:414` 已如此要求），(b) `PolishService` 组合一个超时：`AbortSignal.any([req.signal, AbortSignal.timeout(ms)])`——超时信号触发后落成同一种 `aborted` finish，需要区分「用户取消 vs 超时」就得靠调用方自己记「谁先 aborted」。

### 7. 错误会在哪一步、以什么形态出现（供 4.4 映射）

**形态判定**：`stream` 路径上不存在「抛给调用方」的业务错误。三步失败（adapter 选择 / 派发 / 迭代）全部被 catch 成终止性 `finish`（`:1139-1142`、`:1153-1157`），`failure.code` 是 `LLM_FAILURE_CODES` 的键（`error.ts:17-70`）或 `HTTP_<n>`（`error.ts:73`）。**只有中间件/消费者自身的错误会抛出**（`:1162-1163` 注释），润色路径上没有中间件。

| 出现位置 | 行号 | 形态 | 建议映射（`PolishErrorCode`） |
|---|---|---|---|
| `ctx.get('llm')` 缺省 | — | `undefined` | `model-unavailable`（retryable=false） |
| `resolveModelInfo`（4.2 探针） | `:775-781`、`:1035-1039` | reject `NO_ADAPTER` / reject `UNKNOWN_MODEL` | `model-unavailable` |
| `stream` 内 adapter 选择 | `:1089`、`:1139-1141` | finish.error `NO_ADAPTER` | `model-unavailable` |
| 流中/派发中鉴权 | `:1153-1155`、`:1202-1211` | `AUTH` / `MISSING_CREDENTIAL` / `INVALID_CREDENTIAL` / `ACCOUNT_SIGN_IN_REQUIRED` / `ACCOUNT_TOKEN_INVALID` | `auth` |
| 限流/配额 | 同上 | `RATE_LIMIT` / `QUOTA` / `ACCOUNT_QUOTA` / `HTTP_429` | `rate-limited`（retryable=true） |
| 超时 | 同上 | `TIMEOUT`；或本插件自带 timeout 触发的 `aborted`+`ABORTED` | `timeout` |
| 网络/服务端 | 同上 | `TRANSPORT` / `SERVER` / `HTTP_5xx` | `network` |
| 模型能力不支持 | `:939-954` | `UNSUPPORTED_REASONING_EFFORT` / `MODEL_UNSUPPORTED` / `INVALID_MODEL_*` | `model-unavailable` |
| 空响应 | `error.ts:99` | `EMPTY_RESPONSE` | `unknown` |
| 输出被截断 | `types.ts:166` | `finish.reason.kind === 'max-tokens'`（非错误，无 failure） | `unknown`（或按 design 判「结果不可用」，`design.md:415` 只约束**输入** 12000 字符截断） |
| 用户取消 | `:1206-1209` | `finish.reason = { kind: 'aborted' }` | **不是错误**：按 requirements 6.6 丢弃结果、草稿不变 |

两处硬约束提醒：① `failure.message` 常含 provider/model 名（如 `index.ts:1037` 的 `no adapter registered for provider "x"`、`:940` 的 ``provider "x" model "y" does not support…``），`R-1-HS-CFG-6` 要求响应与日志都不出现模型名 → **4.4 只准读 `failure.code`，`message` 不得透传**；② `retryChoice` 标注（`error.ts:17-70`）只是「可被重试策略选中」的候选集，`stream` 路径上没有任何重试，`retryable` 标记须由 4.4 自己按上表写死。

### 8. 与票面 4.2–4.5 的对接点（只标落点，不实现）

- **4.2**：判据 = `listProviders()` 命中 + `resolveModelInfo(provider, model, signal)` 成功；两件都不进远程面（`:497`、`:775` 无 `@Remote`），必须在 host 侧调用。
- **4.3**：调用面就是 `stream(GenerateOptions)`（`:1185`）。**不要**引入 `prepareCall` 或 `resolveCallConfig`——前者多一层一次性句柄与 `INVALID_PREPARED_CALL` 约束（`:1015-1023`），后者明确不绑定后续派发（`:906-908`）。
- **4.4**：映射输入只有 `finish.reason.failure.code`（第 6 节表）+ 本插件自带的 timeout 信号。
- **4.5**：`ctx.llm` 未挂载/`provider`|`model` 为空 → 直接返回 `model-unavailable`，**不调用 `stream`**（需求「假运行时调用计数为 0」即断言这一点）。
- 依赖面：`@deepseek-ai/dsh-llm` 目前不在 `packages/dsh-prompt-hub/package.json`（该文件 `dependencies` 只有 `@deepseek-ai/schemastery`）。4.3 二选一：**(a)** 加 devDep + peerDep 并 `import type`（先例：`packages/dsh-git-worktree/package.json:51`、`:73`，`src/index.ts:13`）；**(b)** 只在 `import type` 之上再写一层结构化最小面 `{ stream(o): AsyncIterable<StreamChunk> }`（先例：`packages/dsh-cost-panel/src/index.ts:175-199`，其注释 `:186-191` 说明取值 import `@deepseek-ai/dsh-settings` 会把旧 SDK 内联进产物）。**本票不裁决，也不改 `package.json`。**

### 9. 风险与复验触发

1. `stream` 无超时、无重试：4.3 必须自带 `AbortSignal`（否则请求挂死等于违反 requirements 6.5「超时」）。
2. `llm/stream` 是 waterfall（`:1193-1198`）：宿主侧监听方可能记录 provider/model；本插件「不落模型名」只对自己负责。
3. 版本漂移：本票引用的是宿主 checkout（`LlmRuntime` 现为 `:975` 三参 `prepareCall`），已安装的 `0.1.1-rc.2` 是两参（`lib/types/index.d.ts:339`）。**方法名与参数面（`stream`/`listProviders`/`listModels`/`resolveModelInfo`）两处一致，但 `GenerateOptions.messages` 的类型面不一致**：宿主 checkout 收 `RequestMessage`（可为无身份 `RequestUserInput`，`types.ts:531/539/576`），rc.2 要求带 `id`/`source` 的 `Message`（`types.d.ts:343`、`message.d.ts:120-129`）且全包无 `RequestUserInput`。`prepareCall` 的差异**不**影响本票实现（这也是「不引入 `prepareCall`」的附带收益）；`messages` 的差异与处置见第 5 条。
4. 若宿主把 `stream` 改为 `@Remote` 或改名，或 `FinishReasonMap` 增删 `kind`，需重验本文件第 4/6 节。
5. **勘误（2026-11-14，4.3 实现期实测）**：§5 表格原口径「`RequestMessage` / `RequestUserInput` … 同名 `types.d.ts`」不成立；§9 第 3 条原口径「方法面在两处一致」对 `GenerateOptions.messages` 也不成立（两处已就地改写，此处只留差异记录）。实测：已安装 `0.1.1-rc.2` 的 `lib/types/**` 对 `RequestUserInput` / `RequestMessage` 零命中，`types.d.ts:343` 声明 `messages: Message[]`，`message.d.ts:120-129` 要求 `id`/`source`；宿主 checkout 的 `types.ts:531/539/576` 收 `RequestMessage`（可为无身份形状）。运行面不读 user 消息的 `id`：`index.ts:1042-1051`（`forAdapter` 只对 assistant 分支读 `source`）与 `llm-deepseek/src/serialize.ts:123-128`（只读 `role`/`content`）。故 4.3 按宿主形状构造 `{ role, content }` 并在唯一一处窄化类型。**4.4 取 `failure.code` 时勿沿用第 3 条旧句**，一律按本条目实测口径核对。

### 10. 工作区状态（验证）

```
$ git status --porcelain
?? .kiro/specs/20261113-prompt-hub/handoff.md
?? .kiro/specs/20261113-prompt-hub/task-back/spike-llm.md
```

- 本票新增：`?? .kiro/specs/20261113-prompt-hub/task-back/spike-llm.md`（唯一本票产物）。
- `?? .../handoff.md` 是本票开工前既有的未跟踪文件（控制器带入），本票未触碰。
- 源码零改动：`packages/**`、`node_modules/**`、`package.json`、`pnpm-lock.yaml`、`tasks.md`、`design.md`、`requirements.md` 均无任何条目（无 `M`、无 `A`、无 `D`）。
