---
VERDICT: APPROVED
TASK: T02
---

## 结论摘要

- 文件面在边界内：`git diff --name-only -- packages/dsh-plugin-shared` 只出 `src/client/components/settings/settings-card-shell.tsx` 与 `tests/client/components/settings/settings-card-shell.spec.tsx`；两者在 `git status` 均为未暂存 ` M`，HEAD 仍 `7d27c70`。
- 独立复跑：`pnpm -C packages/dsh-plugin-shared test` RC=0（14 文件 / 132 用例全绿，其中 `settings-card-shell.spec.tsx` **17 tests**）；`typecheck` RC=0。
- `runOps` / `pickWriter` / `leafOf` / `pathKey` / `uniqueKeys` 与 design D2 / D4 / D5 / D7 及 `runOps` 骨架（design:366-438）逐行同构，无静默替换。
- 结算核已真正收紧为 `accepted === true`，reject 由 `Promise.resolve(...).then(ok, ()=>settleAll(false))` 就地消化，不外抛。
- **A 节裁断：实现者报告准确，票面（tasks.md:28-29 / requirements 5.2 / design D7 表）既过算 `:313`、`:325`，又漏算 `:301`。** 这不是「多改少了」，是票面对既有用例的断言内容判断错误。

## 偏离裁断（A 节）

票面/design 与实测的三处出入，逐条举证（行号为 `tests/client/components/settings/settings-card-shell.spec.tsx` 当前内容）：

| 用例 | 票面/design 说法 | 实际 | 机制 |
|---|---|---|---|
| `:236` saved→idle | 转红，需补 `onSet` | **转红** | 断言 `saved`（`:245`），走默认 mock（`:65` 返回 `await hooks.onSet?.(...)` → `undefined`），`undefined === true` 为假 → `error` |
| `:301` 按字段隔离 | **票面未列** | **转红** | 断言 `status-a = saved`（`:307`）+ `status-b = idle`（`:308`），走默认 mock → `error` |
| `:313` 连点两次 | 「期望结算后 `saved`」（design:265） | **不红** | 全文唯一断言是 `expect(handle.set).toHaveBeenCalledTimes(1)`（`:322`）。**该用例从未断言 `statusOf`**，design:265 的「期望结算后 saved」是凭空添加的断言 |
| `:325` 在飞 disabled | 「依赖默认 mock 的 `undefined`」（requirements 5.2） | **不红** | `makeScope({}, { onSet: async () => await new Promise<boolean>(...gates.push(resolve)) })`（`:329-337`），`:346` `gates[0]?.(true)` → resolve(true)，**自带显式成功信号**；且 `hooks` 对象字面量已有 `onSet` 键，再补同名键是重复键 `ts(1117)`，字面不可执行 |

裁断：**实现者只补 2 处是准确的**。判据成立性由两点支撑：① 复跑 RC=0 且 17 条全绿（已实测）；② 漏补不会让后续任务转红——`:313` 不读状态，任何结算判据收紧都触不到它；`:325` 已有的 `true` 与 D7 判据同向；任务 2.1 只泛化 `statusOf` 参数并新增 `commitPath` / `commitOps`，不触碰这两条用例的 mock 或断言。

票面错在哪（供更新 Implementation Notes）：

1. `design.md:265`——`:313` 行写「期望结算后 `saved`」。错因：把 `:325` 的断言内容错挂到 `:313` 上；`:313` 是纯调用次数用例。
2. `design.md:266` + `requirements.md:109` 的「这三条依赖默认 mock 的 `undefined` 结算」——`:325` 不依赖默认 mock；`:313` 依赖但不验证。
3. `tasks.md:28` 的三条清单漏了 `:301`（真实转红项），`tasks.md:29` 的「只含上述 **3** 处 `onSet` 新增」应改为 **2** 处；`requirements.md:109` 的三条清单与「不得改变断言」的处置同样需更正（对 `:325` 该处置不可执行）。
4. 机理归纳：**D7 只影响「断言成功态」的用例**（`:236` / `:301`），对「断言调用次数」的 `:313` 与「已给显式 true」的 `:325` 无效。这是票面把「有写发生」误当成「有状态断言」的一般化错误。

## 逐条核实（B / C / D 节）

| # | 判据 | 结果 | 证据 |
|---|---|---|---|
| B1 | `pathKey` NUL 分隔，单段逐字同旧键 | PASS | `PATH_SEP = '\u0000'`（:29）、`path.join`（:33）；`pathKey(['x']) === 'x'` 故 `:301`/`:207` 键不变 |
| B2 | `leafOf` 不下钻 `null`、仅自有键、无副作用 | PASS | `:48-56`：`typeof cursor !== 'object' \|\| cursor === null` 先挡，`Object.prototype.hasOwnProperty.call` 后挡 |
| B3 | `pickWriter` 四级回落 + `set` 缺席直接 `undefined` | PASS | `:84-104`；路由 1 命中单段 `set`（`:87`），`set === undefined ? undefined`（`:89`）**不回落**——`:277` 语义保住 |
| B4 | 禁 `as unknown as` | PASS | `grep -c "as unknown as"` = 0；收窄用 `(scope as Partial<PathWriterFace>).write`（:95）+ `typeof === 'function'`（:96）+ `.bind`（:97） |
| B5 | `accepted === true` 才 `saved`；reject 不外抛 | PASS | `:172-181`：`void Promise.resolve(call).then((accepted)=>settleAll(accepted === true), ()=>settleAll(false))`；`void` 前缀 + 双回调 → 无 unhandled rejection、异常不达消费卡 |
| B6 | `runOps` 内部顺序 / 保序去重 / 计数不泄漏 | PASS | 过滤空 path（:121）→ 空批 return（:122）→ 同值过滤含 `unset` 恒放行（:139）→ `uniqueKeys` 依序 `includes`+`push`（:150-157，保序）→ 逐键 `+1` 与 `saving`（:143-146）→ `pickWriter` 一次（:162）→ 单个 `settleAll`（:148-157）。每键 `+1` 一次、`-1` 一次，`left>0` 保持 |
| B7 | `commit` 签名/调用点一字未改，最终 `scope.set(field, next)` 全等 | PASS | `:187-193` 包装 `[{op:'set', path:[field], value: next}]`；测试文件 diff 未触 `:207` / `:217` 调用点；路由 1 传 `only.path[0]`、`only.value` |
| B8 | 未动 `mark` / `pendingRef` / `timersRef` / `SAVED_HOLD_MS` / `liveRef` / `disabled` / `value` 来源 | PASS | diff 仅 3 个 hunk（`-39,11` / `+110,84` / `-160,45`），`inFlight` 与 `disabled` 派生式（:201 起）仅为 context 行，`SAVED_HOLD_MS` 定义未触 |
| B9 | `runOps` 依赖 `[mark, scope]`，无 `expectedRevision` | PASS | `:183` `[mark, scope]` |
| B10 | 注释改写（`:41-44` / `:46-47`） | PASS | diff:12-15 改为「只有 `true` 是成功；`undefined` / `void` 一律按失败」；diff:18-20 改为「单段必走 `set`，其余 `mutate`→`write`→`error`」 |
| C | 边界 | PASS | 两文件；diff 中无 `+export`（`SettingsScopeFace` 成员可选性未变）；未动 `.module.css` / `classes.ts`；未编辑任何 `packages/dsh-*` 消费包；未 `git add` |
| D | 证据 | PASS | `logs/impl-T02-test.log` 尾 `Tests 132 passed (132)`、typecheck 尾 `tsc --noEmit`；基线 `logs/spec-shell-path-write-baseline.log:94` 记录 17 条全绿，与本轮复跑一致 |

## 发现

1. **FYI**：`spec.tsx:313-323` 的标题与注释声称验证「同值不写」，但该处绿色实由 `disabled` 拦截两次点击达成的，而非同值判据——`:325` 已另行覆盖 disabled 防抖，同值判据的真实承载点是 `:217`。属既有用例的机制误述（T02 未引入、也未修复），建议在任务 2.x 顺手更正注释措辞，不阻塞。
2. **Suggestion**：`statusOf` 在 T02 内已改为 `marks[pathKey(normalizeTarget(field))]`（`settings-card-shell.tsx:302`），这是任务 2.1「键归一」语义的半程提前落地。对 `string` 入参行为与旧 `marks[field]` 完全等价（`pathKey(['x']) === 'x'`），且是 `normalizeTarget` 不成为未使用局部的必要用法，**判定为良性前置、不越界**；提醒父控制器在 2.1 只需补签名与两个新入口，勿重复实现。
3. **FYI（良性偏差，优于 design 骨架）**：design:371 用 `SettingsPathTarget` 类型，实现用内联 `string | readonly string[]`（:37-39）——因 1.2 禁止新增对外导出，此裁剪正确，2.1 再引入该类型。design:397 `let last: boolean | void`（无初值）可能触发 TS「使用前未赋值」，实现 :99 给 `= undefined` 更安全，等价。
