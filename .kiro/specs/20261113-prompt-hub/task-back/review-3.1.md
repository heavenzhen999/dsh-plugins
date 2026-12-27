---
STATUS: APPROVED
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- **APPROVED**（第二轮复审）。上轮唯一阻断项已闭合：catch 的日志消息只含端点 / 阶段 / 错误类名，`describeCause` 与 `stack ?? name: message` 已删除，`src/` 路由面零处把原文送进日志或响应；`prompts.spec.ts` 的负例断言对「回退到回显原文」敏感。
- 口径一致：`route-face.ts` 模块头、接缝文档、流水线第 3 步、catch 注释，与 `protocol.ts:60` 五处均为「原文既不进响应也不进日志，日志只记端点 / 阶段 / 错误类名」，旧句「只落到 host 侧日志」零残留。
- 附带项：`route-face.ts:198` 重复判空已删（行为不变）。
- 机械面（本轮实测）：`test` RC=0（7 files / 103 tests，log 21:36:09 晚于末次改动 21:36:01）、`typecheck` RC=0（本轮复跑）、`check:repo` RC=0（本轮复跑，log 内那条早于本轮改动）、边界 WITHIN（只动三文件）。
- 不阻断的遗留：`impl-3.1.log` 未含回执宣称的 `tsc` 输出与 `RC` 行，`check:repo` 那条也早于本轮改动（我已复跑补证）；日志用例缺正向断言（消息含 path / 类名），空消息也能通过。

## 证据明细

目录：一、`git status --porcelain`；二、三处整改逐条核实；三、原文泄漏面全量排查（含「别处」）；四、负例断言的变异敏感度；五、本轮实测命令与结果；六、遗留项（均不阻断）。

### 一、`git status --porcelain`

```text
 M .kiro/specs/20261113-prompt-hub/design.md     # 控制器裁决的 409 删除（非本轮）
 M packages/dsh-prompt-hub/package.json          # devDep（非本轮）
 M pnpm-lock.yaml
?? .kiro/specs/20261113-prompt-hub/handoff.md
?? .kiro/specs/20261113-prompt-hub/task-back/impl-3.1.md
?? .kiro/specs/20261113-prompt-hub/task-back/review-3.1.md
?? packages/dsh-prompt-hub/src/routes/
?? packages/dsh-prompt-hub/src/shared/protocol.ts
?? packages/dsh-prompt-hub/tests/routes/
```

本轮只改三文件（`route-face.ts` / `protocol.ts` / `prompts.spec.ts`），仍全部 untracked，故按 `git status` 定范围后直读；`tasks.md` 未改、未建提交。文件 mtime：`prompts.spec.ts` 21:34:33、`protocol.ts` 21:35:24、`route-face.ts` 21:36:01，log 21:36:09。

### 二、三点整改逐条核实

**① 日志消息结构化 —— 闭合**

- `route-face.ts:219-223`：`const kind = cause instanceof Error ? cause.name : typeof cause` → `spec.logError?.(\`dsh-prompt-hub 未预期异常 @ ${spec.path} stage=dispatch type=${kind}\`, { path: spec.path, stage: 'dispatch' })`。消息里只有常量路径、固定阶段字面量与错误类名；`cause.message` / `cause.stack` 不参与拼接。
- `describeCause` 已删（原 108-118 行整块消失），`wc` 239 → 228 行，逐行读过无残留函数体。
- 旧口径注释四处已改写：模块头 12-14 行、接缝文档 104 行、流水线第 3 步 174 行、catch 注释 213/218 行；均与 `protocol.ts:60` 一致（「原文既不进响应也不进日志」）。
- 接缝签名与缺省行为未变（`logError?: PromptHubRouteLogError`，缺省不输出、无 console import），装配仍在后续票，`src/index.ts` 未改。

**② `protocol.ts` 注释 —— 闭合**

`protocol.ts:59-60`：「`internal` 是守卫流水线对**未预期异常**的兜底码：原文既不进响应也不进日志——日志只记错误码与阶段（设计 §Monitoring），不记模型名与凭据。」全文件 `grep '只落到 host 侧日志'` 零命中，无新旧两套口径并存。

**③ 负例断言 —— 闭合（详见第四节）**

`prompts.spec.ts:256-274`：`toHaveBeenCalledTimes(1)` + 第二参 `toEqual({ path: PROMPT_HUB_API.prompts, stage: 'dispatch' })` + 消息 `not.toContain('provider deepseek/secret-model 抛出的内部细节')`、`not.toContain('secret-model')` + 响应 500、`code === 'internal'`、`detail` 为 `undefined`、响应体不含原文。断言用的两个字面量与 259 行注入的 `new Error('provider deepseek/secret-model 抛出的内部细节')` 同源（后者是前者的子串），不是永不可能出现的串。

**④ 重复判空 —— 闭合**

`route-face.ts:198`：`parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)`，原「第二处 `parsed === null`」已删，零行为变化。

### 三、原文泄漏面（含「别处」）

全包扫描 `grep -rn 'String(cause)|\.stack|String(err|cause\.message|JSON.stringify(cause)' packages/dsh-prompt-hub/src`：

- `behaviors/store.ts:255`（`toWriteError` 里 `cause.message`）：**不构成泄漏**——`behaviors/prompt-service.ts:166` 把它翻成 `{ error: { code: 'store-write-failed', path, operation } }`，原文只留在 `StoreWriteError.message`（服务层内部，3.2 接线时由 `PromptHubRouteError(code, { path, operation })` 承载），响应信封与日志都拿不到它。
- `routes/` 面：零命中（无 `describeCause`、无 `stack`、无 `cause.message`、无 `String(cause)`）。
- `toDetail` 之类转换器：本包不存在；`writePromptHubError` 只接受 `PromptHubErrorDetail`（`string | number | boolean | readonly PromptFieldError[]`），`internal` 分支调用时第二个参数缺省，信封恒为 `{ error: { code: 'internal' } }`。
- 响应构造：`writeJson(res, 200, payload)` 只在成功路径，异常路径无其它写出点。

### 四、负例断言的变异敏感度

- 注入：`dispatch` 抛 `new Error('provider deepseek/secret-model 抛出的内部细节')`（259 行）。
- 断言对象：`const logged = String(logError.mock.calls[0]?.[0])`（267 行）——即接缝收到的**实际消息文本**。
- 三种回退形态都会红：改回 `stack`（含 `Error: <message>`）、只回 `cause.message`（等于断言字面量）、`String(cause)`（前缀 `Error: `）。因此该断言能挡住未来任何「把原文塞回日志」的改动。
- 边界（见第六节）：缺正向断言，消息变成空串也能过——不影响本轮放行（上下文 `{ path, stage }` 已钉住，痕迹仍在）。

### 五、本轮实测命令与结果

| 检查 | 命令 / 来源 | 结果 |
|---|---|---|
| 单包测试 | 读 `task-back/impl-3.1.log`（21:36:09，晚于末次改动 21:36:01） | PASS：7 files / 103 tests，RC=0 |
| 全包类型 | `pnpm -C packages/dsh-prompt-hub typecheck > /tmp/tc31b.log` | TC_RC=0（`$ tsc --noEmit` 无输出） |
| 仓库门禁 | `node scripts/check-repo.mjs > /tmp/cr31b.log` | CR_RC=0（18 段 / 10 包） |
| RED 性质 | `impl-3.1.md:26-32` 内联引用 | 断言级：`expected '…未预期异常 @ /api/dsh-promp…' not to contain 'provider deepseek/secret-model 抛出的内部细节'`，1 failed / 102 passed；红因即旧实现消息带原文。未单落 `.log`（无模块缺失风险，import 指向已存在的 `routes/shared/route-face.ts`） |
| 口径残留 | `grep -n '原文\|日志\|message\|stack'` 三文件 | 五处口径一致；仅注释与类型名命中 |
| 边界 | 与 `_Boundary: routes/index, shared/protocol_` 比对 | WITHIN（三文件均在票内） |

### 六、遗留项（均不阻断）

1. **FYI · 证据留痕与回执不符**：`impl-3.1.log` 只有三条命令（`vitest`(旧)、`check-repo`、`vitest`(新)），既无回执宣称的 `pnpm exec tsc -b` 输出，也无任何 `RC=` 行，且 log 里那条 `check-repo` 早于本轮改动。实质无碍（我本轮复跑 typecheck / check:repo 均 RC=0），但按「验收命令 ≤40 行 + 必带退出码」的纪律，追加时应补 `TC_RC=` / `CR_RC=` 与 `tsc` 段。
2. **Suggestion · 日志用例缺正向断言**：建议补 `expect(logged).toContain(PROMPT_HUB_API.prompts)` 与 `expect(logged).toContain('type=Error')`，否则接缝消息退化成空串仍能通过（痕迹只剩上下文对象）。
3. **FYI · design §Monitoring 措辞**：design 写「日志只记**错误码与阶段**」，实现记的是「端点 + 阶段 + 错误类名」（未显式带 `code=internal`）。语义无风险（不含模型名/凭据），若 3.2 接 `ctx.logger` 时想完全贴合措辞，可在消息里补 `code=internal`。

### 七、一句话结论

上轮阻断项已按 REMEDIATION 收敛（日志只留结构化字段、注释口径统一、负例断言对回退敏感），原文泄漏面在路由侧为零且 store 侧 message 未进信封；三道机械化门禁本轮全部实测为绿，放行 3.1。
