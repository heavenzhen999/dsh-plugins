---
STATUS: DONE
TASK: 4.1
VERDICT: APPROVED
RC: 0
EVIDENCE: task-back/review-4.1.md
---

## 评审结论

**APPROVED**。任务 4.1 是只读取证票，交付物 `task-back/spike-llm.md`（198 行）满足票面「可观察完成」判据：给出**明确的二选一结论（可用）** + **步骤化调用序列** + **最小调用样例** + **所需类型表**，且全部行号引用经独立抽查为实。

## 机械检查

| 检查 | 结果 |
|---|---|
| Tests | N/A（只读取证票，票面明示不写测试、无 RED 阶段） |
| RED phase | N/A（同上） |
| TBD/TODO grep（交付物） | CLEAN（0 匹配；`待定/存疑/或许/推测/不确定` 亦 0） |
| Secrets grep | CLEAN（0 匹配） |
| Static checks | SPOT_CHECKED（无源码改动；示例代码块经类型面核对可编译，见发现 4） |
| Boundary | WITHIN（只读宿主源码 + 本 spec `task-back/`） |
| Boundary audit | CLEAN（无隐藏依赖、未改 `package.json`、未自建适配层） |
| 源码零改动 | 实测：`git status --porcelain packages/ package.json pnpm-lock.yaml` = 0 条；`git diff --stat` 空；`git diff --cached --stat` 空 |

## 独立核实（行号审计，逐条对宿主 checkout 复核）

抽查远超要求的 6 处，结论：**全部真实存在且语义与结论一致**。

| 交付物引用 | 实测 | 判定 |
|---|---|---|
| `stream` → `index.ts:1185-1187` | `1185: stream(options: GenerateOptions): AsyncIterable<StreamChunk>` → `1186: return this.streamWithRegistration(options)` | 一致 |
| `adapterStream` 自解析 → `:1083-1172` | `1083: private async *adapterStream`；`1094: if (prepared === undefined)`；`1095: adapter.prepareCall(..., options.signal)`；`:1097 resolveCallWithInfo`；`1137: dispatch(this.forAdapter(...))` | 一致（「一次 `stream` 等价 prepareCall+resolveCallConfig」成立） |
| `resolveModelInfo` → `:775-781`（实现 `:783-790`） | `775: async resolveModelInfo(provider, model, signal?)`；`780: resolveModelInfoFor(this.registration(provider), ...)`；`:783 private resolveModelInfoFor` | 一致 |
| `NO_ADAPTER` reject → `:1035-1039`、`:1037` | `1037: throw new LlmError('no adapter registered for provider "${provider}"', 'NO_ADAPTER')` | 一致 |
| `UNKNOWN_MODEL` 归适配器 | `llm-pi-ai/src/adapter.ts:330` 确认抛 `UNKNOWN_MODEL`；宿主 runtime 自身**不**判 model 存在性——交付物未把该码记到 runtime 账上 | 一致且精确 |
| `aborted` 归一 → `:1202-1211` | `1203: function adapterFailureChunk`；`1207: signal?.aborted \|\| failure.code === 'ABORTED'` → `{ kind: 'aborted', failure }`；**不抛** | 一致 |
| 派发/迭代失败归一 → `:1139-1142`、`:1152-1157` | `1140/1155: yield adapterFailureChunk(error, options.signal)` | 一致 |
| `LLM_FAILURE_CODES` → `error.ts:17-73`（码全集 `:17-70`、`HTTP_<n>` `:73`） | `17: export const LLM_FAILURE_CODES = {`；`70: } as const satisfies ...`；`73: type BuiltinLlmFailureCode = keyof ... \| HTTP_${number}` | 一致 |
| `listProviders` → `:497-501`（票面 `:498`） | `497: @Remote`；`498: listProviders(): LlmProviderInfo[]` | 一致 |
| `listModels` → `:733-764`，catalog advisory `:766-769` | `733: async listModels(provider)`；`748: INVALID_CATALOG`；`766-769` 注释「catalog membership remains advisory and does not control request routing」 | 一致 |
| `prepareCall` → `:975-1033`、三参、`INVALID_PREPARED_CALL` `:1015-1023` | `975-979` 三参（config/signal/configure）；`1016` 只能派发一次；`1019-1022` config 变更拒绝 | 一致 |
| `resolveCallConfig` → `:913-915`；「不绑定后续派发」`:906-908` | `906-908` 逐字为 `This standalone query does not bind a later dispatch` | 一致（引文准确） |
| `GenerateOptions` → `types.ts:564-606`、`signal` `:594`、`system` `:581` | 逐字段核对（`provider:566`、`messages:576`、`system:581`、`temperature:586`、`stop:593`、`signal:594`、`purpose:605`） | 一致 |
| `RequestUserInput` `:530-536` / `RequestMessage` `:539` | `530` 注释「no durable Session identity or source」；`id?: never`、`source?: never` | 一致（「无需 `createUserMessage`」成立，`message.ts:246-253` 确会带 id/role） |
| `StreamChunk` → `types.ts:496-508`；`block-end` 带 assembled block `:490-494` | `501: { type:'block-end'; index; block }`；`490-494` 注释「block-end carries the assembled block / nothing afterward」 | 一致 |
| `FinishReasonMap` → `types.ts:163-172`；`max-tokens` `:166` | `166: 'max-tokens': { kind: 'max-tokens' }` | 一致 |
| `@Remote` 仅 3 处 | `grep -n '@Remote'` = `497`、`569`、`657`（`@Remote('discoverModels')`） | 一致（「`stream`/`listModels`/`resolveModelInfo` 不在远程面」成立） |
| `LlmRuntime` 类起点/服务名 → `:369`、`:377-379` | `369: export class LlmRuntime extends TypertRemoteService`；`378: super(ctx, 'llm')` | 一致（`ctx.llm` 成立） |
| `assembler.ts:38`、`blocks()` `:158`、`text-delta` 丢弃 `:62-68`、`block-end` 首闭生效 `:77-84` | `62-68` 含 `65: if (partial.block) return // closed by block-end; ignore stragglers`；`81-82: First close wins`；`158: blocks()` | 一致 |
| `call-config.ts:31-34` + `:16-21` | `16-21: LlmCallControls`；`31-34: LlmCallConfig extends ... { provider, model }` | 一致 |
| 已安装包 `0.1.1-rc.2` 面 | `lib/types/types.d.ts:287 StreamChunk`、`:332 GenerateOptions`；`lib/types/index.d.ts:26-29 declare module Context.llm`、`:217 class LlmRuntime`、`:339` 两参 `prepareCall` | 一致（版本漂移风险 3 的记述准确） |
| 仓内先例 | `dsh-cost-panel/src/index.ts:175-181`（credentials 惰性缝）、`:193-199`（settings 缝）、`:186-191` 值 import 内联告警 | 一致 |
| `dsh-prompt-hub` 现状 | `src/index.ts` 41 行，`_ctx` 未用、零服务依赖（`:14` type-only import、`:36` `apply(_ctx, _config)`）；`package.json:38-40` dependencies 仅 `@deepseek-ai/schemastery` | 一致（「不要硬 inject」的理由成立） |
| 根 `node_modules/@deepseek-ai/` 不存在 | `ls` 报 No such file（只有 `.pnpm/`） | 一致 |

## FINDINGS

1. **（无阻塞项）结论足以支撑 4.3 按图施工。** §3 五步序列把「`ctx.llm` 怎么拿（惰性 `ctx.get('llm')` + 结构化最小面，并给出为何不进 `inject` 的理由与仓内先例）→ 探针怎么判（`listProviders` 命中 + `resolveModelInfo` 成功；明确否掉用 `listModels` 成员判断，理由 advisory）→ `GenerateOptions` 怎么填（逐字段带 `types.ts` 行号）→ 文本怎么聚合（`block-end` 为权威值、`text-delta` 不作终值、`finish` 必为最后分片）→ 终局怎么判（`reason.kind === 'stop'` 且 `trim() !== ''`）」全部闭合；`truncated` 的来源亦被分清：`design.md:415` 的 `truncated` 是**输入** 12000 字符截断（路由层常量），模型侧输出截断对应 `finish.reason.kind === 'max-tokens'`（`types.ts:166`），两者不混。无「需重新取证」的空洞。
2. **（无阻塞项）4.4 的四类映射齐全且码名逐个属实。** 对照 `requirements.md:81`（6.5「超时、限流、鉴权、网络」）：鉴权 = `AUTH:22` / `MISSING_CREDENTIAL:48` / `INVALID_CREDENTIAL:36` / `ACCOUNT_SIGN_IN_REQUIRED:20` / `ACCOUNT_TOKEN_INVALID:21`；限流 = `RATE_LIMIT:56` / `QUOTA:55` / `ACCOUNT_QUOTA:19` / `HTTP_429`（经 `error.ts:73` 的 `HTTP_${number}`）；超时 = `TIMEOUT:62`（或自建超时触发的 `aborted` + `ABORTED:18`）；网络 = `TRANSPORT:63` / `SERVER:60` / `HTTP_5xx`。**「`stream` 不重试、不加超时」在 §0-5、§6-1、§7-②、§9-1 四处明写**，并给出 4.4 可直接照抄的超时配方 `AbortSignal.any([req.signal, AbortSignal.timeout(ms)])`。对 `R-1-HS-CFG-6`（不落模型名/凭据）另给出关键约束：`failure.message` 实测确含 provider/model（`:1037`、`:940`），故只准读 `failure.code`、`message` 不得透传——这是本票对 4.4 最有价值的交付。
3. **（Suggestion，非阻塞）§8 的先例归属有一处语义偏移。** `packages/dsh-git-worktree/src/index.ts:13` 实为**值 import**（`import { createUserMessage } from '@deepseek-ai/dsh-llm'`），只能支持「devDep + peerDep 声明」这一半（`package.json:51`、`:73` 属实），不能作为「`import type`」的先例；与该票自己的「值 import 会内联产物」告警存在字面张力。影响有限：该段主句已明写 `import type`，且此判定已被 `task-back/decisions.md`（4.3 裁决：devDependency 仅 `import type`、不声明 peerDep，并主动纠正了 git-worktree 为真值依赖）正确消费，未误导下游。建议在复评或后续票里把该引用改为「依赖声明先例」并标明其为真值依赖。
4. **（FYI）两处行号微偏移，均不承担结论。** ①`assembler.ts` 的 `order.push` 在 `:53`，交付物写 `:52`（`:52` 是其相邻 `if` 守卫行，语义仍指向同一 `order` 首现记账）；②示例代码块按 `index` 数值升序拼接，§3 文字说「按首次出现顺序」——两者在指令块下标单调时等价（宿主 `BlockAssembler` 采的是首现序，`assembler.ts:40`、`:53`），润色场景通常只有一个文本块，不影响结果。示例代码块经核对可编译：`TextBlock = { type:'text'; text:string }`（`types.ts:69-72`）使 `chunk.block.type === 'text'` 正确窄化。
5. **（FYI）无新旧结论并存、无悬空表述。** 全文 0 处 `TBD/TODO/FIXME/待定/存疑`；唯一「遗留裁决」（`@deepseek-ai/dsh-llm` 类型的来源）被明确标注「本票不裁决，也不改 `package.json`」，属**显式划界**而非悬空，且该裁决现已由 `decisions.md` 收口。
6. **（FYI）状态字段不合规。** 交付物首段写 `STATUS: DONE`，不在 `kiro-heaven-custom` 规定的允许值内（应为 `READY_FOR_REVIEW` 等）。按票面指示仅记录，不作为驳回理由。另 `EVIDENCE: task-back/spike-llm.md` 指向交付物自身；对只读取证票可接受，但语义上等于「证据=产物」。
7. **（FYI）§10 的 `git status` 快照是时间点正确、现已不是当前输出。** 评审时实测出现第三个未跟踪文件 `task-back/decisions.md`（控制器/用户裁决产物，非 4.1 实现者所写，头部标注「决策记录（用户裁决）」）。源码零改动的结论独立复核后仍成立：`packages/`、`package.json`、`pnpm-lock.yaml` 的 porcelain 计数为 0，`git diff --stat` 与 `git diff --cached --stat` 均空。

## REMEDIATION

不需要（APPROVED）。发现 3 为 Suggestion，可在 4.3 落 `import type` 时顺带修正先例措辞；发现 4/6/7 为 FYI，不构成整改要求。

## SUMMARY

一份站得住的只读取证：结论「可用」明确、五步调用序列与最小样例可照抄、四类错误映射与「不重试不加超时」事实齐备，全部行号抽查属实，源码零改动，边界干净。
