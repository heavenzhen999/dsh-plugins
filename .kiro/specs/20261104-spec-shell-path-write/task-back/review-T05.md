---
VERDICT: APPROVED
TASK: T05
---

## 结论摘要

- 唯一新增文件 `settings-card-shell-path.spec.tsx`（25 条用例），`git diff -- packages/dsh-plugin-shared` 为 0 字节：源组件、`index.ts`、CSS、既有 17 条用例零改动，边界 WITHIN。
- `pnpm -C packages/dsh-plugin-shared test` 独立复跑 RC=0，**157 passed / 0 failed**（既有 132 + 新增 25），与 `logs/impl-T05-test.log` 逐字一致；`logs/impl-T05-typecheck.log` 仅含 `$ tsc --noEmit` 一行、`error TS` 计数 0。
- U1–U4 全为经 render prop 面的行为等价断言，未 import `pathKey` / `leafOf`，未为其新增导出。
- P1–P14 逐条落地；P11 按 design D2 拆三条，**偏离成立**，需求 6.4 / 6.5 的实质意图均被证明。
- 三处独立 mutation 探针全部被测试抓到（含 D7 判据退化的**双通路同时变红**），证明不是假绿；探针后源文件已 `git checkout` 复原，工作区回到评审前状态。
- 发现均为 Suggestion / FYI，无阻塞项。

## 偏离裁断（A 节）

### 1. P11 拆三条是否忠实于已批准的 design —— 成立

- design `D2` 路由表 `:214` 原文：「恰好 1 条 op 且 `op === 'set'` 且 `path.length === 1` → `scope.set(path[0], value)`」，并加粗「**单段一律走 `set`，不上探 `mutate`**」。实现 `settings-card-shell.tsx:195-198` 与该条款逐字对应。
- `commitPath(['workspaceMenuItems'], ['a','b'])` 是**单条单段 `set` op**，命中路由 1，必然走 `scope.set`。任务卡 P11 与 design §Testing 表 `:512` 要求的「走 `mutate`」与 D2 直接冲突，**不准确的正是任务卡/Testing 表的措辞**，不是实现行为。
- 实现者的取舍正确：D2 是规定性条款（附带 4.4 / 4.5 的旧线语义与既有 17 条用例的兼容性论证），Testing 表只是断言清单；冲突时应服从 D2，并在断言层保留 Testing 表真正想证明的行为意图。登记 issue 见「发现 4」。
- 拆分本身未改实现、未新增导出、未放宽断言（见下条：断言变强了），属正当的「按已批准 design 修正任务卡措辞」。

### 2. 需求 6.4 的实质意图是否仍被证明 —— 是，且证明强度更高

判据按需求 6.4 原文取：「单段路径加整个数组值表达整体替换，且**不对数组做合并、逐元素展开或元素级 op 拆分**」。核心是「整数组原样到达宿主的 value 位」，而非「必须走 mutate」。

- `P11a`（`:539-557`）是三重同时成立：①`set` 恰好 1 次；②`toHaveBeenCalledWith('workspaceMenuItems', whole)`；③`callArg(handle.set, 0, 1)` **`toBe(whole)`** —— 同一数组引用，直接排除拷贝、合并、重打包；④`mutate` 零调用 —— 元素级 op **只能**经 `mutate` / `write` 发出（`pickWriter` 唯一的 op 通道），`mutate` 零调用即排除任何元素级 op 拆分。合取后「只证明了走了 set」的担忧不成立。
- `P11b`（`:559-575`）补深路径形态：`mutate` 收到 1 条 op、`path` 为 `['p','items']`、`value` `toBe(whole)` 同一引用 —— 即任务卡 P11 原本想证的「`mutate` 收到整个数组、未展开」在深路径上被完整证明。
- 判据不是「走了 mutate」，而是「整数组原样、未展开」，改写后的断言逐条命中，**测试强度充足，不够格 REJECTED**。

### 3. 空串是否被 falsy 吞掉 —— 未吞

- 实现 `runOps`（`:268-314`）对 `value` 的唯一判据是同值过滤 `isDifferentLeaf`（`:167-170`，等价于 `leaf.value !== value`）；**全文件无 `if (!value)` / `if (value)` 类判断**（`:251` 的 `if (!liveRef.current)` 是卸载标志，不是值判断）。
- `P11c`（`:577-591`）断言 `set` 恰好 1 次、`toHaveBeenCalledWith('cacheMaxEntries','')`、且 `callArg(...).toBe('')` —— `toBe('')` 排除「被改写成 `undefined` / `null` / `'0'`」。需求 6.5 的真实风险点被覆盖。

## 逐条核实（B / C 节）

**B1 U1–U4 的行为等价性且未新增导出 —— 通过**
import 块（`:21-31`）只有 `SettingsCardShell` 与 4 个类型；`pathKey` / `leafOf` 仅出现在头注释里。`git diff -- packages/dsh-plugin-shared` 为 0 字节，源文件未新增任何 export。四条与 U1–U4 一一对应：U1（`:235`）单段字符串与单元素路径同键；U2（`:250`）`['a.b']` 与 `['a','b']` 不撞键；U3（`:268`）同值不发写；U4a/U4b（`:284`/`:299`）中途缺失与 `{a:null}` 不下钻均判无叶子 → 发写。

**B2 P12（D7 核心）两条通路齐备 —— 通过**
P12a（`:595`）`onMutate → undefined` 落 `error` 且 `not.toBe('saved')`；P12b（`:610`）`onSet → undefined` 落 `error` 且先断言 `set` 收到 `('a',2)` 以证明**确实走了 `set` 通路**。旧判据 `accepted !== false` 在两条通路上都会误报 `saved`。mutation 探针复验：判据回退为 `accepted !== false` 时 **P12a 与 P12b 同时红**。

**B3 P8 未降级 —— 通过**
断言 `status(0)==='error'` 之外，另有 `expect(handle.set).not.toHaveBeenCalled()`（`:462`）—— 这是**反事实断言**，直接证明没有发生 `set(path.join('.'), value)`。mutation 探针复验：在路由 3 缺席分支塞入 `set(path.join('.'), value)` 降级后 P8 红（其余用例不受影响，隔离良好）。

**B4 P9 reject 与「消费卡未捕获异常」 —— 通过（附注见发现 2）**
P9a 返回 `false` → `error`；P9b reject → `.not.toThrow()` 包裹 render/展开/点击，随后 `await flush()` 成功推进并落 `error`。实质证据是 `error`：`settleAll(false)` 只存在于第二回调（`:308-310`），若 reject 未被消化，状态会停在 `saving` 而非 `error`；若外抛为 unhandled rejection，`flush()` 的 act 会中断致断言不可达。

**B5 P13 2000ms 回 idle 用 fake timers —— 通过**
`:627` `vi.useFakeTimers()`，`:641-643` `vi.advanceTimersByTime(2000)`，未真等 2 秒（本条用例实测 6ms 级）；`afterEach`（`:184`）无条件 `vi.useRealTimers()`，无跨用例污染。P13b `false → error` 亦覆盖。

**B6 P14 路由 3 —— 通过**
P14a 变体 `hasMutate:false`（`scope.mutate` 为 `undefined`，`pickWriter` `:200` 的 `!== undefined` 判定跳过路由 2），断言 `write` 恰好 1 次、收到完整形状 `{ op:'set', path:['p','x'], value:1 }`、`mutate` 与 `set` 均零调用、落 `saved`。P14b `write` 也不存在 → `error`。

**B7 假绿检查 —— 通过，一处恒真断言见发现 1**
无 `expect(true).toBe(true)` 类空断言；`mutate` / `set` 的调用次数在 P1/P2/P5/P9/P10/P14 均有断言；fake timers 有 `useRealTimers` 兜底；`beforeEach` 重建容器与 root，无跨用例 DOM 泄漏。唯一真问题：P14b 的 `expect(handle.write).not.toHaveBeenCalled()` 恒真（该变体 `scope.write` 未挂载，实现不可能触及该 mock）—— 但该用例主断言 `status(0)==='error'` 有效，不构成假绿结论。

**B8 既有文件零改动 —— 通过**
`git diff -- packages/dsh-plugin-shared/tests/client/components/settings/settings-card-shell.spec.tsx` 输出 **0 字节**；`git diff -- packages/dsh-plugin-shared/src` 空（源组件、`index.ts`、CSS 全部未动）；`git status --porcelain -uall -- packages/dsh-plugin-shared` 只多出新文件一条。

**C 证据核实 —— 通过**
`logs/impl-T05-test.log` 尾部「15 files / 157 tests passed」与独立复跑（RC=0，157 passed，`settings-card-shell-path.spec.tsx (25 tests)`）逐字一致；`logs/impl-T05-typecheck.log` 全文 1 行，`error TS` 计数 0，与 `RC: 0` 自洽。未运行 `check:all`（任务卡归 3.2 之后的门禁收口任务 4，本评审不越界）。

**机械检查汇总**
`Tests: PASS`（独立复跑 RC=0）｜`TBD/TODO grep: CLEAN`｜`Secrets grep: CLEAN`（无密钥模式）｜`Static checks: PASS`（typecheck 证据 0 错）｜`Boundary: WITHIN`｜`Boundary audit: CLEAN`（未向上游推入下游行为、未造新耦合、未越界改 8 个包）｜`RED phase: N/A`（纯新增测试任务，改以三项 mutation 探针替代验证杀伤力）。

## 发现

**1 · Suggestion · P14b 一行恒真断言**

- Symptom：`settings-card-shell-path.spec.tsx:692` `expect(handle.write).not.toHaveBeenCalled()` 无条件成立。
- Source：该用例 `hasWrite` 缺省 `false`，`makePathScope:117` 只在 `hasWrite === true` 时把 `write` 挂上 `scope`；实现无从取到 `handle.write` 这个 mock。
- Consequence：读者会以为「write 缺席」被验证，实际只验证了 `status === 'error'`；断言数虚高。
- Remedy：删除该行，或在「`write` 存在且应被跳过」的变体上另设断言（P14a 已覆盖 `mutate`/`set` 的零调用，删行即可）。

**2 · Suggestion · P9b 的「未捕获异常」偏间接**

- Symptom：`:496-500` 的 `.not.toThrow()` 闭包不含异步结算点（`await flush()` 在其外）。
- Source：reject 的消化发生在 microtask，`.not.toThrow()` 只能捕获同步抛出。
- Consequence：若将来实现改为在 render 期同步 `void` 抛错，该断言仍绿；当前用例靠 `status === 'error'` 兜住，尚成立。
- Remedy：把结算点纳入断言，例如 `vi.spyOn(console, 'error')` 断言零调用，或对 `window.addEventListener('unhandledrejection')` 计数断言 0。

**3 · Suggestion · P14a 的「无 `mutate`」用 `undefined` 值表达而非缺键**

- Symptom：`makePathScope:111` 生成 `mutate: undefined` —— 键仍在对象上，仅值为 `undefined`。
- Source：与 design D2「`mutate` 缺失」的措辞有细微落差；`pickWriter:200` 用 `!== undefined` 判定，当前等价。
- Consequence：若实现将来改为 `'mutate' in scope` 判存在性，该变体会被误判为「有 `mutate`」而误走路由 2，用例随之失真。
- Remedy：`hasMutate === false` 分支改为 `delete scope.mutate`，忠实表达「不带」。

**4 · FYI · design 内部张力：`D2:214` 与 `Testing 表:512` 对 P11 的措辞互斥**

- Symptom：D2 规定单段必走 `set`；Testing 表 P11 行要求 `commitPath(['workspaceMenuItems'], ['a','b'])` 走 `mutate`。
- Source：design.md 两处对同一调用给出相反期望（任务卡 P11 沿用了 Testing 表的措辞）。
- Consequence：不修则下一轮实现者可能照 Testing 表把路由 1 改宽，破坏既有 17 条用例的兼容性前提（`spec.tsx:73` 的 mock 无 `mutate`）。
- Remedy：在本 spec 后续修订中把 `design.md:512` 与 `tasks.md:71` 的 P11 改成「单段走 `set` 且整数组同一引用原样交」「深路径走 `mutate` 且 `value` 为整数组」两条。**非本任务整改项**，已批准 spec 的措辞修正按流程单独立项。

**5 · FYI · 工作区非本任务产生的未跟踪条目**

- Symptom：`git status --porcelain -uall` 另有 `.kiro/specs/20261104-spec-settings-card-migration/**`（8 个）、`20261104-spec-shell-path-write/sanity-review.md`、`task-back/impl-T05.md`。
- Source：前者属另一 spec 的既有产物，后者为上游环节与本任务回执（`kiro-heaven-custom` 规定 `task-back/*.md` 为交付物）。
- Consequence：与 3.2 可观察完成「本 spec 条目全部落在 `packages/dsh-plugin-shared/**` 内」字面不符；但该条的意图是防止越界改 8 个包，实际 `git diff --name-only` 为 0 条，无越界。
- Remedy：提交时用显式路径清单（禁 `git add -A`），`20261104-spec-settings-card-migration/**` 不得混入本任务提交。
