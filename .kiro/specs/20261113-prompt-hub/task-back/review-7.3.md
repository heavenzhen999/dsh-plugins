---
STATUS: DONE
TASK: 7.3
VERDICT: APPROVED
RC: 0
EVIDENCE: task-back/review-7.3.md
---

# 评审 7.3 — 润色按钮的空草稿与无模型提示

## 事实来源

- 改动面（`git status --porcelain -uall`）：`src/client/components/panels/polish-action.tsx`（+31/−8）、`tests/client/components/panels/polish-action.spec.tsx`（+184/−8）、`task-back/impl-7.3.md`（未跟踪）。`src/client/i18n/**` 未改，`tasks.md` 未改。
- 证据新鲜度：`polish-action.spec.tsx` 15:02:15 → `impl-7.3-red.log` 15:02:21 → `polish-action.tsx` 15:02:53 → `impl-7.3.log` 15:03:04。代码最后一次改动早于 GREEN 证据，证据有效，未复跑测试。
- 本次新跑：`pnpm -C packages/dsh-prompt-hub typecheck` → `RC=0`（`tsc --noEmit` 无输出；与 `impl-7.3.log.typecheck.log` 的 `RC=0` 一致）。

## 机械检查

| 检查 | 结果 |
|---|---|
| 回归安全 | PASS — `impl-7.3.log` 20 files / 625 tests，`RC=0`；`polish-action.spec.tsx` 21 例 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（两文件零命中） |
| 硬编码密钥 | CLEAN |
| 类型 / 静态检查 | PASS — `tsc --noEmit` `RC=0` |
| 边界 | WITHIN — 仅 `client/panels/polish-action.tsx` 与其同名 spec，均在 `_Boundary: client/panels/polish-action_` 内 |
| 边界审计 | CLEAN — 不为本票新增跨面依赖；测试侧新增对 `client/behaviors/api.ts` 的真实适配引用（只引用、未改），属把「码 → 键」映射钉住的正当做法 |
| RED 阶段 | VERIFIED |
| 中文文案面 | CLEAN — 源码零中文字符串字面量（中文只出现在注释），文案一律 `t(KEY.*)`；`i18n/` 未动 |
| 裸章节坐标 | CLEAN — 两文件零 `§` 命中；注释只写「需求 6.3」这类需求 ID，未照抄 design 行区间 |

## 逐条核实

### 1. 空草稿路径是否真的零请求

真的零请求，且断言有效。`polish-action.tsx:320-328` 的 `runPolish` 在 `draft.trim() === ''` 时 `setState({ phase: 'error', key: KEY.errorEmptyDraft })` 后 `return`，不触碰 `startPolishRun`；`startPolishRun`（`:123-166`）对请求面是**同步**调用（`void call(text).then(...)`），所以点击返回后立刻读 `harness.calls()` 就能证明「一次都没发起」，不是抢在异步之后的空窗断言。替身本身会记录每次 `polish(text)`（`spec:179-186`），`calls()` 恒 `[]` 即零请求。

「仅空白」覆盖到位：`must(...error).textContent === translate(KEY.errorEmptyDraft)` + `calls() === []`，草稿取 `'   \n\t  '`（spec「草稿仅含空白」例）。第三条用例把「在空草稿提示上点重试」也钉成零请求，并验证「放弃」能关面板——防止重试按钮被当成后门。

### 2. 提示是否取自字典键

合格，不是写死字符串。断言形如 `expect(textContent).toBe(translate(KEY.errorEmptyDraft))`，而 `translate` 读的是真实 zh 字典（`spec:51`，`src/client/i18n/index.ts` 的 `zh`）。无可用模型例同样断言 `translate(KEY.errorModelUnavailable)`，且走真实 `createPromptHubApi({ fetchImpl })` 回 422，断言的仍是「码 → 族 → 文案键」这条生产映射，不是替身返回一个键。

### 3. 无模型路径：是否让需求 6.4 的「未选模型」退化

需求 6.4 原文只约束提示行为：「如果尚未选择模型或所选模型不可用，那么系统应当提示需要先选择模型并指引到设置卡，不静默失败、不伪造结果。」——**没有**要求本地拦截、没有要求不发请求。design 的错误策略还明文把判定放在宿主：「无模型/模型不可用 → 422/503 `model-unavailable`，前端提示去设置卡（需求 6.4）」。

宿主侧事实已核实：`src/behaviors/polish.ts:228-234`（未选模型 → `model-unavailable`，`retryable: true`）、`:318`（`llm` 缺失直接回该码，不发起调用）；`tests/behaviors/polish.spec.ts:584`「未选模型与模型解析失败同走 `model-unavailable` 出口……两者都不发起调用」。即真实使用中的代价是**一次本地 loopback 请求（422），不触发任何模型调用**，与需求与 design 均不冲突。

结论：可接受的实现取舍，不判缺陷。客户端也确实没有可用性信号可读（provider/model 在宿主 `Config` 的 `Volatile`，协议面无读端点；设置卡里的 `value`/`providers` 是宿主注入的卡片 props，未经装配面接入按钮）。登记为 FYI-1，若要减少这次必然失败的往返，需要装配面把配置面喂给按钮，属 9.1/后续票。

### 4. 空草稿提示复用 error 面板 + 无意义「重试」

不是需求 6.3 的退化。6.3 原文只要求「提示『草稿为空』且不发起调用」，两条都满足；重试按钮点击后重走同一守卫（零请求已在用例中钉住），「放弃」可关面板，`Esc` 也能关（`state.phase !== 'idle'` 时挂监听）。代价只是多一个不产生副作用的多余按钮。判 Suggestion-1。

### 5. 「按钮仍可用」是否真被断言、与「进行中禁用」是否冲突

断言到位且不冲突。`disabled={running}`（`polish-action.tsx:506`），`running` 只在 `phase === 'running'` 为真；空草稿两例断言 `button.disabled === false`，无可用模型例断言 `disabled === false` 且 `aria-busy === null`；而「模型不可用的提示上可重试」例显式断言重试后 `calls()` 变 2 且 `disabled === true`——两条规则互不吞并。

### 6. 复制失败分支补充用例

断言的是行为，不是「不抛」：`writes` 收到结果正文、`prompt-hub-polish-copy-failed` 文案等于 `translate(KEY.errorUnknown)`、`prompt-hub-polish-copied` 不在树上、结果正文与面板仍在、`drafts()` 为 `[]`、`submits()` 为 0；拒绝分支落到同一提示（`copyResult` 的第二参数处理，`polish-action.tsx:359-368`），并且「失败后仍可替换」例证明失败提示不挡住唯一写路径。

文案复用 `error.unknown` 让「剪贴板被拒」读作「未知错误」：design 的表述是「（复制）失败按**同一错误提示语义**处理」，故不算偏离设计；但需求 6.7 的「可读错误反馈」管的是模型调用失败，这条不落在其射程内。判 Suggestion-2（后续补 `polish.copyFailed` 键，需同时动 `i18n/`，超出本票边界，当时不动是正确取舍）。

### 7. RED 证据

VERIFIED。`impl-7.3-red.log`：`RC=1`，3 failed / 622 passed（625 与 GREEN 总数自洽），三条失败全在「空草稿守卫」，失败形态是 `must()` 抛「期望的元素不在树上」——即 `prompt-hub-polish-error` 未被渲染，属**行为断言失败**，非模块解析 / 导入失败（同次运行其余 19 个文件全绿，说明解析面无问题）。

### 8. 规范与自洽

- `src/client/**` 零中文字面量（除 `i18n/`）：命中项全在注释；`i18n/index.ts` 未改，`errorEmptyDraft` / `errorModelUnavailable` 两键在 7.2 前后已就位，实现报告「字典未动」属实。
- 无裸章节坐标：两文件零 `§`；注释与用例标题只引需求 ID。
- `RC=` 行与计数自洽：`impl-7.3.log` 第 61 行 `RC=0`（625 passed）、red log 第 125 行 `RC=1`（3 failed / 622 passed），二者相加等于总数。
- 边界守住：实现只动 `polish-action.tsx`；`i18n/` 的「未改」是正当的（无需新增键，复用已有键），不是漏改。

## FINDINGS

1. **FYI-1（需求 6.4 的取舍，非缺陷）** — 「未选模型」在真实使用中先发一次必然 422 的 loopback 请求（宿主不发起模型调用）。6.4 原文只约束提示与「不静默失败、不伪造结果」，design 又明文把判定指派给宿主 422/503，故这是设计内路径而非漂移。后续若要本地预检，须由装配面把配置面接进按钮（9.1 或新票），不宜在本票越界。
2. **Suggestion-1** — 空草稿提示复用 `error` 面板，因而带一个对空草稿无意义的「重试」按钮（点击只重走同一守卫，零请求已被用例钉住），建议 `key === KEY.errorEmptyDraft` 时隐去重试，非阻塞。
3. **Suggestion-2** — 复制失败复用 `error.unknown`（「未知错误」）语义偏泛；design 允许「同一错误提示语义」，但读起来像未知故障。后续可补 `polish.copyFailed` 键（需动 `i18n/`）。
4. **Suggestion-3** — 「无可用模型」的提示是纯文本，未提供跳到设置卡的动作。需求 6.4 的「指引到设置卡」按文本解读已满足；若要可点击跳转，需新通道，登记备查。
5. **FYI-2（票面文本问题，不判实现）** — `tasks.md`（248 行）的可观察完成写「断言两条提示文案取自字典键、且无请求发出」。字面套到 6.4 会与 design 的 422 机制冲突；6.3 才是「不发起调用」的承载条款。建议后续票面把「无请求发出」限定在 6.3，避免误导后续实现者去追不存在的能力。

## 结论

需求 6.3 的「提示 + 不发起调用」由行为断言（零请求计数 + 字典键文案 + 按钮可用）完整钉住，RED 证明用例具备失败能力；需求 6.4 按 design 规定的宿主 422 归一满足，判定为可接受取舍并留档。四条发现均非阻塞，无 Critical / Important。APPROVED。
