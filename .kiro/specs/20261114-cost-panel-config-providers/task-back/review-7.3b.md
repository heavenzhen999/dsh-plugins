---
- STATUS: APPROVED
- VERDICT: APPROVED
- TASK: 7.3 额度条测试（整改复评）
- RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0（改动原样首跑与全部变异还原后末跑同值）
- EVIDENCE: task-back/review-7.3b.log
---

## Review Verdict

- VERDICT: **APPROVED**（3 Blocker 目标全部实测达成；4 Suggestion / 2 FYI，无阻断项）
- TASK: 7.3 额度条测试（整改复评）
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel test` RC=0，51 文件 / 1358 例；还原后同值）
  - TBD/TODO grep: CLEAN（4 份测试文件 + `docs/limits/cost-panel.md` 0 命中）
  - Secrets grep: CLEAN（0 命中；仅 `tokenOf` 变量名）
  - Static checks: PASS（typecheck / lint / fmt:check / check:repo / build 全 RC=0）
  - Boundary: WITHIN（`git diff --name-only -- packages/dsh-cost-panel/src` 输出 0 行；`tasks.md` 改动仅控制器所加的 8.2 三行）
  - Boundary audit: CLEAN（`strip-fixtures.ts` 只承载替身数据，未复制 `stripReadoutOf` / `toneOfWindow` 等生产判定逻辑）
  - RED phase: N/A（补测票；本轮复现 31 条变异，见 §4）
- SUMMARY: 三个 Blocker 的整改目标全部实测达成（依据链主体已改对、G5 由假绿转真红、`computedOf` 全删且失败形态统一为 `AssertionError`）；剩余问题集中在三处「注释/边界陈述与实测不符」与一条对构建链参数敏感的脆弱断言，均不阻断放行。

正文目录：§1 整改项逐条判定 · §2 新风险 G2 误报定级 · §3 前轮成立项回归抽查 · §4 变异实验表 · §5 还原证明 · §6 门禁 RC · §7 机械检查 · §8 发现汇总

## 1. 整改项逐条判定（含实测判据）

| 项 | 整改宣称 | 我的实测 | 判定 |
|---|---|---|---|
| **Blocker-1(a)** 注释与 UI 依据已改对 | 「计算样式比源码文本更强」全部删除，改为「同特异性后置覆盖 + 按解析后色值统计」 | `strip-env.ts:15,18,23,30-31` 与 `strip-cover.spec.tsx:9-19` 均已是实测口径；`grep '更强' tests/` 仅 1 处命中且是否定句「**不是**『比源码文本更强』」，**无残留「特异性更强所以赢」类宣称**。两处瑕疵：① `strip-cover.spec.tsx:18-19` 与 `strip-env.ts:23` 写「特异性更高的规则**被删** / 被前移」都抓不到，但 M13（删整个 `.dot.dotWarn`）**实测是可抓的**（G2 红 2 failed）——「被删」这一半说反了，被前移那半确为假红；② `tintedBy` 注释的漏计方向说反，见 Suggestion-1 | **达成**（附瑕疵） |
| **Blocker-1(b)** 重跑点名实验 | `.quota.quota{height:44px}` 插 `.quota` **前** → 全绿；移到**后** → 2 failed | 我按回执字面（紧凑写法）重跑：**前置 → RC=0 / 53 passed 全绿**；**后置 → RC=1 / 2 failed**，`AssertionError: 实例数 0 时高度偏离了设计变量: expected '44px' to be '48px'`。逐项与回执一致 | **达成** |
| **Blocker-1(c)** 「按解析后色值统计」是否成立 | 宣称增量之一 | 增量**成立**：M14c（`.quotaRead` 的 `color` 改成 `var(--dcp-warn)`，类名不变）→ **既有 spec 全绿、只有 G3 红**（`expected [<span>…] to deeply equal [<b>]`）。但**弱点比注释写的更宽**：把 `color` 写成等义字面量时统计**静默漏计**——M16（`rgb(180, 83, 9)`）与 M17（`#b45309`）均 **RC=0 全绿**；而同一 helper 在 `background` 侧对等义字面量**假红**——M18（`#18181b`）、M19（`#b45309`）均 1 failed。即「同一语义在 background 侧假红、在 color 侧假绿」 | **成立但边界写反**（Suggestion-1） |
| **Blocker-2(a)** M3 转红 | `transparent` → `#ffffff` → 2 failed | 复现：**RC=1 / 2 failed**，`AssertionError: 空态底必须全透明（none = 无背景填充）: expected 'rgb(255, 255, 255)' to be 'none'`（另一条是既有 E1 `expected '.quota.quotaEmpty {…' to contain 'background: transparent'`），与回执逐字一致 | **达成** |
| **Blocker-2(b)** `toBe('none')` 的隐式依赖 | 回执称 `none` 是 lightningcss 归一化产物 | 实测归一化链：`transform(minify:false)` 把 `background: transparent` → `background: none`（jsdom 读 `none`）；**`minify:true` → `background: 0 0`，jsdom 读空串**。我把 helper 的编译选项改成生产同款 `minify:true`（`scripts/lib/tsdown.base.ts:88` 就是 `minify: true`）后 **G5 立刻假红**：`expected '#fff' to be 'none'`。另测同语义书写：`#fff0` → 红，`rgba(0, 0, 0, 0)` → 绿 | **脆弱断言**（Suggestion-2），非规格固化 |
| **Blocker-3(a)** `computedOf` 全删 | 7 处调用点统一 `declaredOrEmpty` + `toBe`；`rg -c computedOf tests` = 0 | 复核 `grep -rn computedOf tests/` = **0 行**；`strip-env.ts` 内不再有「读不到就抛」的读值函数（只剩环境性 `Error`：类名映射失配 / token 块缺失 / 样式未注入 / 可访问名命中数异常） | **达成** |
| **Blocker-3(b)** M4 失败形态 | `AssertionError: 可用 档取色: expected '' to be '#18181b'` | 复现：**RC=1 / 2 failed**，`strip-cover` 侧逐字为 `AssertionError: 可用 档取色: expected '' to be '#18181b'`（另一条是既有 D6 源文本断言） | **达成** |
| **Blocker-3(c)** 另抽 2 个调用点 | 删规则 / 换值都落在断言上 | 删侧：M10（删 `.quotaValue.hot` 的 `color`）→ `AssertionError: rolling 应取暖色: expected '#18181b' to be '#b45309'`；M12（删 `.ring` 的 `width`）→ `AssertionError: expected '' to be '2px'`。换侧：M11（`.quotaValue.out` danger→warn）→ `AssertionError: weekly 应取危险色: expected '#b45309' to be '#dc2626'`；M5（删 `.pagerDot.pagerOn` 的 `background`）→ `AssertionError: 当前点取正文色: expected '#d4d4d8' to be '#18181b'`。**无一条落在 `Error` / `TypeError` / 防护性抛错上** | **达成** |
| **Important-1** `docs/limits/cost-panel.md:50` 与 8.2 一致 | 登记已对齐修正后的 8.2 | 逐项核对：`tasks.md` 8.2 现有「空态额度条的『前往设置』入口在真实槽位里必须可点」、可观察完成含「空态下点击『前往设置』能打开设置面」、`_Requirements: 5.5, 5.6, 6.3`；`limits:50` 三处逐字对应（含「刻意没有用例固化成正确」）。`requirements.md:66` 的 5.6 原文即「应当…给出进入新增的入口」，归属成立 | **达成** |
| **Important-2** 5.1/5.2 理由改准 | 理由改为「同特异性后置覆盖 + 色值统计」 | 两处文件头均已改写；但「色值统计」那条的边界句子说反（见 Suggestion-1） | **主体达成**（附瑕疵） |

## 2. 新风险：G2 误报（合法重构让测试红）——定级与建议

**复现**：M9（`.dot.dotWarn` 整块前移到 `.dot` 之前，浏览器行为不变）→ **RC=1 / 1 failed**，`AssertionError: 低于阈值 档取色: expected '#18181b' to be '#b45309'`；既有两份 spec 全绿。与回执逐字一致。

**范围比回执登记的大**：同型假红不止 G2。M28（`.quota.quotaEmpty` 整块前移到 `.quota` 之前，浏览器行为同样不变）→ **G5 红**：`AssertionError: 空态无阴影: expected '0 1px 2px #18181b0f' to be 'none'`（读到了 `.quota` 的 `box-shadow`）。回执只登记了 `.dot.dotWarn` 一处，未登记 G5 同型。

**回执给的缓解没有制度依据**：回执称「按本仓样式纪律（档位规则一律写在基类之后）它不该出现」。我在 `docs/standards/**` 与 `docs/规范维护.md` 里检索「档位规则」「基类」→ **0 命中**。即：这条纪律是口头约定，没有成文条款，也没有门禁能拦住重排；维护者重排段落时不会看到任何告警，只会看到 G2/G5 假红。

**定级：Suggestion（高优先，不阻断放行）**。理由：
1. 方向是**误报**（多余的红），不产生假绿，退化不会因它溜过——比「该红而绿」低一级；
2. 判据换来的增量是实测过的真增量（G1 的 M2/M23、G2 的 M4/M5、G3 的 M14c、G4 的 M8p、G5 的 M3/M6/M22/M26/M27），值得付这个代价；
3. 但「为一处不该红的重构去改断言」正是后续维护者最容易做的错事，而当前缓解只有 `strip-env.ts:31` 一句「声明里出现顺序变化也会改变读数」，**spec 文件里没有一句话告诉读者假红时该怎么办**。

**具体建议（三项，按优先级）**：
- **把 M9/M28 的假红形态与处置口径写进 `strip-cover.spec.tsx` 文件头**（现在只活在回执里，回执不进代码）：写明「重排 `.dot.dotWarn` / `.quota.quotaEmpty` 这类复合选择器段落会让 G2/G5 假红，此时应看浏览器而不是改断言」；
- **要么把「档位规则写在基类之后」补进 `docs/standards/1-client-locales与样式.md`，要么在 spec 里明说这是本文件约定而非仓规**——现状是回执引用了一条不存在的规范；
- **不要改成「源码文本断言兜底」**。理由：既有 7.1 的源码文本判据自己就有假红源（见 FYI-1），用它兜底只是把假红换个地方；而且 M14c 证明色值统计能抓到源码文本抓不到的「类名不变、整格染色」，退回去会丢掉这条真增量。

## 3. 前轮成立项回归抽查（整改有没有破坏已判成立的部分）

| 项 | 变异 | 结果 |
|---|---|---|
| A1 可访问名（7.2 遗留） | A1a：`pagerLabel` span 加 `aria-hidden`（`tsx:429`） | **1 failed** / `AssertionError: 位置信息没有进入按钮的可访问名: expected 'OpenCode Go 12:41 5h 80% 周 57% 月 33%' to contain '第 1 / 3 个实例'` ✅ 未破坏 |
| A1「读数仍在」那一半 | A1b：`quotaName` span 加 `aria-hidden`（`tsx:410`） | **1 failed** / `AssertionError: expected '12:41 5h 80% 周 57% 月 33% 第 1 / 3 个实例' to contain 'OpenCode Go'` ✅ |
| S2c 真增量（跨层换档） | S2c-1：`tsx:389` `quotaOf?.(instance.id)` → `quotaOf?.('inst-a')` | **1 failed** 仅 S2c（S2/S2b 全绿）/ `AssertionError: 注入新状态后 rolling 读数没变: expected '80%' to be '12%'` ✅ 未破坏 |
| G4 推进那一半真增量 | M8p：`tsx:439` **仅** className 分支 `position === active` → `=== 0` | **1 failed** 仅 G4 / `AssertionError: 换位后的当前点应取正文色: expected '#d4d4d8' to be '#18181b'` ✅ 未破坏（注：同时改 `className` 与 `data-pager-on` 两处会连既有 C3 一起红 2 failed，回执的 1 failed 是「仅改 className」口径） |
| 空态不固化 | `grep onOpenSettings sidebar-strip-panel.spec.tsx` | **0 命中** ✅ 仍未为退化写正向用例 |
| 订阅链断裂可抓 | M10：sidebar 的 `getStore()?.subscribe(onChange)` → 恒空 | **2 failed**（S2 + S2c）/ `AssertionError: 读数/实例名应已更新: expected '实例甲' to be '实例乙'` ✅ |

## 4. 变异实验表（评审者自跑，31 条；每条 `cp` 备份 → 覆盖 → 跑 → `cp` 还原 → `cmp`）

判据：语法有效（无 PARSE_ERROR / SyntaxError；`git status` 与开始时逐项一致）→ 记录文件:行与片段 → 红掉的用例与失败数 → 失败原因核对。

| # | 位置 | 原片段 → 改后片段 | 红掉的用例 | 失败数 | 失败原因首行 | 说明 |
|---|---|---|---|---|---|---|
| M1c | `.module.css:23`（`.quota` 之前） | 插入 `.quota.quota{height:44px}` | **无** | 0（53 绿） | —— | 点名①：与回执一致 |
| M2c | `.module.css:54`（`.quota:hover` 之前） | 同一条移到 `.quota` 之后 | G1、G5 | 2 | `AssertionError: 实例数 0 时高度偏离了设计变量: expected '44px' to be '48px'` | 点名①对照 |
| M3 | `.module.css:231` | `background: transparent;` → `#ffffff;` | **G5** + 既有 E1 | 2 | `AssertionError: 空态底必须全透明（none = 无背景填充）: expected 'rgb(255, 255, 255)' to be 'none'` | 点名② |
| M4 | `.module.css:102` | 删 `.dot` 的 `background: var(--dcp-ok);` | **G2** + 既有 D6 | 2 | `AssertionError: 可用 档取色: expected '' to be '#18181b'` | 点名③ |
| M5e | `.module.css:154` | `.quotaValue.hot` 的 `var(--dcp-warn)` → `var(--dcp-danger)` | **G3** + 既有 D2 | 2 | `AssertionError: rolling 应取暖色: expected '#dc2626' to be '#b45309'` | 与回执一致 |
| M6e | `.module.css:49` | `.quota` 内 `cursor: pointer;` 后加 `color: var(--dcp-warn);` | **G3** + 既有 D2 | 2 | `AssertionError: 暖色的落点只能是 rolling 的那个数值: expected [<button…>] to deeply equal [<b…>]` | 与回执一致 |
| M7e | `.module.css:33` | 删 `.quota` 的 `height: var(--dcp-card-h);` | G1、G5 + H2/R3/W1 | 5 | `AssertionError: 实例数 0 时高度偏离了设计变量: expected '' to be '48px'` | 与回执一致 |
| M8p | `tsx:439` | 仅 className 分支 `position === active` → `=== 0` | **G4** | 1 | `AssertionError: 换位后的当前点应取正文色: expected '#d4d4d8' to be '#18181b'` | 回执口径属实 |
| M9 | `.module.css:97` | `.dot.dotWarn` 整块前移到 `.dot` 之前 | **G2** | 1 | `AssertionError: 低于阈值 档取色: expected '#18181b' to be '#b45309'` | **假红**（§2） |
| M10 | `sidebar-strip-panel.tsx:67` | `getStore()?.subscribe(onChange)` → `{ void onChange; return () => {} }` | **S2、S2c** | 2 | `AssertionError: 读数/实例名应已更新: expected '实例甲' to be '实例乙'` | 与回执一致 |
| A1a | `tsx:429` | `pagerLabel` span 加 `aria-hidden="true"` | **A1** | 1 | `AssertionError: 位置信息没有进入按钮的可访问名: …` | 回归抽查 |
| A1b | `tsx:410` | `quotaName` span 加 `aria-hidden="true"` | **A1** | 1 | `AssertionError: expected '12:41 …' to contain 'OpenCode Go'` | 回归抽查 |
| S2c-1 | `tsx:389` | `quotaOf?.(instance.id)` → `quotaOf?.('inst-a')` | **S2c** | 1 | `AssertionError: 注入新状态后 rolling 读数没变: expected '80%' to be '12%'` | 回归抽查 |
| M11 | `.module.css:158` | `.quotaValue.out` 的 `color` danger→warn | **G3** | 1 | `AssertionError: weekly 应取危险色: expected '#b45309' to be '#dc2626'` | G3 换值侧 |
| M12 | `.module.css:177` | 删 `.ring` 的 `width: 2px;` | **G4** | 1 | `AssertionError: expected '' to be '2px'` | G4 删侧 |
| M13 | `.module.css:107` | 删整个 `.dot.dotWarn` 块 | **G2** + 既有 D6 | 2 | `AssertionError: 低于阈值 档取色: expected '#18181b' to be '#b45309'` | **反证 `strip-env.ts:23`**：高特异性规则**被删是可抓的** |
| M14c | `.module.css:141` | `.quotaRead` 的 `color: var(--dcp-muted)` → `var(--dcp-warn)`（类名不变） | **G3**（既有全绿） | 1 | `AssertionError: 暖色的落点只能是 rolling 的那个数值: expected [<span…>] to deeply equal [<b…>]` | 「色值统计」真增量 ✅ |
| M15 | `.module.css:231` | 删 `background: transparent;` | **G5** | 1 | `AssertionError: 空态底必须全透明…: expected '#fff' to be 'none'` | G5 删侧 ✅ |
| M16 | `.module.css:141` | `.quotaRead` 的 `color` → `rgb(180, 83, 9)`（= warn 等义） | **无** | 0（34 绿） | —— | **漏计（假绿）**，见 Suggestion-1 |
| M17 | 同上 | `.quotaRead` 的 `color` → `#b45309` | **无** | 0（5 绿） | —— | 同上 |
| M18 | `.module.css:102` | `.dot` 的 `background` → `#18181b`（= ok 等义） | **G2** | 1 | `AssertionError: 可用 档取色: expected 'rgb(24, 24, 27)' to be '#18181b'` | **假红**（等义书写） |
| M19 | `.module.css:154` | `.quotaValue.hot` 的 `color` → `#b45309` | **G3** | 1 | `AssertionError: rolling 应取暖色: expected 'rgb(180, 83, 9)' to be '#b45309'` | **假红**（同一语义，与 M16 方向相反） |
| M20 | `.module.css:231` | `background: transparent` → `#fff0`（仍全透明） | **G5** | 1 | `AssertionError: 空态底必须全透明…: expected 'rgba(255, 255, 255, 0)' to be 'none'` | 假红，见 Suggestion-2 |
| M21 | 同上 | `background: transparent` → `rgba(0, 0, 0, 0)` | **无** | 0（5 绿） | —— | 与 M20 相反（lightningcss 归一为 `none`） |
| M22 | `.module.css:230` | `box-shadow: none;` → `var(--dcp-shadow);` | **G5** | 1 | `AssertionError: 空态无阴影: expected '0 1px 2px #18181b0f' to be 'none'` | G5 换值侧 ✅ |
| M23 | `.module.css:35` | `grid-template-columns: 1fr auto` → `auto auto` | **G1** | 1 | `AssertionError: 两列网格声明被删或改: expected 'auto auto' to be '1fr auto'` | G1 换值侧 ✅ |
| M24 | `.module.css:24` | 删 `box-sizing: border-box;` | **无** | 0（5 绿） | —— | 见 Suggestion-3（`button` UA 默认即 `border-box`，「删」侧抓不到） |
| M25 | `.module.css:24` | `box-sizing: border-box` → `content-box` | **G1** | 1 | `AssertionError: 定高需 border-box 才不会被边框撑开: expected 'content-box' to be 'border-box'` | G1 换值侧 ✅ |
| M26 | `.module.css:228` | 删 `border-style: dashed;` | **G5** | 1 | `AssertionError: 空态是虚线框: expected 'outset' to be 'dashed'` | G5 删侧 ✅ |
| M27 | `.module.css:230` | 删 `box-shadow: none;` | **G5** | 1 | `AssertionError: 空态无阴影: expected '0 1px 2px #18181b0f' to be 'none'` | G5 删侧 ✅ |
| M28 | `.module.css:223` | `.quota.quotaEmpty` 整块前移到 `.quota` 之前 | **G5** | 1 | `AssertionError: 空态无阴影: expected '0 1px 2px #18181b0f' to be 'none'` | **假红**，回执未登记（§2） |
| E1 | `strip-env.ts:68` | helper 编译 `minify: false` → `true`（对齐生产 `tsdown.base.ts:88`） | **G5** | 1 | `AssertionError: 空态底必须全透明…: expected '#fff' to be 'none'` | **脆弱断言的硬证据**（Suggestion-2） |
| P | `.module.css` 文件末尾 | 追加 `.dot{background:var(--dcp-danger)}` | **G2** | 1 | `AssertionError: 可用 档取色: expected '#dc2626' to be '#18181b'` | 「色值统计」真增量 ✅（既有全绿） |

**结论**：31 条全部语法有效，无一条落在 `PARSE_ERROR` / `SyntaxError` / `TypeError` / `ReferenceError`；失败原因**全部为 `AssertionError`**（M1c / M16 / M17 / M21 / M24 为如实登记的「该红而绿 / 该绿而绿」）。**回执的 9 条变异我逐条复现，用例名 / 失败数 / 原因全部属实**（M5、M6、M7、M8 我按精确片段重跑，结果与回执逐字一致）。

## 5. 还原证明（`cmp` 逐字节，全部 SAME）

```
cmp instance-strip-card.module.css /tmp/mut-7-3c/strip.module.css.bak  → SAME
cmp instance-strip-card.tsx        /tmp/mut-7-3c/strip.tsx.bak         → SAME
cmp sidebar-strip-panel.tsx        /tmp/mut-7-3c/sidebar.tsx.bak       → SAME
cmp strip-env.ts                   /tmp/mut-7-3c/strip-env.ts.bak      → SAME
git status --porcelain -uall → 与复评开始时逐项一致（2 改 + 3 新 + 3 回执，无 src 改动）
```

探针文件 `zz-probe7/8/9/A.spec.tsx` 跑完即删（`PROBE_REMOVED=YES` 已验，`ls tests/client/panels | grep zz-` 无输出）。未使用 `git checkout --` / `git restore` / `git stash`。

## 6. 门禁 RC（首跑与还原后末跑，六项同值 0）

| 门禁 | RC（首跑） | RC（还原后末跑） |
|---|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 0 |
| `pnpm -C packages/dsh-cost-panel test` | 0（51 文件 / 1358 例） | 0（51 文件 / 1358 例） |
| `pnpm -C packages/dsh-cost-panel build` | 0 | 0 |
| `pnpm lint` | 0 | 0 |
| `pnpm fmt:check` | 0 | 0 |
| `pnpm check:repo` | 0 | 0 |

## 7. 机械检查

- `src/` 零改动：`git diff --name-only -- packages/dsh-cost-panel/src` = **0 行** ✅
- `tasks.md`：改动仅 8.2 三行（+3 −1），属控制器；实现者未越权 ✅
- `R-1-CM-TYPE-2`（`as never`）：`tests/client/components/panels/` **0 命中**；`pnpm check:repo` RC=0 ✅
- `TBD/TODO/FIXME/HACK/XXX`：4 份测试文件 + `docs/limits/cost-panel.md` **0 命中** ✅
- 明文凭据：0 命中（仅 `tokenOf` 变量名） ✅
- `readFileSync`：`strip-cover.spec.tsx` **0** 次（断言侧不读源码）；`strip-env.ts` 3 次**只用于构造注入文本** ✅
- `computedOf`：`tests/` **0 命中** ✅
- `.log` 未跟踪：`git check-ignore -v review-7.3b.log` → `.gitignore:15 *.log` 命中 ✅
- `strip-fixtures.ts` 恒真风险：只含 `DICT` / `translate` / `t` / `makeInstance` / `okReading`（替身数据），**未复制** `stripReadoutOf` / `toneOfWindow` / `dotOfCells` 等生产判定逻辑；`makeInstance` 从 `DEFAULT_QUOTA_CONFIG` 取默认阈值、`DICT` 从 `zh` 取，均引用生产真源而非重抄 ✅
- vitest `include` = `tests/**/*.spec.ts(x)`：`strip-fixtures.ts` / `strip-env.ts` 不会被当测试跑 ✅

## 8. 发现汇总

**Blocker**：无。

**Suggestion**
1. `strip-env.ts:210-213`（`tintedBy` 注释）把「漏计」的失败方向说反了：注释称「调用点因此拿『集合等于哪个节点』做正向比较，**让漏计表现为集合不等**」——实测相反：M16（`rgb(180, 83, 9)`）/ M17（`#b45309`）下集合仍是 `[<b>]`，`toEqual([valueOfWindow('rolling')])` **照样通过（假绿）**。回执 `fix-7.3.md:89` 自己写的是「会漏掉它」（正确），所以是**代码注释与回执不一致、注释错**。同时该 helper 在 `background` 侧对等义字面量会**假红**（M18/M19）。建议：把比较两侧统一到同一归一化形态（例如把 token 值也过一遍 jsdom 探针元素再比较），或把注释改成如实写「只会漏计（假绿），不会转红」。
2. `strip-env.ts:68` 的 `minify: false` 与生产 `scripts/lib/tsdown.base.ts:88` 的 `minify: true` **不一致**，而注释写的是「与 `tsdown.base.ts` 同一条管线，不 minify」——「同一条管线」这句不准确。G5 的 `toBe('none')` 正是在这个「非生产配置」下才成立：M3 是真红（目标达成），但把 helper 对齐生产（E1）立刻假红 `expected '#fff' to be 'none'`；同语义的 `#fff0` 红、`rgba(0,0,0,0)` 绿。这是**脆弱断言**而非规格固化：它固化的是 lightningcss 1.32.0 在 `minify:false` 下的归一化产物。建议把期望值改为「同 helper 管线下对一个 `background: transparent` 探针元素的实测值」，这样构建链参数变化时判据自动跟随，仍能抓 M3（换 `#ffffff` 时探针值不变而目标值变）。
3. G1 的 `box-sizing: border-box` 断言只有「换值」侧有效：M25（`content-box`）红 ✅，但 M24（删声明）**全绿** —— 因为渲染根节点是 `<button>`，UA 默认 `box-sizing` 就是 `border-box`（jsdom 实测 `button` → `border-box`、`div` → 空串）。若该断言意在钉「显式声明」，应改为源码文本断言或换成非 button 载体；若意在钉「实际生效值」，则当前判据正确、只是边界需写明。属判据边界未写，非缺陷。
4. 本轮新发现 G5 同型假红（M28：`.quota.quotaEmpty` 前移 → `box-shadow` 读到 `.quota` 的值）。回执只登记了 G2 的 M9 假红，属漏登记。请与 §2 的三项建议合并处理（写进 spec 文件头）。

**FYI**
1. 既有 7.1 的源码文本判据有自己的假红源：`cssRuleOf(selector)` 用 `indexOf('<selector> {')` 取块，我第一版 M1 用多行写法插入 `.quota.quota {\n height:44px;\n}` 时，`.quota {` 的前缀匹配命中了 `.quota.quota {`，导致 H2/R1/R3/W1 **误红 4 例**（改为紧凑 `{` 无空格的写法后如回执所示全绿）。这说明「源码文本断言」并非稳定的兜底手段，也是 §2 里不建议回退到它的第二个理由。
2. `strip-cover.spec.tsx:279-292` 在同一个 `it` 内先 `cleanup()` 再 `renderStrip({instances, carouselMs:1000})`，与测试体前半段共用一个用例。可读性上尚可（注释已解释「没有这一半就等于没断言」），但失败时定位需多看一层；不构成问题，仅记录。
