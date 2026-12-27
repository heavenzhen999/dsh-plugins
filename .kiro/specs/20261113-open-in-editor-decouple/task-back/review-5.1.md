---
STATUS: DONE
VERDICT: APPROVED
TASK: 5.1
RC: 1
EVIDENCE: /tmp/r51-test.log · /tmp/r51-tc.log · /tmp/r51-lint.log · /tmp/r51-fmt.log · /tmp/r51-repo.log · /tmp/r51-mut.log · /tmp/r51-EMPTY_NOT_CACHED.log · /tmp/r51-OFFICIAL_PATH.log · /tmp/r51-NO_SINGLEFLIGHT.log · task-back/impl-5.1.log
---

## 变更摘要

`RC` = `pnpm -C packages/dsh-open-in-editor test` 的退出码（1；9 个失败文件**全为**后续票承接的模块解析失败，本票新 spec `tests/client/components/menu/editors-api.spec.ts` **16/16 通过**）。评审对象：新增 `src/client/components/menu/editors-api.ts` + 其 spec，删除 `apps-api.ts` + 其 spec（`git status --porcelain -uall` 仅这四项加 `impl-5.1.md`，无已跟踪文件被改动）。七点判定**全部成立**：路径零官方前缀（含源码全文断言）、记忆化四条逐条与旧实现同构且经四个变异证明有效、错误形态与既有 `open-editor: HTTP <status> (<code>)` 契约一致、载荷/请求体与 `shared/protocol.ts` 线类型咬合、测试用全等 + 源码 `readFileSync` 双保险、`apps-api` 删除后无遗留 fixture、typecheck 52 条无一条指向本票新文件。判 APPROVED；一条 Important 为**控制器侧范围缺口**（`builtin-editors.ts` 的重复探测/打开无票承担删除，见 Finding 1），非本票代码违约。

目录：机械检查 / 七点判定 / 变异测试证据 / 非阻塞发现

## 机械检查

| 检查 | 结果 |
| --- | --- |
| Tests | FAIL（`pnpm -C packages/dsh-open-in-editor test` RC=1，`Test Files 9 failed \| 16 passed (25)`、`Tests 238 passed (238)`）；新 spec **16/16 通过**；9 个失败文件全部是 `Failed to resolve import` / `Cannot find module`（`apps-api.ts`、`commands/*` 已删），零逻辑断言失败 |
| typecheck | FAIL 但**可归因**：52 条 `error TS`，`grep -c 'editors-api'` = **0**；分布 `settings-card.spec.tsx` 19 / `open-in-editor-settings-card.tsx` 15 / `behaviors/index.spec.ts` 4 / `service-face.spec.tsx` 3 / `open-in-app-menu.spec.tsx` 3 / `smoke.spec.ts` 2 / `workspace-menu.spec.tsx` 2 / `open-in-app-menu.tsx` 2 / `rows.tsx` 1 / `run-api.ts` 1 = 52 |
| 占位标记 | CLEAN（两新文件 `TBD\|TODO\|FIXME\|HACK\|XXX` 零命中） |
| 密钥 | CLEAN（`api[_-]?key\|secret\|password\|bearer ` 零命中） |
| lint / fmt / repo | `pnpm lint` RC=0 · `pnpm fmt:check` RC=0（562 文件） · `pnpm check:repo` RC=0（18 段 / 9 包） |
| Boundary | WITHIN：`_Boundary: EditorsApi, apps-api.ts_` — 新增两文件 + 删两文件（含同面 spec），无越界改动 |
| RED phase | VERIFIED：`impl-5.1.log:1337-1339` `Cannot find module '../../../src/client/components/menu/editors-api.ts'` |

## 七点判定

**1. 路径不含官方前缀 — PASS。**
`editors-api.ts` 全文 `grep 'open-in-app'` 零命中（含注释）。两条请求都取 `shared/protocol.ts` 的 `OPEN_IN_EDITOR_API.editors` / `.openEditor`（`protocol.ts:16,18` = `/api/dsh-open-in-editor/editors`、`/api/dsh-open-in-editor/open-editor`）。spec 里出现的 `/open-in-app/` 只有三处，且全是**守卫语义**（`OFFICIAL_PREFIX` 常量、断言标题、`expect(source).not.toContain(...)`），非误导性残留。

**2. 记忆化四条逐条对齐 — PASS（逐条同构）。**
① 成功含空表才缓存：`if (result !== null) editorsCache = result`，`[]` 不是 `null` → 缓存；spec「成功（含空表）才写缓存」用 `okEditors([])` + 二次调用只发 1 次钉住。
② 失败不缓存可重试：`return result ?? []` 不写；spec 以「500 → 网络 reject → ok」三次调用序列钉住。
③ abort 只作用本次等待：`onAbort` 只 `resolve([])`，不碰共享 `pending`；spec 断言 abort 后本次得 `[]`、同时刻的 `shared` 仍得 `[qoder]`、缓存在随后的第三次调用命中。
④ 并发复用 in-flight：`editorsInFlight ??=` 保留；spec 并发两次 → `calls` 长度 1。
与 `git show HEAD:…/apps-api.ts` 对照：结构逐行对应（仅 `apps→editors` 改名、载荷守卫从「元素是 string」换成「id 属名册的对象」）。

**3. 打开失败错误形状 — PASS（未退化，且与既有契约同源）。**
`openEditorErrorOf` 解析本包信封 `{ error: { code, detail } }`（与 host `src/routes/open-editor.ts:62` 实写一致），抛 `Error`，message = `open-editor: HTTP <status> (<code>) detail=<json>`；非 JSON 体退化为只留状态码。旧实现用官方信封 `{code,message}` 拼 `open-in-app: HTTP <status> (<code>: <message>)`——**旧实现同样只把码放在 message**，没有独立字段，故不存在「退化成原始 Response」的退化。新 message 前缀 `open-editor: HTTP ` 与 `builtin-editors.ts:138` 既有格式**逐字同形**，消费方 `openEditorFailureText` 的正则 `/^open-editor: HTTP \d+(?: \(([^)]*)\))?/`（`open-in-app-menu.tsx:246`、`rows.tsx:277`）无需改动即可取码。

**4. 值域与响应类型 — PASS。**
探测按 `OpenEditorsPayload` 读 `payload.editors`，非数组 → 空表，元素过 `isEditorStatus`（三字段皆字符串 **且** `editorSpecOf(id) !== undefined`，名册外 id 丢弃）；打开体 `OpenEditorRequest = { editorId, cwd }`（`protocol.ts:55`）。名册过滤是对旧实现（只判 `typeof id === 'string'`）的**值域强化**，与 design 1.x「名册顺序 ∩ 已装」及同目录 `builtin-editors.ts:33` 的口径同源，不是新耦合。

**5. 测试真断言 — PASS（经变异验证有效，非只测顺风路径）。**
路径侧三道：`toEqual([editors, openEditor])` 全等 + 逐条 `not.toContain('/open-in-app/')` + `readFileSync` 读源码全文断言 `not.toContain`（能抓注释/任何残留）。缓存侧：失败不写入用三次调用序列钉住。四个手工变异全部使 spec 变红（见下节），包括「空表不缓存」与「去单飞」这两个最易漏的语义——证明这些用例不是装饰。

**6. 删除是否干净 — PASS（消费方残留全部已归口）。**
`apps-api.ts` 的 import 残留：`open-in-app-menu.tsx:28`、`rows.tsx:42`（任务 8 预期）、`open-in-editor-settings-card.tsx:58`（任务 6.1，impl 报告第 38 行自认）；测试侧 `open-in-app-menu.spec.tsx`、`service-face.spec.tsx`、`workspace-menu.spec.tsx` 的 import/mock 与 `settings-card.spec.tsx:30` 的 `vi.mock('…/apps-api.ts')`。删掉的 `apps-api.spec.ts` 的 helper（`okApps` / `nonOk` / `stubFetch`）全部定义在 spec 内部、随文件一起消失，无外泄；`workspace-menu-fakes.ts` 对该模块零引用（`grep` rc=1）。

**7. typecheck 新增错误全在消费方 — PASS。**
52 条实测，`grep -c 'editors-api'` = **0**，即**没有一条**指向 `editors-api.ts` 或 `editors-api.spec.ts`；文件集合与 impl 报告第 25–30 行所列待改面逐一对应（`settings-card.spec.tsx`/`open-in-editor-settings-card.tsx`/`behaviors/index.spec.ts`/`smoke.spec.ts`/`service-face.spec.tsx`/`open-in-app-menu.spec.tsx`/`workspace-menu.spec.tsx`/`open-in-app-menu.tsx`/`rows.tsx`/`run-api.ts`）。与 4.2 基线 43 条相比 +9，全部来自删文件后的既有引用，方向正确。

## 变异测试证据（手工施加 → 复跑单 spec → `cp` 还原并 `cmp` 逐字节确认为 identical）

| 变异 | 期望被哪条抓住 | 实测 |
| --- | --- | --- |
| 失败也写缓存（`editorsCache = result ?? []`） | 「失败…不写缓存（可重试）」 | 1 failed / 15 passed ✓ |
| 空表不写缓存（`result.length > 0`） | 「成功（含空表）才写缓存」 | 1 failed ✓ |
| 探测路径改 `/open-in-app/apps` | 源码全文断言 + 路径全等 | 3 failed ✓ |
| 去单飞（`??=` → `=`） | 并发单飞 + abort 用例 | 2 failed ✓ |

## 非阻塞发现

1. **Important（控制器侧范围缺口，非本票违约）**：`src/client/components/menu/builtin-editors.ts` 已完整实现 `loadBuiltinEditors` / `openBuiltinEditor`（探测 + 记忆化 + 打开 + 同形错误），与本票新数据面**功能重复**（两份并行实现同一 wire 契约）。design.md:180 明确该文件应「保留位置替代纯函数」，但 `tasks.md` 全文 `grep 'builtin-editors'` = **0 命中**，5.2 的 `_Boundary: mergeBuiltinEditors_` 也不含这两个导出 → **没有任何票承担删除重复**。需在 5.2 或 10.1 补上「移除 `builtin-editors.ts` 的探测/打开，消费方改接 editors-api」的范围，否则两份并行面永久共存，将来改错误格式或路由必漏一份。
2. **Suggestion**：失败信息只有 `message` 字符串承载状态码/错误码，无结构化字段；三处消费方各持一份同形正则。与旧实现、`builtin-editors.ts` 完全同形、design:495 也只要求「抛带状态码与错误码的 Error」，故不违约；但收口时（任务 8）宜把解析提到共享面，避免三份正则一起碎。
3. **Suggestion**：`impl-5.1.md:23` 称「10 个文件加载失败」，实测 **9** 个；且 `tests/client/client-index.spec.ts`、`tests/client/behaviors/session-path.spec.ts`、`tests/client/components/menu/service.spec.ts` 三条**不在**派发时给的「已知红点」清单里（其红来自 `open-in-app-menu.tsx` 的传递 import，非本票新文件）。归口仍成立（10.1 的「包内测试全绿」兜底），仅清单需补全这三条以免后续误判为新增红点。
4. **FYI**：相对 URL（`fetch(OPEN_IN_EDITOR_API.editors)`）取代旧实现的 `new URL(route, openInAppHostBase())`。浏览器下等价；host/vitest 下相对 URL 会抛 `TypeError` 并被 `catch` 成空表（旧实现拼出 `http://dsh.internal/...` 同样失败但形态确定）。数据面只在浏览器执行，无运行时影响。
5. **FYI**：`editors-api.ts` 的值 import 扩到 `shared/editor-catalog.ts`（`editorSpecOf`），模块头注已如实声明。design:495 的两条禁令只覆盖 `@deepseek-ai/*` 与 `/open-in-app/*`，故不违约。
