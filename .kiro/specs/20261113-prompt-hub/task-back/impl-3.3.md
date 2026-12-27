---
STATUS: READY_FOR_REVIEW
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log
---

# 票 3.3 回执 · 润色端点接线

## 变更摘要

- 新增动作文件 `src/routes/polish.ts`：`POST /api/dsh-prompt-hub/polish`（`exact`）经 `makeGuardedRoute` 装配，守卫 / 信封 / 日志接缝全部复用 `routes/shared/route-face.ts`，本文件零路径字面量（`path` 取 `PROMPT_HUB_API.polish`）。
- 注入面只有一个：`PolishServiceFace = (input: { text }) => Promise<PolishResult>`（`PolishRouteDeps.polish`）。路由层只转发草稿文本，不解析 `provider` / `model`、不判空草稿、不判模型可用性、不判截断。
- 码 → 状态码：`polishErrorToRoute` 只把服务的码交给满键表 `PROMPT_HUB_STATUS_BY_CODE`（`empty-draft` 400、`model-unavailable` 422、`auth` 422、`rate-limited` 503、`timeout` 504，另 `network` 502 / `unknown` 500 沿用同表）；本层不另造映射表、无兜底取值、码集未扩。
- 成功透传 `{ text, truncated? }`：`truncated` 仅在服务标了真截断时出现，路由层不判定截断本身。
- 清单 `src/routes/index.ts`：导入 `polish.ts`、依赖面取 `PromptsRouteDeps` 与 `PolishRouteDeps` 并集、`makeRoutes` 追加润色端点（清单导入集合仍恰等于动作文件集合）。
- 票外一行：`tests/routes/prompts.spec.ts` 的 `makeDeps` 补一个润色桩（依赖面收紧后该工厂需满足装配形状；不涉及任何断言）。
- 用例里也不写字面量：用例的断言说明由 `PROMPT_HUB_API.polish` 插值拼出，`tests/routes/polish.spec.ts` 内零 `api/dsh-prompt-hub` 命中。
- 未改 `tasks.md` / `design.md` / `requirements.md`，未建提交，未碰 client 半区与 `shared/config`。

## 证据明细

### RED（断言级，先跑出失败再实现）

全文 `task-back/impl-3.3-red.log`，关键行：

```
     × empty-draft 映射为 400，信封只带码 3ms
     × model-unavailable 映射为 422，信封只带码 0ms
     × timeout 映射为 504，信封只带码 0ms
     × rate-limited 映射为 503，信封只带码 0ms
     × auth 映射为 422，信封只带码 0ms
AssertionError: 润色端点未进 routes 清单（POST /api/dsh-prompt-hub/polish）: expected undefined to be defined
 Test Files  1 failed (1)  Tests  11 failed (11)  RC=1
```

失败原因是断言不成立（清单里取不到润色端点，`expect(...).toBeDefined()` 红），不是模块缺失：用例只 import 已存在的 `routes/index.ts`、`behaviors/polish.ts` 类型与 `shared/protocol.ts`，端点查找不到时先红在那条带说明的 `toBeDefined` 上。

### 五条映射的用例名（`tests/routes/polish.spec.ts`）

`润色端点 · 错误码到状态码的五条映射` 下：

1. `empty-draft 映射为 400，信封只带码`
2. `model-unavailable 映射为 422，信封只带码`
3. `timeout 映射为 504，信封只带码`
4. `rate-limited 映射为 503，信封只带码`
5. `auth 映射为 422，信封只带码`

每条假服务直接返回对应码，断言状态码与信封全等（`{ error: { code } }`，无 `detail`）。同文件另有 6 条：成功面 2（不回 `truncated` 键 / 透传 `truncated: true`）、泄漏负例 1、取消 1、不重复判断 2。

### `detail` 负例断言（模型名与凭据不出现在响应体）

用例 `服务失败对象上带着 provider / model / 凭据字样时，响应体与 detail 里都查不到`：假服务返回 `{ ok: false, error: { code: 'auth', retryable: false, provider: 'deepseek-provider-x', model: 'secret-model-7b', credential: 'sk-should-not-leak' } }`，断言

- `status` 422、`payload.error.code === 'auth'`；
- `payload.error.detail` 为 `undefined`（额外字段没有落进信封的通道）；
- `JSON.stringify(payload)` 不含 `deepseek-provider-x`、`secret-model-7b`、`sk-should-not-leak`。

判据：本层只取 `error.code`，绝不把服务失败对象整体摊进 `detail`；这是设计把「错误响应不含模型名与凭据」指派给路由面的落点。

### `ok: false` 且无 `error`（取消）的处置

用例 `回 internal 500 信封且不带 detail，不新增错误码、不复用 model-unavailable` 钉住行为：500 `internal` 信封，无 `detail`。

判据与理由：设计规定取消不入错误通道（`{ ok: false }` 且 `error` 缺省），信令由调用方解释，且明文禁止新增错误码、禁止复用 `model-unavailable`。本票没有把请求中止传导进服务（那条属装配期接线），所以「取消结论真的落到路由层」只能是契约被误用：客户端已断开、没有接收方，本层也无法把它翻成任何面向用户的错误类别。于是取信封里唯一的中性出口 `internal`（500、无 `detail`、不猜测成因）；不写 `unknown`——那是服务侧失败分类，会被 UI 当成「可重试的失败」提示；也不记日志接缝——取消不是异常，记成 500 只会在宿主日志里伪造故障。分支确定，无未定义路径。

### 双 `retryable` 不漏到线上

服务层为空的 `provider` / `model` 已兜底成 `model-unavailable`（路由层不重复判断），而该码在服务层有两条出口、`retryable` 不同（未选模型 `true` / 解析失败 `false`）。线上信封固定 `{ error: { code, detail? } }`，不含 `retryable`；满键表对 `model-unavailable` 固定 422。本层只读 `code`、不读 `retryable`、不据此分流，重试语义由 UI 侧按错误码决定——故双 `retryable` 不会漏到线上造成映射歧义，路由层也不另造一套 `retryable`。

### 变异自检（两次，各自 `RC=1` 后还原，见 `task-back/impl-3.3-mutation.log`）

1. **把 `timeout` 的 504 改成 500**（改满键表 `PROMPT_HUB_STATUS_BY_CODE`）→ `× timeout 映射为 504，信封只带码`，`AssertionError: expected 500 to be 504`，`RC=1`；`git checkout --` 还原后 `RESTORED_RC=0`、`41 passed`、`RESTORED_OK`。
2. **把 `rate-limited` 直接漏成 500 兜底**（在 `polishErrorToRoute` 里把该码吞成 `internal`）→ `× rate-limited 映射为 503，信封只带码`，`AssertionError: expected 500 to be 503`，`RC=1`；反向改回后 `RESTORED_RC=0`、`41 passed`、`RESTORED_OK`。

### 验收命令（全文落盘 `task-back/impl-3.3.log`，每条带命令回显 + `RC=`）

| 命令 | RC | 结果 |
|---|---|---|
| `pnpm -C packages/dsh-prompt-hub test` | 0 | 9 个测试文件 / 171 条用例全通过 |
| `pnpm check:repo` | 0 | 扫描 18 段 / 10 包通过 |
| `pnpm exec oxfmt --check packages scripts` | 0 | 601 文件格式无差异 |
| `pnpm exec tsc -b packages/dsh-prompt-hub` | 0 | 无诊断 |
| `node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-prompt-hub` | 0 | 26 文件 / 108 规则 0 错 0 警 |

日志写入时间晚于末次源码改动（`impl-3.3.log` 03:28:17 > `src/routes/polish.ts` 03:27:59）。

### 边界说明（票外一行改动）

`tests/routes/prompts.spec.ts` 的 `makeDeps` 增加 `polish: async () => ({ ok: true, text: '' })`：`PromptHubRoutesDeps` 取依赖面并集后，这个测试工厂必须满足装配形状。改动只触及依赖工厂，不动任何 3.2 的断言或用例数据。
