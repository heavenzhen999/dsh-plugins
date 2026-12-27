---
STATUS: DONE
TASK: 7.3
RC: 0
EVIDENCE: task-back/impl-7.3.log
---

## 变更摘要

- `src/client/components/panels/polish-action.tsx`：`runPolish` 的空草稿分支由静默 `return` 改为进 `error` 并渲染字典键 `error.emptyDraft`（「草稿为空」）；请求面一次都不调用，按钮不禁用。
- 无可用模型未新增代码路径：宿主 `model-unavailable`（422）经 `client/behaviors/api.ts` 归一后已落到 `KEY.errorModelUnavailable`，本次改用真实取数适配把它连同「按钮仍可用 / 无结果面板 / 不写草稿」一起钉进用例。
- 模块头补两节：空草稿守卫、无可用模型的两种来源在客户端归一（错误对象里没有区分位，故只有一条提示形态）。
- `tests/client/components/panels/polish-action.spec.tsx`：13 → 21 例，新增空草稿 3 例、无可用模型 2 例、复制失败 3 例（7.2 评审的零覆盖分支，只补用例、未改行为）。
- 字典未动：`error.emptyDraft` 与 `error.modelUnavailable`（zh 措辞已含「请先在设置卡选择模型」）两键 zh/en 在 7.2 前已就位，无需补齐。
- 判据取舍：客户端没有模型可用性信号（provider/model 只在宿主 `Config` 的 `Volatile` 里，协议面无读端点），故 6.4 取最窄可测判据——「422 `model-unavailable` → 字典提示 → 按钮仍可用、无结果面板、不写草稿」。

## 证据明细

### 需求 6.3（空草稿提示且不发起调用）

- 守卫点：`runPolish` 在 `draft.trim() === ''` 时 `setState({ phase: 'error', key: KEY.errorEmptyDraft })` 后返回，`startPolishRun` 不被调用。
- 「不发请求」的可观察断言：请求面替身 `harness.calls()` 为 `[]`（不是「调用了但没报错」）。
- 文案断言取字典键：`must(byTestId('prompt-hub-polish-error')).textContent === translate(KEY.errorEmptyDraft)`；空白草稿同样命中。
- 覆盖用例：`草稿为空：提示「草稿为空」、一次请求都不发，按钮仍可用`、`草稿仅含空白：…`、`空草稿提示上的重试仍不发请求，放弃关掉提示`。

### 需求 6.4（无可用模型的提示与按钮可用）

- 两种来源（未选模型 / 所选模型不可用）在宿主侧同归 `model-unavailable`（`src/behaviors/polish.ts` 的 `retryable` 位只在宿主侧，不进 client 错误对象），客户端无法分辨，故只断言一条提示形态。
- 用例走真实适配：`createPromptHubApi({ fetchImpl })` 回 422 `{ error: { code: 'model-unavailable' } }`，断言请求路径为 `PROMPT_HUB_API.polish`、面板文案 `=== translate(KEY.errorModelUnavailable)`、`prompt-hub-polish-result` 为 `null`（不伪造结果）、`drafts()` 为 `[]`、`submits()` 为 0、`button.disabled` 为 `false`、`aria-busy` 为 `null`。
- 「未传模型调用」由宿主侧保证并已有覆盖（`tests/behaviors/polish.spec.ts` 的「模型不可用时一次都不调用 stream」），不在 client 侧重造。
- 覆盖用例：`模型不可用：提示取字典并指向设置卡，按钮仍可用、不伪造结果`、`模型不可用的提示上可重试：修好设置后重试会再发一次请求`。

### 复制失败分支（7.2 评审顺带项）

- 返回 `false`：`copied=false`、`copyFailed=true`，`prompt-hub-polish-copy-failed` 渲染 `translate(KEY.errorUnknown)`，`prompt-hub-polish-copied` 不在树上，结果正文与面板留在原地，草稿与 `submit` 不变。
- Promise 拒绝：落到同一条失败提示，不冒泡成未捕获错误。
- 失败后`替换`仍可写草稿且面板关闭——失败提示不挡住唯一的草稿写入路径。
- 只补用例，未改实现。

### 命令与结果

- RED：`pnpm -C packages/dsh-prompt-hub test` → `RC=1`，3 failed / 622 passed，失败全在「空草稿守卫」三条（`期望的元素不在树上`：提示元素未渲染），属行为断言失败而非模块解析失败。落盘 `task-back/impl-7.3-red.log`。
- GREEN：`pnpm -C packages/dsh-prompt-hub test` → `RC=0`，20 files / 625 passed（`polish-action.spec.tsx` 21 例）。落盘 `task-back/impl-7.3.log`。
- 类型：`pnpm -C packages/dsh-prompt-hub typecheck` → `RC=0`。落盘 `task-back/impl-7.3.log.typecheck.log`。
- 门禁：`pnpm fmt` → `RC=0`；`pnpm lint` → `RC=0`；`pnpm check:repo` → `RC=0`。
- 改动面：`src/client/components/panels/polish-action.tsx`、`tests/client/components/panels/polish-action.spec.tsx`（`src/client/**` 未新增中文字面量，`i18n/` 未改）。

### CONCERNS

- 复制失败提示复用 `error.unknown`（「未知错误」），语义偏泛：剪贴板被拒时读起来像未知故障。按票面「不为它改行为」未动；建议后续补一条 `polish.copyFailed` 键。
- 空草稿提示复用 `error` 面板，因而带一个对空草稿无意义的重试按钮；点击只会再走同一守卫（零请求，已在用例中钉住）。若评审要求隐去该按钮，需新增条件渲染。
