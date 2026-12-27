---
STATUS: DONE
TASK: 4.4
VERDICT: APPROVED
EVIDENCE: task-back/impl-4.4.md、impl-4.4.log、impl-4.4-red.log、impl-4.4-mutation.log、spike-llm.md §7/§9.5
---

# 评审 · 4.4 错误映射与输入护栏

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.4 错误映射与输入护栏（`_Boundary: behaviors/polish_`、`_Depends: 4.1, 4.2, 4.3_`、`_Requirements: 6.5`）

### MECHANICAL_RESULTS

- Tests: **PASS** — 独立复跑 `npx vitest run tests/behaviors/polish.spec.ts --maxWorkers=1` → `35 passed`、`RC=0`；落盘门禁 `impl-4.4.log` 为包内 `8 files / 149 tests passed`、`RC=0`，且 log mtime `02:57:41` 晚于末次源码写入 `02:57:31`。
- TBD/TODO grep: **CLEAN** — `polish.ts` 与 `polish.spec.ts` 对 `TBD|TODO|FIXME|HACK|XXX` 零命中。
- Secrets grep: **CLEAN** — 生产源码零命中；`sk-test-credential` 只作泄漏探针出现在测试的 `LEAKY_DETAIL`（`polish.spec.ts:387`），不构成硬编码凭据。
- Static checks: **PASS** — 落盘 `oxfmt --check` / `tsc -b` / `oxlint` 三件 `RC=0`；独立复核 `oxlint --config .oxlintrc.json` 跑两个改动文件 → `0 warnings 0 errors`。重点是 4.3 的历史雷点：`dsh/no-plan-coordinate` 在 `.oxlintrc.json:14` 是 `error`，而新注释有 16 处 `§`（`polish.ts` 行 2/22/32/43/46/53/70/85/157/167/173/188/191/319/327/347），每处都带 `spike-llm.md` 或「设计」指认，规则通过；测试标题同样干净。
- Boundary: **WITHIN** — 源侧只动 `src/behaviors/polish.ts` + `tests/behaviors/polish.spec.ts`；`git diff --stat` 对 `src/shared/`、`src/routes/`、`src/client/` 为空，`shared/protocol.ts` 零改动，`design.md` / `requirements.md` / `tasks.md`（除控制器带入的 1 行 Implementation Note）零改动。
- Boundary audit: **CLEAN** — 服务侧新增的 `truncated?: boolean` 恰好对接既有 `PolishResponse { text, truncated? }`（`shared/protocol.ts:171-174`），不是自造响应形状；无新增跨边界依赖（对宿主仍只 `import type`，不 import 值，不引用 `shared/config`）；封闭码集未扩，与 `protocol.ts:62-75` 的七码逐字一致。
- RED phase: **VERIFIED** — `impl-4.4-red.log`：`12 failed | 23 passed (35)`，全部 `AssertionError`（无模块缺失/导入错误），首行失败名单为 10 条映射行 + 墙钟超时 + 12001 截断；log mtime `02:52:58` 早于末次实现写入 `02:57:31`，先红后绿成立。

## FINDINGS

### 1. 码名真实性——15 个码全部真实存在，无编造（本条是本票被点名要核的第一风险）

对 `LLM_FAILURE_CODES` 逐条核对（真源为宿主 checkout `packages/llm/llm/src/error.ts:17-73`，即 `spike-llm.md` §7 引用的那一处）：

| 实现里的码 | 真实性 |
|---|---|
| `TIMEOUT` | ✓ `error.ts` 键 |
| `RATE_LIMIT` / `QUOTA` / `ACCOUNT_QUOTA` | ✓ 三个独立键（`QUOTA` 与 `ACCOUNT_QUOTA` 分别是 `QUOTA_EXCEEDED_CODE`、`ACCOUNT_QUOTA_EXCEEDED_CODE`） |
| `HTTP_429` | ✓ 属 `BuiltinLlmFailureCode = keyof … \| \`HTTP_${number}\`` 的模式实例，非编造 |
| `AUTH` / `MISSING_CREDENTIAL` / `INVALID_CREDENTIAL` / `ACCOUNT_SIGN_IN_REQUIRED` / `ACCOUNT_TOKEN_INVALID` | ✓ 五个独立键 |
| `TRANSPORT` / `SERVER` | ✓ 两个独立键 |
| `HTTP_5xx` | ✓ 以正则 `^HTTP_5\d\d$`（`polish.ts:258`）落位，而不是把字面量 `HTTP_5xx` 塞进 Set——这是对 `HTTP_<n>` 模式型的正确处理 |

结论：无拼错、无杜撰，不存在「静默落进 `unknown`」的码名缺陷。**FYI**：已安装的 `@deepseek-ai/dsh-llm@0.1.1-rc.2`（`node_modules/.pnpm/@deepseek-ai+dsh-llm@0.1.1-rc.2_*/lib/types/error.d.ts`）**不导出** `LLM_FAILURE_CODES`，只有 4 个 `*_CODE` 常量；51 键全集只存在于宿主 checkout。这正是 `spike-llm.md` §9.3/§9.5 记录的版本漂移，也是实现者把 `mapFailure` 参数写成裸 `string`、而非 `import type { BuiltinLlmFailureCode }` 的原因——该选择是对的（rc.2 上做类型级引用会编译期红）；但后续若要把映射面收紧成类型，必须先解掉这处漂移。

### 2. 映射完备性——四类全覆盖，`EMPTY_RESPONSE` 落 `unknown` 合理；与 `spike` §7 有三处偏差

- 四类（超时/限流/鉴权/网络）各有非空 Set，未命中者统一走 `unmapped()`（`polish.ts:267-275`、`:213-215`），**必有默认分支**，不存在「无分支漏网」的码。
- `EMPTY_RESPONSE` → `unknown`：设计 §Error Handling 的七个码（`empty-draft`/`model-unavailable`/`timeout`/`rate-limited`/`auth`/`network`/`unknown`）里**没有更贴的**，`unknown` 是唯一非类别兜底；`spike-llm.md` §7 末行也这么写。**合理**。
- **Suggestion（`retryable` 与宿主分类相反）**：宿主把 `EMPTY_RESPONSE` 标 `retryChoice: true`，并把它放进 `DEFAULT_RETRYABLE_CODES`（`retry-policy.js:14-20`，注释写明「The attempt produced nothing durable, so retry policy treats it as safe to repeat」）；`MALFORMED_RESPONSE`、`STREAM_CLOSED` 同属 `retryChoice`。实现给 `unknown` 配 `retryable: false`，语义上与宿主相反——用户遇到一次退化空补全时不会被提示可重试。设计对 `unknown` 的 `retryable` 未作规定，故「不猜」可辩护（实现者在 `polish.ts:264-265` 已写理由），**建议把这条背离记成显式决策**（回执/design Implementation Note），别让它停在偶然状态。
- **Suggestion（`model-unavailable` 一族未接）**：`spike-llm.md` §7 明确把 `NO_ADAPTER` / `UNKNOWN_MODEL` / `MODEL_UNSUPPORTED` / `UNSUPPORTED_REASONING_EFFORT` / `INVALID_MODEL_*` 建议映射为 `model-unavailable`，当前一律落 `unknown`。实际风险被前置换算挡住——`polish()` 先跑 `resolveModelAvailability()`（`polish.ts:307`），`NO_ADAPTER`/`UNKNOWN_MODEL` 在那里就收敛成 `model-unavailable`（`:139-149`）；残留暴露面只有「解析通过后、`stream` 期间 provider 被注销」这一窄竞态。建议要么补映射，要么在注释里点名这条残留。

### 3. `retryable` 语义——与设计一致

`timeout` / `rate-limited` / `network` = `true`，`auth` = `false`，与需求 6.5「草稿保持原样并允许重试」及设计 §Error Handling（超时可重试；鉴权「提示检查凭据」——改凭据才能修，原地重试必然同样失败）一致；`unknown` 取 `false` 有据（不猜成因，不给假希望）。四类各自有断言用例（`polish.spec.ts:403-424` 的 11 行表），M1（`retryable` 恒 true）令 3 条鉴权行 + `EMPTY_RESPONSE` 行转红，说明该位被真实钉住。

### 4. 超时 vs 取消——判据成立，两向都有证据；30s 是未登记的魔数

- 判据为 `timerFired`（`polish.ts:297-303`）：定时器回调**先**置 `true` 再 `abort()`，调用方监听器只 `abort()` 不置标；四个中止出口（`:309` 解析后复检、`:339` catch 内复检、`:344` 流末尾复检、`:348` `finish.kind === 'aborted'`）全部走 `abortedOutcome(timerFired)`（`:237-239`）。「墙钟先」与「调用方先」因此可区分。
- 两向证据都在：M3（任何中止都当超时）→ 5 条取消用例红而超时用例仍绿；M4（删流末尾 `signal` 复检）→ 仅 4.3 遗留 Suggestion 那条红。超时用例还断言了「上限前一刻不得有结论」（`polish.spec.ts:456-467`，`29_999ms` 无结论、`30_000ms` 得 `timeout`），反向锁住墙钟值。
- `polish.ts:287-305` 全同步、无 `await`，所以「预检 `aborted`」与「挂监听」之间不存在错过调用方中止的窗口（事件循环不会在同步段插入回调）——这点是对的。
- **Suggestion（30s 无出处）**：设计全文未给超时数值（§Error Handling 只说「超时 → 504 `timeout`，可重试」），`POLISH_TIMEOUT_MS = 30_000`（`polish.ts:229`）是实现者自定值；测试把它硬编码为 `WALL_CLOCK_MS = 30_000`（`polish.spec.ts:427`）并注明「设计未指定数值」。它**不应**改成配置项（需求 7.1 把配置锁死为三项），但应当登记为设计的 Implementation Note / Open Question，避免一个影响可观察行为的常数只活在源码注释里。本评审不改文档，请控制器裁决登记落点。
- **FYI（同刻到达未定义）**：墙钟与调用方监听器同刻触发时，结果由「谁的回调先跑」决定（`setTimeout` 任务 vs abort 事件任务），代码与注释均未定义该序。无害（客户端已取消的一方本就丢弃结果），但若后续要精确语义，需在注释里写明「先到者定档」。

### 5. 输入护栏——三档都断言了「真正发出去的文本」，不是只看返回值

`polish.spec.ts:495-516`：`11_999 / 12_000 / 12_001` 三档，每档断言

1. `sentText(calls[0])`（从实际传入 `stream` 的 `GenerateOptions.messages[0].content[0].text` 提取，`:394-400`）等于 `draft` 或 `draft.slice(0, 12_000)`——即**发送面**长度；
2. 结果上 `truncated: true` 的**存在/缺省**（`:509-514`，未截断档额外 `not.toHaveProperty('truncated')`）。

因此「先截再发」与「回 `truncated`」两件都被独立钉住，M2（去截断）只让 12001 一条转红，证明该用例确实踩在实现上。实现侧 `POLISH_INPUT_MAX_CHARS = 12000` 导出、`length > 上限` 才截（`polish.ts:222`、`:292-293`、`:360`），边界语义正确（恰好 12000 不截）。

- **Suggestion（多字节边界未覆盖，且 `slice` 可能切坏代理对）**：`text.length` 与 `slice` 都以 **UTF-16 码元**为单位。中文（BMP）无问题，但 emoji 等增补面字符占 2 个码元，截断点落在代理对中间时会产出孤立代理项，序列化成 `\udXXX` 发给上游，通常被替换成 U+FFFD。属**可接受**（输入本就按上限截短，且不涉及落盘/丢数据），但建议：① 补一条 emoji 越界用例；② 若要彻底避免，截断后丢掉尾部的孤立高位代理项，或明确接受该行为并写进注释。当前测试三档全用 `'润'`（`:502`），盖不到这条边界。

### 6. 不外泄——实现面干净；`detail` 一项在本票边界内无法断言，须由路由票承接

- `mapFailure(code: string)`（`polish.ts:267`）**只吃码**；`finish.failure.message` 在源码中**零读取点**（全文件只有 `:350` 读 `finish.failure.code`），`LEAKY_DETAIL` 仅存在于测试。`PolishError` 只有 `{ code, retryable }` 两个字段，`PolishResult` 无自由文本位——模型名/凭据在类型上就没有入口。测试用 11 行映射逐条断言 `JSON.stringify(result)` 不含 `deepseek` 与 `sk-test-credential`（`:421-423`），构造的失败消息恰恰长得像宿主原文（`:387`）。本模块不引 logger，日志面无泄漏点；非中止异常原样抛给调用方，由路由守卫落 `internal`（`protocol.ts:59-60` 明确日志只记码与阶段）。
- **Important（承接项，不阻塞本票）**：票面「可观察完成」含「断言 `detail` 无模型名」，但 `detail` 属路由信封（设计 §Routes：`{ error: { code, detail? } }`），`_Boundary: behaviors/polish_` 明令不碰 `routes/**`，且 `src/routes/` 目前只有 `index.ts` / `prompts.ts` / `shared`——`routes/polish.ts` 尚未存在。设计 §Testing Strategy 已把该断言指派给 `tests/routes/polish.spec.ts`（「错误码 → 状态码五条映射，且 `detail` 不含模型名与凭据」）。实现者的等价做法（把不变量钉在服务结果序列化上，并在回执 §5 披露替代关系）是可接受的上界：`PolishResult.error` 既然无自由文本位，路由若要泄漏模型名必须**主动造**。**请在润色路由票的验收里显式承接这条断言**，否则整条需求 6.5 的「不含模型名与凭据」只剩一一半证据。

### 7. RED / 变异 / 门禁 / 边界

- **RED 是断言级**：12 条全 `AssertionError`，且 4.3 补钉那条（「宿主归一 `stop` 后取消」）在旧实现下即绿——回执 §1 主动说明「11999 / 12000 / 补钉三条不制造伪红」，没有拿既有绿充红，可信。
- **变异四次各自独立、还原彻底**：M1 `retryable` 恒 true（4 红）、M2 去截断（1 红）、M3 全当超时（5 红）、M4 删流尾 `signal` 复检（1 红），每条都带 `RC=1` 与 `RESTORED_OK`，末态 `cmp RC=0`（源码与备份逐字一致）——互不重合，且 M4 只打中新补的 4.3 Suggestion 用例，说明该用例真在守门。
- **四项门禁**：`test 149 passed` / `oxfmt` / `tsc -b` / `oxlint` 全 `RC=0`，log 晚于末次源码改动；我另跑了最小用例集 `35 passed RC=0`，与落盘一致。
- **边界干净**：`shared/protocol.ts` 码表零改动（与实现七个码逐字一致）、`routes/**` 未动、client 半区未动、`shared/config` 未动、三份 spec 文档未动；`tasks.md` 的 `+1` 是控制器派发前带入的 Implementation Note（写的是 4.3 裸坐标事故的纪律），回执已披露，非实现者越界。
- **FYI（测试面诚实降级）**：``signal` 原样传导`` 用例（`polish.spec.ts:243-270`）不再断言「派发面 signal === 调用方 signal」，改为「解析面与派发面同一 signal」，并在 `:256-258` 写明原因（4.4 起是调用方 signal 与墙钟合成的通道）。这是实现变更导致的合理改写，取消传导由 5 条取消用例 + M3 行为级钉住，不构成弱化。

## REMEDIATION

未驳回（APPROVED），无阻塞整改项。以下为**承接/可选**项，按严重级别：

1. **Important（移交下游票）**：润色路由票（`routes/polish.ts` + `tests/routes/polish.spec.ts`）必须承接「`detail` 不含模型名与凭据」的断言（设计 §Testing Strategy 已指派），届时用真实信封断言，不要沿用本票的服务结果序列化替代。
2. **Suggestion**：补 `ACCOUNT_QUOTA` / `ACCOUNT_SIGN_IN_REQUIRED` / `ACCOUNT_TOKEN_INVALID` 三行 `it.each`——这三个码当前**无任何用例**，映射表里写错会被静默吞成 `unknown`（正是本票最该防的失败形态）。
3. **Suggestion**：补一条 emoji 越界截断用例；`slice` 可能切开代理对，要么处理尾部孤立高位代理项，要么在注释里接受该行为。
4. **Suggestion**：把 `EMPTY_RESPONSE`（及 `MALFORMED_RESPONSE` / `STREAM_CLOSED`）与宿主 `retryChoice: true` 相反这件事，以及 `NO_ADAPTER` 一族落 `unknown` 的残留竞态，记成显式决策。
5. **Suggestion**：为 `POLISH_TIMEOUT_MS = 30_000` 在设计侧找一个登记落点（Implementation Note / Open Question）；不要改配置面（需求 7.1 锁死三项）。

## SUMMARY

四类失败映射与输入截断护栏实现真实、码名全部可溯源到宿主失败码全集、`retryable` 与设计一致、超时与取消两向可区分且各带变异证据，边界干净、门禁与 RED 均为断言级——判 **APPROVED**；唯一未在票面内落地的「`detail` 无模型名」属路由面职责（设计已指派下游票），须由润色路由票显式承接，另有 3 个映射码缺用例、多字节截断边界未覆盖两项建议跟进。
