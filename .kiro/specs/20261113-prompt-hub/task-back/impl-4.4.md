---
STATUS: READY_FOR_REVIEW
TASK: 4.4
RC: 0
EVIDENCE: task-back/impl-4.4.log（package test 149 passed / oxfmt / tsc / oxlint 四项 RC=0）、impl-4.4-red.log（12 条断言级红）、impl-4.4-mutation.log（M1–M4 各 RC=1 + RESTORED_OK）
---

## 变更摘要

- `src/behaviors/polish.ts`：新增 `mapFailure()`，`finish.kind === 'error'` 从「一律 `unknown`」改为按宿主 `failure.code` 映射；只读 `code`，`failure.message` 无任何读取点。
- 四类映射：`TIMEOUT`→`timeout`(可重试)；`RATE_LIMIT`/`QUOTA`/`ACCOUNT_QUOTA`/`HTTP_429`→`rate-limited`(可重试)；`AUTH`/`MISSING_CREDENTIAL`/`INVALID_CREDENTIAL`/`ACCOUNT_SIGN_IN_REQUIRED`/`ACCOUNT_TOKEN_INVALID`→`auth`(不可原位重试)；`TRANSPORT`/`SERVER`/`HTTP_5xx`→`network`(可重试)；其余（含 `EMPTY_RESPONSE`）→`unknown`(不可重试)。
- 输入护栏：`POLISH_INPUT_MAX_CHARS = 12000`，超限**先截再发**，成功结果带 `truncated: true`（未截断时该键缺省）；与输出侧 `max-tokens` 截断无关（后者仍归 `unknown`）。
- 超时：`POLISH_TIMEOUT_MS = 30_000` 的内部 `AbortController` + `setTimeout`，与调用方 `signal` 合成**一条**中止通道；`timerFired` 记「谁先中止」，墙钟先 → `timeout`，调用方先 → `{ ok: false }`（无 `error`）。
- `PolishResult` 成功支增可选 `truncated?: boolean`（承载 design §Routes 的 `{ text, truncated? }`）；错误码未新增，`shared/protocol.ts` 未改，封闭码集未扩。
- `signal` 传导用例改为「解析面与派发面拿同一个 signal」（合成信号不再与调用方同一对象），调用方取消语义由既有 5 条取消用例继续钉住。
- 补 4.3 评审 Suggestion：一条用例钉住「`signal` 已中止、宿主却归一成正常 `stop`」分支（M4 把该复检删掉后仅这一条转红）。
- `tests/behaviors/polish.spec.ts` 19 → 35 条；包内总 149 条。未碰 `routes/**`、client 半区、`shared/config`、`shared/protocol.ts`；未改 `tasks.md` / `design.md` / `requirements.md`；未建提交。

## 证据明细

### 1. RED（断言级，先于实现）

`impl-4.4-red.log`：`Tests  12 failed | 23 passed (35)`，失败全部是 `AssertionError`，无模块缺失/导入错误：

- 10 条映射行红（超时 / 限流 / QUOTA / HTTP_429 / 鉴权 / 缺凭据 / 凭据失效 / 网络 / SERVER / HTTP_502）：
  `AssertionError: expected { ok: false, error: { …(2) } } to deeply equal { ok: false, error: { …(2) } }`——旧实现一律 `unknown`。
- 超时用例红：`AssertionError: expected undefined to deeply equal { ok: false, error: { …(2) } }`——旧实现没有墙钟上限，测试靠兜底虚拟时间收尾后仍拿不到 `timeout`。
- 12001 截断用例红：`AssertionError: expected '润…' to be '润…' // Object.is equality`——旧实现把整篇发给模型。
- 11999 / 12000 两档与「宿主归一 `stop` 后取消」三条在旧实现下即绿：前两档本就不该截断；第三条是 4.3 遗留 Suggestion 的**覆盖补钉**（分支已存在、无用例执行），不制造伪红。

### 2. 码表映射（四类错误 + 输入截断 + 取消/超时）

| 类别 | 宿主成因（`failure.code`） | `PolishErrorCode` | `retryable` |
|---|---|---|---|
| 超时（宿主报） | `TIMEOUT` | `timeout` | `true` |
| 超时（本模块墙钟） | 30s 定时器先中止 | `timeout` | `true` |
| 限流 | `RATE_LIMIT` / `QUOTA` / `ACCOUNT_QUOTA` / `HTTP_429` | `rate-limited` | `true` |
| 鉴权 | `AUTH` / `MISSING_CREDENTIAL` / `INVALID_CREDENTIAL` / `ACCOUNT_SIGN_IN_REQUIRED` / `ACCOUNT_TOKEN_INVALID` | `auth` | `false` |
| 网络 | `TRANSPORT` / `SERVER` / `HTTP_5xx` | `network` | `true` |
| 未归类 | 其余失败码（如 `EMPTY_RESPONSE`） | `unknown` | `false` |
| 输入截断 | 草稿长度 > 12000 | —（成功结果） | —（带 `truncated: true`） |
| 调用方取消 | 调用方 `signal` 先中止 | —（`{ ok: false }`，`error` 缺省） | — |

`retryable` 口径：超时/限流/网络属瞬时故障，原地重试有意义；鉴权要先改凭据（原地重试必然同样失败）、未归类不猜，故 `false`。

### 3. 超时与取消的区分判据

- 宿主对两者归一形态**相同**：`finish.reason = { kind: 'aborted', failure: { code: 'ABORTED' } }`（或中途直接抛），所以不能靠 `finish` 分辨，也不能把 4.3 的 `aborted → { ok: false }` 直接沿用。
- 实现：内部 `controller` + `timer`；定时器回调**先**置 `let timerFired = true` **再** `controller.abort()`；调用方 `signal` 的 abort 监听只 `controller.abort()`、不置标记。
- 所有中止出口（解析后复检、流结束后复检、`finish.kind === 'aborted'`、catch 内复检）统一走 `abortedOutcome(timerFired)`：`true` → `timeout`（可重试），`false` → `{ ok: false }`（无 `error`）；`finally` 清定时器与监听。
- 两个方向都有证据：M3（把任何中止都当超时）令 5 条取消用例转红、超时用例仍绿；`impl-4.4.log` 的成功运行则两条都绿。

### 4. 变异自检（`impl-4.4-mutation.log`）

| 变异 | 内容 | 结果 |
|---|---|---|
| M1 | 映射的 `retryable` 恒置 true（鉴权与未归类改 `true`） | `RC=1`，4 failed / 31 passed：3 条鉴权行 + `EMPTY_RESPONSE` 行；`RESTORED_OK` |
| M2 | 去掉输入截断（`truncated = false`、整篇发送） | `RC=1`，1 failed / 34 passed：12001 截断用例；`RESTORED_OK` |
| M3 | `abortedOutcome` 恒返超时（取消被超时吞掉） | `RC=1`，5 failed / 30 passed：既有 5 条取消用例；`RESTORED_OK` |
| M4 | 删掉流结束后的 `signal.aborted` 复检（4.3 Suggestion 所指分支） | `RC=1`，1 failed / 34 passed：仅「流末尾中止 signal…」一条；`RESTORED_OK` |

每项均带命令回显与 `RC=1`；末态复核 `cmp RC=0`（源码与备份逐字一致）。

### 5. 不外泄（`R-1-HS-CFG-6`）

- 失败分片的 `failure.message` 固定含 `provider "deepseek" model "deepseek-chat"` 与 `sk-test-credential`；11 条映射用例逐条断言 `JSON.stringify(result)` 既不含 `deepseek` 也不含 `sk-test-credential`。
- `mapFailure(code: string)` 只接收码；`PolishError` 无自由文本位，错误对象只剩 `{ code, retryable }`。
- 本票边界（`behaviors/polish_`）不含路由信封，`detail` 的产出面属 3.3 接线；此处把「`detail` 无模型名」等价地钉在服务结果序列化上，并保证模型名没有任何进入结果的类型位。

### 6. 验证命令（`impl-4.4.log`，时间晚于末次源码改动）

| 命令 | RC |
|---|---|
| `pnpm -C packages/dsh-prompt-hub test`（8 files / 149 tests） | 0 |
| `pnpm exec oxfmt --check packages scripts` | 0 |
| `pnpm exec tsc -b packages/dsh-prompt-hub` | 0 |
| `node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-prompt-hub` | 0 |

工作区文件面：`src/behaviors/polish.ts`、`tests/behaviors/polish.spec.ts` 两个源文件；`impl-4.4{,-red,-mutation}.log` 与本文件。`tasks.md` 的唯一改动（Implementation Notes 末条）由控制器在派发前带入，本票未触碰。
