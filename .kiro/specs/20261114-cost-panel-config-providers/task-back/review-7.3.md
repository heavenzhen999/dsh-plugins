---
- STATUS: CHANGES_REQUESTED
- VERDICT: CHANGES_REQUESTED
- TASK: 7.3 额度条测试
- RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0（改动原样首跑与全部变异还原后末跑同值）
- EVIDENCE: task-back/review-7.3.log
---

## Review Verdict

- VERDICT: **CHANGES_REQUESTED**（3 Blocker / 2 Important / 3 Suggestion）
- TASK: 7.3 额度条测试
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel test` RC=0，51 文件 / 1358 例；还原后同值）
  - TBD/TODO grep: CLEAN（三份新增/改动文件 0 命中）
  - Secrets grep: CLEAN（0 命中）
  - Static checks: PASS（typecheck / lint / fmt:check / check:repo / build 全 RC=0）
  - Boundary: WITHIN（`git diff --name-only -- packages/dsh-cost-panel/src` 输出 0 行；`tasks.md` 未改动）
  - Boundary audit: CLEAN（新增 helper 是环境搭建，未复制生产判定逻辑）
  - RED phase: N/A（本票是补测，实现者提供了 12 条变异而非 RED；已抽样复现 17 条，见下）
- SUMMARY: A1 修复与 S2c 是真增量，但 `strip-env.ts` 宣称的「jsdom 级联特异性」实测不成立、G5 有一条恒真断言，故退回。

## 1. 五条覆盖点的「已覆盖 / 新增」判定是否诚实

先说判定的整体口径：我按「既有用例在同一变异下会不会红」实测，而不是读用例名。

| # | 实现者判定 | 实测复核 | 结论 |
|---|---|---|---|
| 5.1 高度恒定 | 判据不足 → 新增 G1 | 既有 H2/R3 在 M2/M3（删定高、换 44px）下**都红**；G1 的**唯一真增量**是「同特异性规则后置覆盖」（实验 U：`.quota{height:44px}` 后置 → 既有 29 passed 绿、G1 红） | **部分诚实**：增量存在，但宣称的理由（「源码断言抓不到另一条更具体的规则赢了」）不成立（见 §2 Blocker 1） |
| 5.2 四档着色 | 类名层已充分、计算样式层为零 → 新增 G2/G3 | G2 的增量同 5.1（实验 P：`.dot{background:danger}` 后置 → 既有绿、G2 红）。**G3 是真增量且实现者低估了自己**：给 `.quotaRead` 整格（实验 G3-inc3）或 `.sep`（G3-inc4）加暖色 → 既有 29 passed 绿、G3 红。这正是需求 5.2「不整条染色」的核心判据，既有 D2/D3 的类名链抓不到 | **诚实**（G3 部分实际上比回执自述更强） |
| 5.3 轮播指示 | 初始态已覆盖 → 新增 G4 | 复现 M12b（`position === active` → `=== 0`）：既有 `instance-strip-card.spec.tsx` **29 passed 全绿**、`sidebar-strip-panel.spec.tsx` **19 passed 全绿**，只有 G4 红 | **诚实**，且这是本票最有价值的一条 |
| 5.4 结论随状态更新 | 跨层形态未覆盖 → 新增 S2c | 实验 S2c-1（`quotaOf?.(instance.id)` → `quotaOf?.('inst-a')`）：S2c 红而 S2/S2b **全绿** | **诚实**，真增量 |
| 5.5 点击打开详情 | 已覆盖，不重抄 | N1/N2/E2/S1/S1b 齐备，核实属实 | **诚实** |
| 5.7 无数据不写 0 | 已覆盖，不重抄 | D4/D5/S1/S4/S5 + S1e 齐备，核实属实 | **诚实** |

四比二：三条完全诚实，两条（5.1/5.2）**结论对、理由错**——增量是真的，但支撑增量的机制被说反了。

## 2. 风险 A：jsdom 里的「计算样式」判据成不成立

### Blocker 1 · `strip-env.ts` 宣称的级联能力与 jsdom 实测行为相反

`strip-env.ts:12-13` 写「实测 jsdom 会选中复合选择器（`.quotaValue.hot` 优先于 `.quotaValue`）」；`strip-cover.spec.tsx:9-10` 写「计算样式能抓『另一条更具体的规则赢了』」。**这两句都不成立。**

我直接用 jsdom（本包 node_modules 里的同一份）做级联探针，结果：

| 场景 | jsdom 实读 | 浏览器应为 |
|---|---|---|
| `.a.b` 前置、`.a` 后置 | `RED` | `BLUE`（特异性 0,2,0 > 0,1,0） |
| `#x` 前置、`.a` 后置 | `RED` | `GREEN`（1,0,0 > 0,1,0） |
| `i.a` 前置、`.a` 后置 | `BLUE` | `RED`（0,1,1 > 0,1,0） |
| `.a{RED !important}` 前置、`.a{BLUE}` 后置 | `BLUE` | `RED`（`!important` 必胜） |
| 同特异性两条 | 后置胜 | 后置胜（**唯一对的一条**） |
| `.a.b` 后置、`.a` 前置 | `BLUE` | `BLUE`（碰巧对） |

即：**jsdom 根本不计算特异性，只按书写顺序后置胜，`!important` 也不识别。** `strip-env.ts` 里「复合选择器压过单类」的现象只是因为在本文件里复合选择器**恰好写在后面**。

三条决定性变异（浏览器里必胜，测试需红）：

| 变异 | 位置 | 注入 | 结果 |
|---|---|---|---|
| S3 | `.dot` 规则之前 | `[data-dot-state][data-dot-state][data-dot-state]{background:var(--dcp-danger)}` | strip-cover **5 passed（绿）**、既有 29 passed |
| S4 | `.quota` 规则之前 | `[data-strip="quota"]{height:44px}` | strip-cover **5 passed（绿）**、既有 29 passed |
| MUT-A | `.quota` 规则之前 | `.quota.quota{height:44px}` | strip-cover **5 passed（绿）** |
| MUT-A2 | 同一条**后置** | 同上移到 `.quota` 块之后 | strip-cover **2 failed**（`expected '44px' to be '48px'`） |

MUT-A 与 MUT-A2 是同一条规则、同一个值，**只改插入位置**，结果天差地别——这就是判决：新判据测的是「文档里书写顺序最后的那条声明」，不是「级联后的计算样式」。jsdom 对 `var()` 的解析与 `getComputedStyle` 的取值确实可用（`height` 读 `48px`、`background` 读 `#b45309` 都是真的），但**级联优先级这一层是假的**。

后果：`strip-cover.spec.tsx` 文件头把「计算样式 vs 源码文本」立成一条「更强」的证据链，而实际强度只多出「后置同权重覆盖」一种情形（实验 P/U 已验证该情形确实被抓到）。这层宣称必须就地改对，否则后续读者会以为特异性覆盖已被覆盖。

### Blocker 2 · G5 有一条恒真断言（值被换也绿）

`strip-cover.spec.tsx:354`：

```ts
expect(resolvedColorOf(root, 'background'), '空态底透明').not.toBe(tokenOf('--dcp-surface'))
```

探针实测（`--dcp-surface` = `#fff`）：

| `.quotaEmpty` 的 background 声明 | `resolvedColorOf` 读出 | 断言 |
|---|---|---|
| `transparent`（基线） | `"none"` | 绿 |
| **整条删掉** | `"#fff"`（落到 `.quota` 的 `var(--dcp-surface)`） | 红（偶然） |
| **`transparent` → `#ffffff`**（正是要防的违规值） | `"rgb(255, 255, 255)"` | **绿** ← 假绿 |
| `transparent` → `#dc2626` | `"rgb(220, 38, 38)"` | 绿 |

断言比较的是**书写形态**（`none` / `rgb(...)` / 十六进制 `#fff`）而不是语义等值，所以「换成 surface 色」这个它专防的退化，它抓不到。我跑完整 spec 验证：实验 V（`transparent → #ffffff`）→ **strip-cover 5 passed**，而既有 E1 **红**（`expected '.quota.quotaEmpty {…' to contain 'background: transparent'`）。**新用例在该点上比既有用例更弱**，与回执「G5 判据强于 E1」的方向相反。

同类的 G5 另两条（`border-style`、`box-shadow`）用 `declaredOrEmpty` + `toBe()`，删声明与改值都会红（实验 G5-a/G5-b 实测），这两条没问题。

### 风险 A 关于 G1/G2/G4 的其余部分：判据可用，但表述需降级

`tokenOf` / `declaredOrEmpty` 的 `var()` 求值是真实的（`--dcp-card-h` → `48px`、`--dcp-warn` → `#b45309`）。G1 的高度常量、G4 的当前点/竖条取色、G5 的虚线框与阴影，作为「声明解析值」都成立。问题只在「比源码文本更强在哪」这一句的定位——应改为「多抓一种：同特异性后置覆盖」，而不是「能抓更具体的规则赢了」。

## 3. 风险 B：假绿复核

### Important 1 · `computedOf` 在「整条规则被删」时落在 helper 抛错上，不是 AssertionError

实验 R（删掉 `.dot` 的 `background: var(--dcp-ok);`）→ G2 失败形态：

```
Error: 元素上没有 background 的计算值（样式未注入或无非类名级联）
```

不是 `AssertionError`。回执 §2 说「已把 G1 的网格断言改用 `declaredOrEmpty`，使『删』与『换』两类变异**都**落在断言上」——这句话的范围只对 G1 的 `grid-template-*` 成立；G2（四个 `computedOf(dot,'background')`）、G3（三个 `computedOf(value,'color')`）、G4（`computedOf(on[0],'background')`、`ring` 的 `width`/`background`）、G5（`computedOf(root,'box-shadow')`）在删声明时仍全部落在 helper 抛错上。票面要求「核对失败原因确为 `AssertionError`（不是防护性抛错）」，这条没有兑现，回执也未点明范围。

修法很小：这几个调用点一并换成 `declaredOrEmpty` + `toBe(<期望值>)`，与 G1 同款。

### 通过的部分

- 读 CSS 源码的断言**没有**「规则块里注释复述声明」的陷阱：`strip-cover.spec.tsx` 里 `readFileSync` 出现 0 次，断言侧全走 `getComputedStyle`；`strip-env.ts` 读源只用于构造注入文本。这条回执说得对。
- M8（删 `grid-template-rows`）确实落在断言上（`expected '' to be 'auto auto'`），修正有效。
- M12 首轮弃用、改 M12b 的处理是诚实的，M12b 实测有效（见 §1 5.3 行）。

## 4. 必查缺口修复核实

### 1. A1 可访问名判别力 —— **修复有效**

复现前轮 M9：给承载 `data-strip-pager-label` 的 span 加 `aria-hidden="true"`（`instance-strip-card.tsx:429`）→ `sidebar-strip-panel.spec.tsx` **1 failed / 18 passed**，`AssertionError`：

```
位置信息没有进入按钮的可访问名:
  expected 'OpenCode Go 12:41 5h 80% 周 57% 月 33%' to contain '第 1 / 3 个实例'
```

与回执 §2 声称的消息逐字一致。另测 M11（给 `quotaName` 加 `aria-hidden`，`tsx:410`）→ 同样红（`expected '12:41 5h 80% 周 57% 月 33% 第 1 / 3 个实例' to contain 'OpenCode Go'`），证明「原有读数仍在」那一半也有判别力。

`dom-accessibility-api` 不可 import 的说法**成立**，两处实测：
- `node -e "import('dom-accessibility-api')"` 于包目录与仓根 → 均 `ERR_MODULE_NOT_FOUND`
- vitest 内 `await import('dom-accessibility-api')` → `Error: Failed to resolve import "dom-accessibility-api"`
- `node_modules/.pnpm/dom-accessibility-api@0.5.16` 存在（确为 `@testing-library/dom` 的传递依赖），`packages/dsh-cost-panel/node_modules` 里没有该条目

故「改用 DTL 内部 role 查询」的理由成立，结论不需改。

### 2. 空态不可点只登记不固化 —— **没有新增固化用例（合规），但登记的任务归属与事实不符**

- 未固化：核实 `sidebar-strip-panel.spec.tsx` 的 S1c 只断「空态节点存在」，`grep onOpenSettings` 在该文件 0 命中，没有为退化写正向用例。**合规**。
- 事实面：`SidebarStripPanel` 的 props（`tsx:100`）解构里确实没有 `onOpenSettings`，`register.ts` 的 `inject` 只回 `{ getStore, quotaOf? }`。登记内容属实。
- **Important 2**：`docs/limits/cost-panel.md:50` 写「接线归任务 8.2『浮层让位给详情』」。但 `tasks.md:193-198` 的 8.2 `_Requirements` 是 `5.5, 6.3`，可观察完成是「点击额度条后详情可见；原浮层与旧单卡节点均不再渲染」——**没有一句覆盖空态入口**。接 `onOpenSettings` 要改 register 注入面 + `index.ts` 接线，8.2 的完成判据不承接它。`review-7.2.md:83` 当年这条建议的初衷是「在这条于 8.2 兑现前不丢失」，现在落到一个判据不认它的任务上，等于没接。应改归到真正会碰注入面的任务（或在本登记里写明「8.2 完成判据不含此条，须由控制器补一条任务面约束」）。

### 3. 其余必查项

- **`src/` 零改动**：`git diff --name-only -- packages/dsh-cost-panel/src` 输出 0 行，属实。
- **`tasks.md` 未改动**：`git diff --name-only -- …/tasks.md` 0 行，属实（7.3 仍是 `- [ ]` 未勾，符合「勾选由控制器执行」）。
- **`strip-env.ts` 位置合规**：`tests/client/components/panels/` 下放非 spec helper 有先例（`tests/client/helpers.ts`、`legacy-menu-fakes.ts`、`menu/workspace-menu-fakes.ts`）；vitest `include` 只吃 `tests/**/*.spec.ts(x)`，不会被当测试跑。**不与生产逻辑同构**：它做的是「读样式源 → 换哈希类名 → lightningcss 编译 → 注入 `<style>`」的环境搭建，没有复制 `stripReadoutOf` / `toneOfWindow` 之类的判定逻辑。合规。
- **跨文件重抄**：`strip-cover.spec.tsx` 自带 `t` / `makeInstance` / `okReading` / `renderStrip` 替身，与 `instance-strip-card.spec.tsx` 同名 helper 重叠约 40 行。仓内既有做法是每 spec 自带，但本票是**补测票**，新增一份替身同时新增一份用例，可比性变差。Suggestion 级。
- **规范**：`R-1-CM-TYPE-2`（`as never`）—— 三份文件 0 命中；无新增 `TBD/TODO/FIXME/HACK/XXX`；无明文凭据；`pnpm check:repo` RC=0。
- **回执诚实性**：12 条变异我复现了全部 12 条，**「红掉的用例名 / 失败数」逐条属实**（M1/M11→A1；M2/M3→G1+G5 各 2 failed；M8→G1；M4→G2；M5/M9→G3；M6/M12b→G4；M7→G5；M10→S2+S2c 2 failed），失败形态也均为 `AssertionError`（除 M2 之外的 helper 抛错问题见 Important 1）。回执的变异表本身没造假。

## 5. 变异实验表（评审者自跑，全部 `cp` 还原并 `cmp` 逐字节）

| # | 位置 | 原片段 → 改后片段 | 红掉的用例 | 失败数 | 形态 |
|---|---|---|---|---|---|
| M1 | `instance-strip-card.tsx:429` | `data-strip-pager-label>` → `+ aria-hidden="true">` | A1 | 1 | `AssertionError` |
| M11 | `tsx:410` | `<span className={css.quotaName}>` → `+ aria-hidden="true"` | A1 | 1 | `AssertionError` |
| M2 | `.module.css:33` | 删 `height: var(--dcp-card-h);` | G1、G5 | 2 | `AssertionError` |
| M3 | `.module.css:33` | `height: var(--dcp-card-h)` → `44px` | G1、G5 | 2 | `AssertionError` |
| M8 | `.module.css:36` | 删 `grid-template-rows: auto auto;` | G1 | 1 | `AssertionError` |
| M4 | `.module.css:107` | `.dot.dotWarn` 引 `--dcp-warn` → `--dcp-danger` | G2 | 1 | `AssertionError` |
| M5 | `.module.css:153` | `.quotaValue.hot` 引 `--dcp-warn` → `--dcp-danger` | G3 | 1 | `AssertionError` |
| M9 | `.module.css:48` | `cursor: pointer;` → `+ color: var(--dcp-warn);` | G3 | 1 | `AssertionError`（`['BUTTON','B']` ≠ `['B']`） |
| M6 | `.module.css:215` | `.pagerDot.pagerOn` 引 `--dcp-text` → `--dcp-idle` | G4 | 1 | `AssertionError` |
| M12b | `tsx:439` | `position === active` → `position === 0` | G4 | 1 | `AssertionError`（既有两份 spec 均 0 failed） |
| M7 | `.module.css:228` | `border-style: dashed` → `solid` | G5 | 1 | `AssertionError` |
| M10 | `sidebar-strip-panel.tsx:67` | `getStore()?.subscribe(onChange)` → `void onChange` | S2、S2c | 2 | `AssertionError` |
| **R** | `.module.css:102` | 删 `.dot` 的 `background: var(--dcp-ok);` | G2 | 1 | **`Error`（helper 抛错）** ← Important 1 |
| **P** | 文件末尾 | 追加 `.dot{background:var(--dcp-danger)}` | 既有 0 / **G2** | 1 | `AssertionError`（既有绿，真增量） |
| **U** | `.quota:hover` 前 | 插入 `.quota{height:44px}` | 既有 0 / **G1+G5** | 2 | `AssertionError`（既有绿，真增量） |
| **S3** | `.dot` 前 | `[data-dot-state][data-dot-state][data-dot-state]{background:var(--dcp-danger)}` | **无（全绿）** | 0 | **假绿** ← Blocker 1 |
| **S4** | `.quota` 前 | `[data-strip="quota"]{height:44px}` | **无（全绿）** | 0 | **假绿** ← Blocker 1 |
| **MUT-A** | `.quota` 前 | `.quota.quota{height:44px}` | **无（全绿）** | 0 | 假绿（同上，后置则红） |
| **V** | `.module.css:231` | `background: transparent` → `#ffffff` | 既有 E1 红 / **G5 全绿** | 0（新） | **假绿** ← Blocker 2 |
| **G3-inc3** | `.quotaRead` 块末 | `+ color: var(--dcp-warn)` | 既有 0 / **G3** | 1 | `AssertionError`（真增量） |
| **G3-inc4** | `.sep` 块末 | `+ color: var(--dcp-warn)` | 既有 0 / **G3** | 1 | `AssertionError`（真增量） |
| **S2c-1** | `tsx:389` | `quotaOf?.(instance.id)` → `quotaOf?.('inst-a')` | **S2c**（S2/S2b 绿） | 1 | `AssertionError`（真增量） |
| **Y** | `.module.css:228` | `dashed` → `dotted` | 既有 E1 / G5 | 各 1 | `AssertionError`（重叠） |
| **Q2** | `.module.css:231` | `transparent` → `red` | 既有 E1 红 / **G5 绿** | 0（新） | 与 V 同源的假绿 |

## 6. 还原证明

```
cmp instance-strip-card.tsx        /tmp/mut-7-3/instance-strip-card.tsx.bak        → SAME
cmp instance-strip-card.module.css /tmp/mut-7-3/instance-strip-card.module.css.bak → SAME
cmp sidebar-strip-panel.tsx        /tmp/mut-7-3/sidebar-strip-panel.tsx.bak        → SAME
git status --porcelain -uall → 与评审开始时逐行一致（2 改 + 3 新，无 src 改动）
```

探针文件 `zz-probe.spec.tsx` / `zz-import-probe.spec.ts` 跑完即删（`PROBE_REMOVED=YES` 已验）。未动 `git checkout` / `git restore` / `git stash`。

## 7. 门禁 RC（首跑与还原后末跑，六项同值 0）

| 门禁 | RC |
|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 |
| `pnpm -C packages/dsh-cost-panel test` | 0（51 文件 / 1358 例） |
| `pnpm -C packages/dsh-cost-panel build` | 0 |
| `pnpm lint` | 0 |
| `pnpm fmt:check` | 0 |
| `pnpm check:repo` | 0 |

## 8. 发现汇总

**Blocker**
1. `strip-env.ts:12-13` 与 `strip-cover.spec.tsx:9-10` 宣称「jsdom 会选中复合选择器」「计算样式能抓更具体的规则赢了」——实测 jsdom 不计算特异性、不识别 `!important`，只按书写顺序后置胜。S3/S4/MUT-A 三条高特异性前置覆盖全部绿。必须就地改对这段宣称，并把「新增判据的增量」重新定位为「多抓同特异性后置覆盖」（依据实验 P/U），不保留「级联优先级已被覆盖」的说法。
2. `strip-cover.spec.tsx:354` 的 `not.toBe(tokenOf('--dcp-surface'))` 是恒真比较：把 `background: transparent` 换成 `#ffffff`（正是该断言要防的值）后 G5 全绿（实验 V/Q2），而既有 E1 红。须改成能判语义等值的写法（如统一归一化为 `rgb(...)` 后比较，或改断 `declaredOrEmpty(root,'background') === 'transparent'`）。
3. 交付物含「比既有判据更强」的错误依据链（见 1、2），且该依据链正是 5.1/5.2「判据不足」判定的支撑。在把机制说对之前，这两条判定不成立。

**Important**
1. `computedOf` 在「整条规则被删」时打开的是 helper 抛错（`Error`），不是 `AssertionError`；回执把「删与换都落在断言上」的范围说得比实际宽（实际只有 G1 的网格断言改了 `declaredOrEmpty`）。G2/G3/G4/G5 的调用点须一并换成 `declaredOrEmpty` + `toBe()`。
2. `docs/limits/cost-panel.md:50` 把空态入口接线归给任务 8.2，但 `tasks.md:193-198` 的 8.2 `_Requirements` 只含 5.5/6.3、完成判据不含该项 —— 登记与任务面不符，退化会在 8.2 收口时无判据承接。

**Suggestion**
1. `strip-cover.spec.tsx` 自带的 `t` / `makeInstance` / `okReading` / `renderStrip` 与 `instance-strip-card.spec.tsx` 的同名 helper 重叠约 40 行；补测票里新增一份替身会让两处后续容易漂移，可考虑抽到既有的 `tests/client/` helper 里。
2. G4 里「推进一格」那半边已证明真增量（M12b），建议在用例注释里写明「既有 C2/C3 只按类名断当前点，M12b 下全绿」——这是本票最扎实的一条证据，注释现在只写了「只断初始态全绿」。
3. `strip-env.ts` 模块头「两条诚实边界」第 2 条（「只覆盖本仓自己写的规则」）实际应表述为「只覆盖书写顺序在后的规则」，与 Blocker 1 同一处修正。

## 9. 一句话总结

A1 与 S2c 是真修好的、G3/G4 的增量是真的，但「计算样式比源码文本更强」这条依据链在 jsdom 里不成立（不认特异性）、G5 有一条换成违规值仍绿的恒真断言，须改对机制与判据后再评。
