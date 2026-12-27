---
VERDICT: APPROVED
TASK: 4.5 工作区行菜单呈现（装配期取合并结果 / app:qoder 可渲染 / app:vscode 在 Qoder 可用时不渲染 / 行结构与键盘可达一致）
RC: 0
EVIDENCE: /tmp/review-4.5-test.log、/tmp/review-4.5-tsc.log（首评自跑）；/tmp/review-4.5b-test.log、/tmp/review-4.5b-tsc.log、/tmp/review-4.5b-red.log、/tmp/review-4.5b-green.log（复评自跑）
---

## 机械检查

| 项 | 结果 |
| --- | --- |
| Tests | PASS — `pnpm -C packages/dsh-open-in-editor test` RC=0，`Test Files 28 passed (28)` / `Tests 463 passed (463)` |
| typecheck | PASS — `pnpm -C packages/dsh-open-in-editor typecheck` RC=0（`tsc --noEmit` 无输出） |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（仅扫新增行） |
| Secrets | CLEAN（无 sk-/api_key/Bearer/password 形状） |
| Static / 运行时敏感面 | PASS — 新增 import 为 type-only（`BuiltinEditorStatus`、`OfficialCellClasses`）或既有模块值；`loadBuiltinEditors` 内部 catch，`void loadBuiltinEditors().then(...)` 无未处理 rejection；`ctx.locale.subscribe` 在 `@deepseek-ai/dsh-client-locale` 类型里真实存在（`subscribe(fn: () => void): () => void`），`bind(ns)` 文档明确「reads the active locale at call time」→ 活坐席前提成立 |
| Boundary | WITHIN — 改动面 `rows.tsx` / `mount.ts`（任务边界内）+ `tests/client/components/menu/workspace-menu.spec.tsx`；`src/client/index.ts` 属已裁决的装配点接线，实测仅订阅接线（见下） |
| RED phase | VERIFIED — `task-back/impl-4.5.log` 段 [1] 记录 `Test Files 1 failed | 27 passed (28)` / `Tests 5 failed | 458 passed (463)`，5 例均为 4.5 新用例 |
| 已裁决接线的形态核实 | 成立 —— `git diff` 实测 `index.ts` **9 行新增**（4 行注释 + 5 行代码：可选面读 `localeSubscribe`、3 行 `subscribeLocale` 委派、1 行 `subscribeLocale,` 传参），无夹带逻辑、无无关行改动。（实现者回执写「8 行」，纯计数口误，不影响裁决） |

## 逐条核查结论

**1. 可见条目由合并结果驱动 —— 成立。**
`visibleWorkspaceItems`（`src/client/components/workspace-menu/rows.tsx:119-138`）以配置里的 `app:` 条目 id 喂 `mergeBuiltinEditors`，用其输出做**成员判定**；`app:vscode` 的去留完全由合并结果决定（不重写合并规则），`app:qoder` 另按需求 2.2 的前置条件「Qoder 可用」过滤（`editors.some(id === 'qoder')`）。过滤源是**配置条目本身**而非合并输出的并集，因此不存在无条件追加。两条互斥用例齐备：Qoder 可用 → `['Cursor','Qoder']`（vscode 被隐藏）；探测失败 500 与空表两种形态 → `['Cursor','VS Code']`（vscode 仍在、qoder 不出现）。另核实一处易误判点：配置里**没有** `app:qoder` 而 Qoder 可用时，`app:vscode` 仍会被隐藏——这与需求 1.2（Qoder 可用即隐藏）和 `research.md:89`「`app:vscode` 若配置了，渲染时同样被跳过」一致，不算缺陷。

**2. 装配期取一次 + 重算时机 —— 成立。**
`mount.ts` install 内单次 `loadBuiltinEditors()`（模块级缓存 / 成功才缓存 / 失败可重试 / 并发单飞，全复用任务 3 的能力层，本任务不重复探测）；结果存局部态 `builtinEditors`，探测落地的 `.then` 与 locale 回调各调一次 `renderRows()`，挂载路径本身也读当前态（探测先于挂载不会漏挂）。零注入门仍按**配置清单**判（`normalizeItems(...).length === 0`），语义未变。`subscribeLocale` 有真实生产调用方（`index.ts:291-301`），disposer 里 `offLocale?.()` 摘除。文案在渲染期由活坐席取，故 zh `在 {name} 中打开` → en `Open in {name}` 是可判别断言（非同值绕过）；测试另断言监听器 1 → dispose 后 0。

**3. 行结构与键盘可达 —— 成立。**
单一 `items.map` 产出同一 `WorkspaceMenuRow`，无按 id 分叉；测试逐属性比对（tag / type / role / disabled / `span[aria-hidden]` 图标数 / tabindex）且两行 `aria-label` 各为自身文案，另断言无负 tabindex、非 disabled、无 `aria-hidden="false"`。

**4. 任务切分 —— 成立。**
`rows.tsx:71-76` 的一次性 `fired` 锁原样未动；无点击路由改动；无 copy-path 行（`grep -c 'copy-path\|copyPath'` = 0）。4.6 / 4.7 的空间完整保留。

**5. 边界 —— 成立。**
未碰 host / `shared/protocol.ts` / `menu/builtin-editors.ts` / `open-in-app-menu.tsx` / 会话头菜单。已裁决的 `index.ts` 改动核实为纯订阅接线（见机械检查末行）。

## Findings

**F1 [Important] 生产接线 `ctx.locale.subscribe → subscribeLocale` 无任何测试证据，其正向分支在整个套件里零执行。**

- 事实：`tests/client/client-index.spec.ts:39-54` 已把 `installWorkspaceMenuInjection` 替换为 deps 记录器，定位就是「只测组合根把 deps 接上了没」，且 S8a（:467-483）逐字段断言了 `workspaces / workspaceT / t / enabled / items / nativeSlotPresent / subscribeNativeSlot`——本任务新增的 `subscribeLocale` 不在该断言表内。
- 事实：同文件 fake locale（:183-192）只有 `register` / `bind`、无 `subscribe`，因此 index 级测试只走「缺席 → no-op」分支；`localeSubscribe.call(ctx.locale, fn)` 这条**生产正路径**在 463 例里从未被执行。
- 后果（机械可复现）：删掉 `index.ts` 的 `subscribeLocale,` 一行，`Tests 463 passed` 全绿；需求 2.4 在生产侧静默退回「下次挂载才更新」而无人报警。这正是父控制器批准这 8 行时的理由（「有 dep 无生产调用方 = 假路径」）的反面风险。
- 违反 kiro-review 机械检查 11（移除或破坏实现，测试须失败）。

**F2 [Suggestion] 「装配期只探测一次」用例的区分力偏弱。**
末例第二轮 `attachMenuFixture(TITLE_B)` 在 `mounted` 已存在时注入器幂等早退，第二次「开菜单」并未真正重挂；`calls.filter(editors).toHaveLength(1)` 这条断言有效，但「两次开菜单共用同一份结果」这一步没有被真正区分开。

**F3 [FYI] 可见行顺序取配置顺序（过滤，不按合并输出排序）。**
配置 `['app:qoder','app:vscode','app:cursor']` + Qoder 可用 → 渲染 `[qoder, cursor]`，与需求 1.4「vscode 不在时置 cursor 之后」不同口径。1.1 / 1.4 不在 4.5 的 `_Requirements_` 内，`research.md:89` 也只规定「渲染时跳过」，故不判本任务缺陷；建议在 7.1 特性级校验明确工作区行是否需遵循 1.4。

**F4 [FYI] 配置只剩被隐藏行时会挂空 mount 容器。**
例如只配 `app:vscode` 且 Qoder 可用 → 一个 `role="presentation"` 的空容器。实现者已登记，既有 marker 幂等语义未变，7.1 可顺带确认无视觉残留。

## REMEDIATION（F1，必须）

1. 在 `tests/client/client-index.spec.ts` 用既有 deps 记录器补一例短测试（约 10 行）：
   - fake locale 增加 `subscribe: (fn: () => void) => () => void`，捕获订阅者进本地数组并返回真实退订；
   - 断言 `wsMenuMocks.calls[0].subscribeLocale` 为函数；调用它 → 捕获数为 1、返回值为可调用函数、调用该返回值后捕获数回到 0（证明委派到 `ctx.locale.subscribe` 且拿到真实 unsubscribe）；
   - 补一例「locale 面被裁剪（无 `subscribe`）」→ `subscribeLocale(fn)` 返回 no-op 且不抛，形态照 `tests/client/components/menu/service-face.spec.tsx:340` 的裁剪 fake。
2. 复跑 `pnpm -C packages/dsh-open-in-editor test` 与 `typecheck`，RC 与本段结论追加进本文件。
3. F2 / F3 / F4 不阻塞，F3 建议随 7.1 收口。

## 一句话总结

呈现、合并驱动、装配期取一次与 locale 重算在代码与组件测试两侧都成立且边界干净；首评的唯一缺陷（生产订阅接线无护栏）已由 S8h / S8i 两例闭合，删行即红（实测 2 例失败）、还原即绿，故最终判 APPROVED。首评的 REJECTED 结论已由本节取代。


## 复评（F1 整改后）

评审时点：整改后工作区（未提交）。改动面核实：`git diff --numstat` = `tests/client/client-index.spec.ts +60/-1`；`src/client/index.ts` 仍 `9/0`（与首评逐字节同一形态），`rows.tsx` 26 / `mount.ts` 102 / `workspace-menu.spec.tsx` 197 全部未变 —— 整改**只增测试**，未触碰首评已认定成立的实现面。

### 机械复核（本次自跑）

- `pnpm -C packages/dsh-open-in-editor test` → RC=0，`Test Files 28 passed (28)` / `Tests 465 passed (465)`（首评 463 + S8h/S8i 两例）。
- `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- **删行自检（亲自复现，不采信回执）**：临时删除 `src/client/index.ts` 的 `subscribeLocale,` 一行 → `vitest run tests/client/client-index.spec.ts` **RC=1**，`Tests 2 failed | 23 passed (25)`，失败恰为 S8h 与 S8i；从字节级备份还原后 `cmp` 一致、同文件 **RC=0** `25 passed`；还原后 `git diff --numstat` 仍为 `9/0`，评审实验未污染工作区。

### F1 闭合判定

1. **接线有护栏了**：S8h 首条断言 `typeof deps.subscribeLocale === 'function'` —— 删掉那一行时该 dep 为 `undefined`，立即红，正是首评指出的缺口。
2. **不是自证**：`localeSubscribers[0]` 以 `toBe(fn)` 与传入回调**同一引用**比对，证明回调确实穿过 `index.ts` 的委派进入 `ctx.locale.subscribe` 的捕获表；若把 `subscribeLocale` 换成返回 `() => {}` 的空壳（接线存在但不委派），`toHaveLength(1)` 会红 —— 该例钉的是**委派行为**，不只是「有个函数」。
3. **退订是真退订**：`unsubscribe()` 后捕获表清空，说明拿到的是订阅面自己的退订闭包，而非 `subscribeLocale` 的 no-op 短路。
4. **降级路径成对**：S8i 以 `omitLocaleSubscribe` 造「服务在、能力缺」，断言 `apply` 不抛、`subscribeLocale(fn)` 不抛且返回可调用 no-op、未触达任何订阅面、`console.error` 未被调用 —— 与 `tests/client/components/menu/service-face.spec.tsx:340` 的裁剪形态同口径，两种形态都有例。
5. **fake 的边界正当**：被替换的只有宿主 locale 坐席（不可省），被测代码是 `index.ts` 的真实接线；两例挂在既有「组合根 deps 记录器」上，与该文件 S8a / S8c / S8d 的同族断言一致，未新造机制。

### 回归影响面

`makeCtx` 的 fake locale 新增 `subscribe` 后，index 级用例默认走「有 subscribe」分支；该文件内 `installWorkspaceMenuInjection` 被替换为记录器，不影响行渲染语义，465 例全绿即证；裁剪形态由 `omitLocaleSubscribe` 显式保留。

### 首评结论的存续

呈现规则（`visibleWorkspaceItems` 成员判定 + qoder 双条件）、装配期单次探测与「探测落地 / 语言切换」两处重算、单 `map` 无 id 分叉的行同形、`fired` 锁与 copy-path 未动、边界（未碰 host / `protocol.ts` / `builtin-editors.ts` / 会话头菜单）—— 本次整改均未触及，结论照旧成立。F2 / F3 / F4 维持首评严重级别（Suggestion / FYI），不阻塞；F3 建议随 7.1 特性级校验收口。
