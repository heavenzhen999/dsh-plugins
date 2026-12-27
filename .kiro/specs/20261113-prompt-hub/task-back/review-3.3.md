---
STATUS: DONE
TASK: 3.3
RC: 0
EVIDENCE: task-back/review-3.3.md
---

# 评审回执 · 票 3.3 润色端点接线

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.3
- MECHANICAL_RESULTS:
  - Tests: PASS（定向复核 `npx vitest run tests/routes/polish.spec.ts tests/routes/prompts.spec.ts --maxWorkers=1` → `RC=0`，2 文件 / 41 用例；全包证据复用 `task-back/impl-3.3.log` 的 9 文件 / 171 通过 `RC=0`，日志 03:29:26 晚于末次源改动 03:29:10）
  - TBD/TODO grep: CLEAN（0 命中）
  - Secrets grep: CLEAN（0 真凭据；`tests/routes/polish.spec.ts:207` 的 `sk-should-not-leak` 是泄漏负例的假标记串）
  - Static checks: PASS（`check:repo` RC=0 18 段/10 包；`oxfmt --check` RC=0 6 文件；`tsc -b` RC=0；`oxlint` RC=0 26 文件/108 规则；注释无裸 `§数字`）
  - Boundary: WITHIN（`src/routes/polish.ts`、`tests/routes/polish.spec.ts` 新建；`src/routes/index.ts` 清单接线属票面要求；`tests/routes/prompts.spec.ts` 为已声明的票外一行，仅 `makeDeps` 补桩）
  - Boundary audit: CLEAN（无隐藏跨边界耦合；唯一的跨票缺口已被实现方在模块头声明为装配期职责，见 S1）
  - RED phase: VERIFIED（但为装配级，见 S3）
- FINDINGS:
  1. Suggestion（S1）取消/中止的结构性交接缺一条可追踪项：`PolishRouteDeps.polish` 的形状是 `(input: { text }) => Promise<PolishResult>`（`src/routes/polish.ts:59-73`），没有 `provider` / `model` / `signal` 位，与 design §Host / Model 的 `PolishService.polish({ text, provider, model, signal })`（`design.md:405-407`）及 Implementation Notes「`signal` 由请求中止传导到模型调用」（`design.md:415`）不同形。实现方已在模块头明文声明「那条属装配期」（`polish.ts:26-31`），故不是隐藏耦合；但 9.1 装配若只做闭包适配而不扩这个面，需求 6.6（取消）将没有端到端路径——本票的取消用例只钉「契约被误用」形态。
  2. Suggestion（S2）「不记日志」未被用例钉住：`routeError('internal')` 走 `PromptHubRouteError` 分支，`route-face.ts:212-225` 只在非该类型时才调 `logError`，代码路径上「取消不写日志」成立；但 `polish.spec.ts:230-240` 未向 `makeDeps` 注入 `logError` spy，该不变量只由实现保证、无回归网。
  3. Suggestion（S3）RED 只止于装配级：`impl-3.3-red.log:10-20` 的 11 条用例全部倒在同一处 `expect(route).toBeDefined()`（`:25`–`:145` 同一 `AssertionError: expected undefined to be defined`），不证明状态码行为敏感度。敏感度由两次变异补足（见证据明细§8），故不阻塞；但作为流程习惯，RED 宜分两段（装配红 → 断言红）。
  4. FYI（F1）回执的时间戳与实测不符：回执称 `impl-3.3.log` 为 03:28:17，实测 mtime 03:29:26；且 `tests/routes/polish.spec.ts` 的 mtime（03:29:10）晚于两份变异日志（`impl-3.3-red.log` 03:27:57、`impl-3.3-mutation.log` 03:28:00）——变异证据取自测试文件的较早版本。无害：被变异的断言（`timeout`→504、`rate-limited`→503）在最终文件 `:136-154` 逐字仍在，我复核运行 41 通过；但证据链本身不能自证覆盖最终形态，下次请让变异日志晚于末次测试改动。
  5. FYI（F2）路由面实际状态码面比 design §Routes 的 polish 错误列（400/422/503/504，`design.md:431`）宽：经满键表还会产出 502 `network` / 500 `unknown` / 500 `internal`，另守卫段 403/400。`network` / `unknown` 是 §PolishService 明文列出的服务码（`design.md:390`），故非越界；建议 validate 时给该行补注「其余码经满键表」，免得下游读表者误判为不可达。
  6. FYI（F3）回执「本文件零路径字面量」的表述不精确：`polish.ts:4`、`:117` 的注释含完整路径。机械判据不覆盖注释（`prompts.spec.ts:353-367` 的 src 扫描走 `stripComments`；`R-1-HS-ROUTE-2` 判的是 handler 内字面量），且既有 `prompts.ts:222`/`:252` 与 `dsh-git-worktree` 六个动作文件同惯例，故不构成违规。
  7. FYI（F4）`truncated: false` 会被丢弃（只透传 `=== true`，`polish.ts:108`）：与 design「截断时带 `truncated: true`」一致，仅记录取舍，非事实上的截断判定。
- REMEDIATION: N/A（APPROVED）。S1/S2/S3 建议在 9.1 集成收口前消纳，不阻塞本票。
- SUMMARY: 端点完全复用 3.1 的守卫流水线与满键状态表，五条映射逐条钉在响应状态码上并由两次独立变异证明敏感度，码集与 `detail` 泄漏面零改动且负例查的是全文序列化；仅遗留「取消的 signal 传导」这条已声明的装配期交接与两处证据/用例强度建议。

## 变更摘要

- 新增 `src/routes/polish.ts`（131 行，一文件一动作）：`makePolishRoute` 经 `makeGuardedRoute` 装配 `exact POST /polish`，dispatch 只把 `text` 原样交给注入的服务面，成功回 `{ text, truncated? }`，失败经 `routeError(code)` 交满键表。
- `src/routes/index.ts`：导入动作文件、`PromptHubRoutesDeps extends PromptsRouteDeps, PolishRouteDeps`、清单追加 `makePolishRoute(deps)`，注释同步；未动其它端点与顺序语义。
- 新增 `tests/routes/polish.spec.ts`（11 条）：五条映射 + 成功面 2 + 泄漏负例 1 + 取消 1 + 不重复判断 / body 形状 2。
- 票外一行：`tests/routes/prompts.spec.ts:441` 的 `makeDeps` 增 `polish: async () => ({ ok: true, text: '' })`（依赖面并集后的装配形状），`git diff` 除该行只多一行注释，断言与用例数据零变化。
- 未改 `shared/protocol.ts`（码集与状态表零改动）、`behaviors/**`、client 半区、spec 三件；未建提交。

## 证据明细

### 1. 五条映射的真实性 — 通过

- 断言对象是**响应状态码**：`res.writeHead.mock.calls[0][0]`（`polish.spec.ts:69-71`），逐条 `expect(status).toBe(400|422|504|503|422)`（`:122`、`:132`、`:142`、`:152`、`:162`），同条断言整封全等 `{ error: { code } }`（`:123`/`:133`/`:143`/`:153`/`:163`），即同时钉住「无 `detail`、无 `retryable`」。
- 状态码真经表：`polishErrorToRoute` 只做 `routeError(error.code)`（`polish.ts:98-100`）→ `PromptHubRouteError` → 流水线 `writePromptHubError`（`route-face.ts:214-216`）→ `PROMPT_HUB_STATUS_BY_CODE[code]`（`route-face.ts:47`）。路由文件与用例内均无状态码字面量映射表。
- 无兜底：`polish.ts` / `route-face.ts` / `protocol.ts` 内 `?? 500` 只出现在注释里（`route-face.ts:16`、`protocol.ts:13`、`:96`）；`routeError(code)` 的入参是封闭联合，未列表的码在编译期缺键。不存在「没列出的码 → 500」把用例骗过的路径。
- 变异②（把 `rate-limited` 吞成 `internal`）→ `expected 500 to be 503`，正是该兜底形态的负例，证明校验对准映射而非仅对准装配。

### 2. 码集零改动 — 通过

- `git status --porcelain src/shared/protocol.ts src/behaviors/polish.ts` 无输出：本票未碰码集与状态表。
- 逐项核对 13 码封闭联合（`protocol.ts:62-75`）与满键表（`:101-115`）：`loopback-denied` 403、`body-invalid` 400、`invalid-entry` 400、`empty-draft` 400、`not-found` 404、`model-unavailable` 422、`auth` 422、`rate-limited` 503、`timeout` 504、`store-write-failed` 500、`network` 502、`unknown` 500、`internal` 500。
- `prompts.spec.ts:333-351` 的「满键表逐码一致」断言在本次复核运行中通过（41 passed）。
- `PROMPT_HUB_API.polish` 早在本票之前已存在（`protocol.ts:34`，3.1 落点），本票未新增常量。

### 3. `detail` 负例能否挡泄漏 — 通过（查的是全文序列化）

- 假服务的失败对象确实带着三样字样：`provider: 'deepseek-provider-x'`、`model: 'secret-model-7b'`、`credential: 'sk-should-not-leak'`（`polish.spec.ts:205-207`），并附 `retryable: false`。
- 断言四层（`:215-222`）：`status === 422`、`payload.error.code === 'auth'`、`payload.error.detail === undefined`、`JSON.stringify(payload)` 对三个字样逐一 `not.toContain`。第三层挡「塞进 detail」，第四层挡「换个字段漏出去」，不是只查某个字段。
- 实现侧只有 `routeError(error.code)` 一个出口，没有把失败对象摊进 `detail` 的通道（`polish.ts:98-100`、`route-face.ts:214-216`）；`PromptHubErrorDetail` 的类型位也只收 JSON 标量与字段级错误（`protocol.ts:83`）。

### 4. 取消处置的判据 — 通过（含一处强度建议，见 S2）

- 分支：`ok: false` 且 `error === undefined` → `throw routeError('internal')`（`polish.ts:110-111`）→ 500 `internal` 信封、无 `detail`、不新增码、不复用 `model-unavailable`；用例 `polish.spec.ts:230-240` 钉住 500 + 全等信封。
- 与 design 自洽：design 把取消排除在错误通道外、明禁新增码与复用 `model-unavailable`（`design.md:411`）。本层既不新增码也不复用，取信封里唯一的中性形态；`unknown` 会被 UI 当「可重试失败」，故不取——判据在模块头写全（`polish.ts:23-31`）。
- 「不记日志」与接缝口径一致：`route-face.ts:212-225` 只在**非** `PromptHubRouteError` 时调 `logError`，本条走的是 `PromptHubRouteError`，因此不产生任何日志——口径一致，不是「一边说不记、一边经接缝输出」。
- 强度不足：无用例以 `logError` spy 钉住「零调用」（S2）。
- 缺口（S1）：该分支在当前形状下不可达，因为 deps 面没有 `signal`。

### 5. 不重复判断 — 通过

- dispatch 只转发草稿文本：`deps.polish({ text: textOf(body) })`（`polish.ts:105`）；`isPolishBody` 只判 `typeof body.text === 'string'`（`:81-83`），属 body 形状校验（design §Routes 把 400 形状校验划给路由层），不判空白、不读配置、不判模型。
- 用例钉住：空白草稿原样交给服务且只调一次、状态码完全由服务码决定（`polish.spec.ts:247-261`）；`text` 非串 → 400 `body-invalid` 且服务零调用（`:263-273`）。
- `truncated` 按透传处理（`polish.ts:106-109`），未见按长度自行截断或自行判定截断；用例分别钉「不带该键」（`:172-181`）与「透传 true」（`:183-191`）。
- `provider` / `model` / `retryable` 一个都没读（全文件仅注释提及），双 `retryable` 不会造成映射歧义。

### 6. 守卫复用与路径常量 — 通过

- `makePolishRoute` 全经 `makeGuardedRoute`（`polish.ts:122-131`），未自写 `res.writeHead` / `res.end` / 流读取；loopback 403 → body 400 → 业务 → 响应 四段顺序由 `route-face.ts:186-226` 统一承担，本票未复制第二套。
- 未自造信封：错误写出全走 `writePromptHubError`，与 3.2 同一接缝。
- 路径只取常量（`polish.ts:124`）；`prompts.spec.ts:353-367` 的「src 内除 `shared/protocol.ts` 外零 `/api/dsh-prompt-hub` 字面量（stripComments）」在本轮通过。注释里的路径字样见 F3，不违规。

### 7. 票外改动 — 恰如所述

`git diff tests/routes/prompts.spec.ts` 只有一个 hunk：`makeDeps`（`:441-444`）追加 `polish` 假实现 + 一行说明注释；未改任何 `it` / 断言 / 用例数据。这是依赖面并集后的形状要求，最小且可解释（FYI 级：3.2 的测试工厂自此形状依赖 3.3 的 deps，属可接受的面内耦合）。

### 8. RED / 变异 / 门禁 — RED 装配级；变异独立；门禁独立复核全绿

- RED：11 条全部红在 `expect(route).toBeDefined()`（`impl-3.3-red.log:25`–`:145`），`RC=1`。属装配级（S3）。
- 变异①：改 `protocol.ts` 的 `timeout: 504 → 500`（`git diff` 已回显）→ `expected 500 to be 504`，`RC=1`；`git checkout --` 还原后 `RESTORED_RC=0`、41 passed、`RESTORED_OK`（`impl-3.3-mutation.log:1-19`）。
- 变异②：在 `polishErrorToRoute` 内把 `rate-limited` 吞成 `internal`（`:23-25`）→ `expected 500 to be 503`，`RC=1`；反向改回并以 grep 复核 `return routeError(error.code)` 复原（`:33-34`），`RESTORED_RC=0`、41 passed、`RESTORED_OK`（`:35-38`）。两次变异命中的目标断言互不相同，各自成一因一果，故独立；还原均以「全量 routing 用例 41 通过」收口。
- 门禁独立复核（本评审自己跑）：`pnpm check:repo` RC=0（18 段/10 包）、`pnpm exec oxfmt --check` RC=0、`pnpm exec tsc -b packages/dsh-prompt-hub` RC=0、`oxlint` RC=0（26 文件/108 规则）。
- 注释裸 `§数字`：`grep -n '§[0-9]'` 在 `polish.ts` / `polish.spec.ts` / `index.ts` 零命中。
- 未重复跑全量 suite：全包 171 通过取 `impl-3.3.log`（RC=0），新鲜性成立（末次源改动 03:29:10 < 日志 03:29:26）；本次只跑两个路由 spec（41 passed）。

### 9. requirements / design 一致性

- 需求 6.5：错误按类别可读（信封 `code`）且不含模型名与凭据（用例 + 实现单出口）；草稿不动（路由不改 draft 亦不改条目）。通过。
- design §Routes polish 行：成功 `{ text, truncated? }`、错误 400/422/503/504 五码齐备；守卫顺序与信封形状与 design 一致。通过（实际状态码面更宽，见 F2）。
- design §Testing Strategy：`detail` 无模型名这条指派给 `tests/routes/polish.spec.ts`——本票正落在该文件。通过。
- 需求 6.3/6.4（空草稿、未选模型的前端提示）未被虚挂到本票，与票面「不虚挂 6.3/6.4 验收面」一致。
