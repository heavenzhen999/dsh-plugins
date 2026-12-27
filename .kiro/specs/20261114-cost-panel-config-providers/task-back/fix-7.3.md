---
STATUS: READY_FOR_REVIEW
TASK: 7.3 额度条测试（整改轮）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/fix-7.3.log
---

## 变更摘要

3 个 Blocker 全部整改、2 个 Important 全部整改、3 条 Suggestion 全做。改动面：`tests/` 三个文件（`strip-env.ts` 改、`strip-cover.spec.tsx` 改、新增 `strip-fixtures.ts`）+ `sidebar-strip-panel.spec.tsx` 改用共享替身 + `docs/limits/cost-panel.md` 一条登记；`src/` 零改动、`tasks.md` 零改动（工作区里那条 8.2 改动是控制器做的）。

**核心修正：删掉了 `computedOf`（那条「读不到就抛 `Error`」的 helper），全部读值统一走 `declaredOrEmpty` + `toBe(<期望值>)`；所有「宣称 jsdom 能判特异性 / 认 `!important`」的注释全部就地改成实测口径。**

## 逐条回应

### Blocker-1「计算样式比源码文本更强」的依据链不成立 —— 已修

**改对的依据链**（`strip-env.ts:14-33`、`strip-cover.spec.tsx:9-20`）：判据的真实增量只剩两类，且都写在模块头：

1. **同特异性后置覆盖**——同权重两条规则里文档里写在后那条赢，源码文本断言看不出「另一条同权重规则压过了它」；
2. **按解析色值做统计**——整格 `<span>` / 容器被染色但类名没变时，源码文本断言还在，按色值统计的元素数会偏离。

**明确写死的抓不到**：特异性更高的规则被删 / 被插到前面 / `!important`——jsdom 从未让它们赢。

我重跑了评审点名的那条判决实验（M1 vs M2，同一条 `.quota.quota{height:44px}`、同一个值，只改插入位置）：

| 变异 | 位置 | 结果 |
|---|---|---|
| **M1** | `.quota` **之前** | 3 文件 53 例**全绿**（RC=0） |
| **M2** | `.quota` **之后** | **2 failed**：`实例数 0 时高度偏离了设计变量: expected '44px' to be '48px'`、`空态与常态同高: expected '44px' to be '48px'` |

**据此的判别力复核**：G1/G2/G4/G5 里凡「靠复合选择器赢」的说法已全部删除；G2 的 `.dot.dotWarn` 之所以被读到，是因为它在文件里排在 `.dot` 之后（见下面 M9 的假红实验，如实标注了边界）。没有任何断言再依赖「特异性更高者赢」。

### Blocker-2 G5 的恒真比较 —— 已修

`strip-cover.spec.tsx` 的 G5 原来是 `expect(resolvedColorOf(root,'background')).not.toBe(tokenOf('--dcp-surface'))`，现改为**正向断言**：

```ts
expect(declaredOrEmpty(root, 'background'), '空态底必须全透明（none = 无背景填充）').toBe('none')
```

`none` 是 lightningcss 对 `background: transparent` 的归一化产物（我另跑了编译探针：`transform('.q{background:transparent}')` → `background: none`；注入后读回也是 `none`），写死在断言里。

**自证（M3，点名②）**：`background: transparent` → `#ffffff` → **2 failed**，失败原因是 `AssertionError: 空态底必须全透明（none = 无背景填充）: expected 'rgb(255, 255, 255)' to be 'none'`（另一条是既有 E1 的源码断言）。改前这条变异是**全绿**的（评审实验 V）。

顺带说明为什么不断 `background-color`：它的默认值就是 `rgba(0, 0, 0, 0)`，整条声明被删时读到的还是它，「删」那一侧抓不到。

### Blocker-3 `computedOf` 删规则时抛 `Error` —— 已修

`computedOf` **整个删除**（不是替换调用点），现在 helper 里不存在任何「读不到就抛」的读值函数。所有读值调用点统一 `declaredOrEmpty` + `toBe(...)`：G1（height / 网格两列 / box-sizing）、G2（四档 background）、G3（三窗口 color）、G4（当前点 / 非当前点 / 竖条 width 与 background）、G5（border-style / box-shadow / background / height）。`rg -c computedOf packages/dsh-cost-panel/tests` = **0**。

**自证（M4，点名③）**：删掉 `.dot` 的 `background: var(--dcp-ok);` 整行 → **2 failed**，`strip-cover` 侧的原因逐字是 `AssertionError: 可用 档取色: expected '' to be '#18181b'`——空串落到 `toBe` 上，不是 `Error`（改前是 `Error: 元素上没有 background 的计算值…`）。

`strip-env.ts` 现在只在**环境问题**（类名映射失配、token 块缺失）上抛 `Error`，这一点写进了模块头「空值不在这里抛」那一段。

### Important-1 空态入口的任务归属 —— 已改（`docs/limits/cost-panel.md:50`）

按控制器已修正的 `tasks.md` 8.2 行改写登记，措辞与任务行逐项对齐：接线归任务 8.2「浮层让位给详情」——该任务行明确要求「空态额度条的『前往设置』入口在真实槽位里必须可点」、可观察完成为「空态下点击『前往设置』能打开设置面」、`_Requirements` 含 5.6，故这条退化由 8.2 的完成判据承接。**我没有改 `tasks.md`**（`git diff --name-only -- …/tasks.md` 的改动全部来自控制器，含 8.2 的三行新增）。

### Important-2 5.1/5.2 判定理由改准 —— 已改

回执（本文件）与代码注释里的理由，一律从「计算样式比源码文本更强」改为与实测相符的两条：**真增量确实存在**（评审实测：G1 在 M12b 之外的 U 实验下既有全绿只有 G1 红；G3 加暖色时既有全绿、G3 红），但**依据是「同特异性后置覆盖」与「按解析色值统计」，不是「jsdom 能比较特异性」**。G3 的节点同一性断言（见下）是「按解析色值统计」这条依据的落点；G1 的增量是「后置覆盖被移除时源码文本断言仍绿」。

### Suggestion-1 helper 重叠 —— 已做

新增 `tests/client/components/panels/strip-fixtures.ts`（替身数据：`DICT` / `translate` / `t` / `makeInstance` / `okReading`），`strip-cover.spec.tsx` 与 `sidebar-strip-panel.spec.tsx` 都改从它引入，两处逐字重复的约 40 行消失（`sidebar` 的 `reading()` 保留为本地薄包装，复用 `okReading` 的窗口默认值）。

**没动 `instance-strip-card.spec.tsx`**：那是 7.1 已收口的票面，且它的 `t` 是无插值签名（`(key: string) => string`），与这里的 `StripT` 席位不同——强行合并会改动 7.1 的文件面，超出本轮整改范围。

### Suggestion-2 G4 注释补证据 —— 已做

G4 推进那一半的注释现在写明：「M12b 的实测（`position === active` → `position === 0`）：既有 `instance-strip-card.spec.tsx` 29 passed 全绿、`sidebar-strip-panel.spec.tsx` 19 passed 全绿，只有本用例红」。我本轮重跑了 M8（同一条变异，`instance-strip-card.tsx:439`）——**1 failed**，红的就是 G4，另两份 spec 全绿，与注释逐字相符。

### Suggestion-3 `strip-env.ts` 边界第 2 条 —— 已随 Blocker-1 改

原来是「与浏览器一致的部分是『复合选择器压过单类』」，现改为「**级联优先级是假的**：`.dot.dotWarn` 这类复合选择器在本仓样式里排在单类规则之后，jsdom 读到它是因为『后置』，不是因为『特异性更高』」。同时把「两条诚实边界」扩成三条（第三条：后注入的外部规则会压过本仓规则，故不覆盖第三方样式改写）。

## 如实边界：这个判据究竟能抓什么

**能抓（3 类）**
1. 规则被删 → 该属性读到空串 → 调用点 `toBe(<期望值>)` 必红（M4 / M7 实测）；
2. 值被换（含 token 引用改引别的 token）→ 读到不同的解析值 → 必红（M5 实测 `--dcp-warn` → `--dcp-danger`，`expected '#dc2626' to be '#b45309'`）；
3. 原本靠书写顺序后置的同权重覆盖被删 / 被前移 → 必红（M2 实测；M6 的整条染暖色也落在这条上）。

**抓不到（写进注释，不再宣称）**
1. **特异性更高的规则**：插在前面时全绿（M1 实测 53 例全绿）。jsdom 不比较特异性；
2. **`!important`**：不识别（探针实测：`.a{background:red !important}` 在前、`.a{background:none}` 在后 → 读到 `none`）；
3. **只改书写顺序的等价重构**：把 `.dot.dotWarn` 前移到 `.dot` 之前——浏览器结果不变，本判据会红（M9 假红）。这就是「级联优先级是假的」的直接代价；
4. **色值语义等值**：`tintedBy` 比的是色值字符串，改成 `rgb(180, 83, 9)` 这类等义书写会漏计（注释已写）；
5. **第三方样式的改写**：后注入的外部规则会压过本仓规则，与浏览器行为不同（jsdom 取最后一条），故不在判据内。

**额外记一条本轮发现的假红源**：M9（`.dot.dotWarn` 整块前移到 `.dot` 之前）→ G2 红（`低于阈值 档取色: expected '#18181b' to be '#b45309'`）。这是判据的**误报**，不是真退化，属上表第 3 类。没有为它加断言——按本仓样式纪律（档位规则一律写在基类之后）它不该出现；若将来有人重排段落，会在 G2 上看到一个假红，此时应看浏览器而不是改断言。

## 改动文件清单

| 文件 | 动作 | 说明 |
|---|---|---|
| `packages/dsh-cost-panel/tests/client/components/panels/strip-env.ts` | 改 | 删 `computedOf`；模块头改写成实测口径（能抓 3 类 / 抓不到 5 项）；`declaredOrEmpty` / `resolvedColorOf` / `tintedBy` 注释改准 |
| `packages/dsh-cost-panel/tests/client/components/panels/strip-cover.spec.tsx` | 改 | 文件头依据链改对；7 处 `computedOf` → `declaredOrEmpty`；G3 三条否定式换成节点同一性正向比较；G5 透明底改正向 `toBe('none')`；G4 补 M12b 全绿证据；替身改从 `strip-fixtures.ts` 引入 |
| `packages/dsh-cost-panel/tests/client/components/panels/strip-fixtures.ts` | **新增** | 替身数据（`DICT` / `translate` / `t` / `makeInstance` / `okReading`），不含判据 |
| `packages/dsh-cost-panel/tests/client/components/panels/sidebar-strip-panel.spec.tsx` | 改 | 删本地替身（约 40 行），改从 `strip-fixtures.ts` 引入；`reading()` 改薄包装 |
| `docs/limits/cost-panel.md` | 改 | 空态入口登记对齐 `tasks.md` 8.2 新任务行 |

`packages/dsh-cost-panel/src/**` **零改动**（`git diff --name-only -- packages/dsh-cost-panel/src` 输出 0 行）。`tasks.md` **零改动**。没有新建 `src/client/` 二级目录，也没有 `styles/`。

## 新增 / 改动的断言

| 用例 | 改动 | 变化 |
|---|---|---|
| G1 | 7 处中 3 处（height/grid/box-sizing）本就是 `declaredOrEmpty` | 不变；注释改准（注入自证不再提 `computedOf`） |
| G2 | `computedOf(dot,'background')` × 2 → `declaredOrEmpty` | 删规则时从 `Error` 变 `AssertionError` |
| G3 | 三窗口 `color` 换 `declaredOrEmpty`；**三条 `not.toBe(色值)` 换成 `tintedBy(...)` 的节点同一性 `toEqual([valueOfWindow(...)])`** | 语义从「不等于某色」变成「集合里恰好只有那个 `<b>`」——换成等义色值也抓得到；M6 实测红 |
| G4 | 5 处 `computedOf` → `declaredOrEmpty`；补 M12b 证据注释 | 删规则时 `AssertionError` |
| G5 | 3 处 `computedOf`/`resolvedColorOf` → `declaredOrEmpty`；透明底 `not.toBe` → `toBe('none')` | 换成 `#ffffff` 从假绿变真红（M3） |

G3 那条改写值得单说：`resolvedColorOf(strip) !== warn` 这类否定式在「容器被染色但色值写成等义形态」时会漏，改成 `tintedBy(strip,'--dcp-warn')` 必须逐字等于 `[rolling 那个 <b>]` 后，容器/整格 `<span>` 一被染色集合就多一个元素，`toEqual` 直接红。

## 变异实验表（本轮实跑，全部 `cp` 还原 + `cmp` 逐字节）

判据：语法有效（无 PARSE_ERROR / SyntaxError）→ 记录位置与原片段 → 红掉的用例与失败数 → 失败原因必须是 `AssertionError`。

| # | 位置 | 原片段 → 改后片段 | 红掉的用例 | 失败数 | 失败原因首行 |
|---|---|---|---|---|---|
| **M1**（点名①） | `.module.css` `.quota` 前 | 插入 `.quota.quota{height:44px}` | **无（全绿）** | 0 | —— 如实记录：抓不到 |
| **M2**（M1 对照） | `.quota:hover` 前 | 同一条移到 `.quota` 之后 | G1、G5 | 2 | `AssertionError: 实例数 0 时高度偏离了设计变量: expected '44px' to be '48px'` |
| **M3**（点名②） | `.module.css` 空态块 | `background: transparent;` → `background: #ffffff;` | **G5** + 既有 E1 | 2 | `AssertionError: 空态底必须全透明（none = 无背景填充）: expected 'rgb(255, 255, 255)' to be 'none'` |
| **M4**（点名③） | `.module.css` `.dot` | 删 `background: var(--dcp-ok);` | **G2** + 既有 D6 | 2 | `AssertionError: 可用 档取色: expected '' to be '#18181b'` |
| **M5** | `.module.css` `.quotaValue.hot` | `var(--dcp-warn)` → `var(--dcp-danger)` | **G3** + 既有 D2 | 2 | `AssertionError: rolling 应取暖色: expected '#dc2626' to be '#b45309'` |
| **M6** | `.module.css` `.quota` | 加 `color: var(--dcp-warn);` | **G3** + 既有 D2 | 2 | `AssertionError: 暖色的落点只能是 rolling 的那个数值: expected [<button…>, …] to deeply equal [<b…>]` |
| **M7** | `.module.css` `.quota` | 删 `height: var(--dcp-card-h);` | **G1、G5** + 既有 H2/R3/W1 | 5 | `AssertionError: 实例数 0 时高度偏离了设计变量: expected '' to be '48px'` |
| **M8** | `instance-strip-card.tsx:439` | `position === active` → `position === 0` | **G4**（既有 29 + 19 全绿） | 1 | `AssertionError: 换位后的当前点应取正文色: expected '#d4d4d8' to be '#18181b'` |
| **M9**（额外，如实记录假红） | `.module.css` `.dot.dotWarn` 整块前移到 `.dot` 之前 | 顺序变化、值不变 | **G2** | 1 | `AssertionError: 低于阈值 档取色: expected '#18181b' to be '#b45309'` —— **假红**（浏览器行为不变），属「级联优先级是假的」的代价 |

九条全部语法有效（无 SyntaxError / PARSE_ERROR），失败原因全部是 `AssertionError`，没有一条落在 `TypeError` / `ReferenceError` / 防护性抛错上。M1 是唯一「该红而绿」的一条，如实登记为判据边界。

**还原证明**：每条跑完立刻 `cp /tmp/mut-7-3b/<name>.bak` 覆盖并 `cmp`，逐条输出 `RESTORE_CSS=SAME` / `RESTORE_TSX=SAME`（九条全 SAME）。未使用 `git checkout` / `git restore` / `git stash`。探针文件 `zz-probe.spec.tsx` 跑完即删（`PROBE_REMOVED=YES` 已验）。

## 门禁 RC（`fix-7.3.log` 为最终一次全量）

| 门禁 | RC | 证据 |
|---|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | log `TC=0` |
| `pnpm -C packages/dsh-cost-panel test` | 0 | log `TEST=0`；`Test Files 51 passed / Tests 1358 passed` |
| `pnpm -C packages/dsh-cost-panel build` | 0 | log `BUILD=0` |
| `pnpm lint` | 0 | log `LINT=0` |
| `pnpm fmt:check` | 0 | log `FMT=0`（首轮曾 RC=1，已 `pnpm fmt` 并重跑） |
| `pnpm check:repo` | 0 | log `REPO=0` |

## 规范核对

- `R-1-CM-TYPE-2`：`as never` 在三份文件里 0 命中。
- 无新增 `TBD/TODO/FIXME/HACK/XXX`。
- 无明文凭据。
- `strip-fixtures.ts` 放在 `tests/client/components/panels/`（与 `strip-env.ts` 同目录），vitest `include` 只吃 `tests/**/*.spec.ts(x)`，不会被当测试跑。
- `.log` 未 `git add`（`.gitignore:15 *.log` 已覆盖，`git check-ignore` 实测命中）。
