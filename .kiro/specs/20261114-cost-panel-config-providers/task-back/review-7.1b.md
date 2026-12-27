---
- STATUS: APPROVED
- VERDICT: APPROVED
- TASK: 7.1 单行额度条（整改复评 7.1b）
- RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0（首跑与全部变异还原后末跑同值）
- EVIDENCE: task-back/review-7.1b.log
---

# 复评 7.1b · 单行额度条整改

复评对象（`git status --porcelain -uall` 实显，与派发前提一致）：
`M src/client/components/settings/readout.ts` + 三个新文件（`panels/instance-strip-card.tsx`(424)、
`instance-strip-card.module.css`(214)、`tests/client/components/panels/instance-strip-card.spec.tsx`(699/29 例)）
+ 三份 task-back 回执。`tasks.md` 本轮零改动（`git status --porcelain -- tasks.md` 空）。

原始证据（16 条变异日志、门禁全文、cmp、机械检查）在 `task-back/review-7.1b.log`。

## 一、整改项逐条判定

| 项 | 判定 | 实测判据（我自己跑出来的） |
|---|---|---|
| **Blocker-1** | **已修** | V1（`tsx:378` 只在 clickable 分支 danger 时追加 `css.out`）→ **D3 红、1 失败、`AssertionError: 容器不得整条染危险色: expected true to be false`**；V7（可点态容器多挂非档位类）→ **4 红（D2/D3/S1/N1）**；M2(V3 整格 `<span>` 挂 hot) → D2 红；M8(V4 idle 态 clickable 染 out) → S1 红、`AssertionError: 容器不得整条染危险色`。**前轮全绿的形态现在转红。** |
| (b) helper 共用 | 属实 | `spec.tsx:164` 一处定义，`:421`(D2) / `:443`(D3) / `:542`(S1) 三处调用；helper 内 `cleanup()`→以 `onOpenDetail: vi.fn()` 重渲染→四段断言（`data-static==='false'`、容器类名、逐窗口 `<b>`、子树染色元素计数）。不是复制三份。 |
| (c) 「容器类名逐字等于 `.quota`」过刚 | 可接受，附 Suggestion | V7 实证这写法会连带红 N1（N1 是独立的可点态用例），即「多挂一个类」会同时打在 helper 与 N1 上——是有意的规格固化（`tsx:378` 的 clickable 分支只在有 `onOpenDetail` 时产出单类）。风险：7.2 若在容器上合法加 `data-`/过渡类会误红，但那是**一次显式改测试**，不是静默漏判；且错误消息已写明「可点态的容器类名只能是基类」。判**接受**，建议（S1）在该断言处加一行「7.2 若容器需多挂非染色类，须同步改此处」以免后人误当噪声删掉。 |
| (d) 静态态恒真否定式已删 | 基本属实，一条保留但**非恒真** | D2/D3 里原「容器 `not.toContain(css.out)`」已删，判别力移入 helper。**仍保留 `spec.tsx:458`（D4）的 `stripOf().className).not.toContain(css.out)`**：D4 走静态渲染，但 M14（只在**静态分支** idle 时给容器染 out）实测 → **D4 红、`expected '_quota_8112e2 _quotaStatic_8112e2 _ou…' not to contain '_out_8112e2'`**，证明这条对「静态分支染色」有真判别力，不属假覆盖。结论：该条保留正确，整改者「已删」的表述应补一句「D4 那条保留且经 M14 证实非恒真」。 |
| **S-1** | **已修（残留可接受）** | `css:199` 已是 `.quota.quotaEmpty`（0,2,0），E1 改 `cssRuleOf('.quota.quotaEmpty')`；M4（退化回单类）→ **E1 红、`Error: 额度条样式表缺少规则：.quota.quotaEmpty`**；M11（删 `box-shadow:none`）→ E1 红。**M3（空态段整体前置到 `.quota` 之前）→ 全绿**，与整改者 V6 一致：基础声明（display/border-style/box-shadow/background）的顺序无关性**成立**。 |
| S-1 残留（hover 交叠） | **可接受，但理由需修正** | M13（空态段前置到 `.quota:hover` **之前**）→ **全绿**，即该交叠**无测试护栏**，整改者「不在 V6 检出面上」的登记属实。定性：当前顺序下渲染与设计稿一致（空态悬停描边同为 idle 值、阴影为 none），故**不是当前缺陷**；但整改者「补 `:hover` 变体会新增设计稿未定义的取值」这一理由**不成立**——设计稿 `states.html:22-28` 的空态悬停本就是「idle 描边 + 无阴影」，补 `.quota.quotaEmpty:hover` 用的是同一组已定义值。给 Suggestion（S2）。 |
| **S-2 三类清单** | **两处虚报无、漏 2 项 → 见 §二** | A/B/C 逐条与代码相符（含 token 取值逐项实读）；漏登记「类名改写导致特异性弱化」两类：`.quotaStatic:hover`（0,3,0→0,2,0）、`.pagerOn`（`.pager i.on` 0,2,1→0,1,0）。 |
| **S-3 doc 与事实** | readout.ts 属实；**旧口径未清** | 新 doc 两句均与代码相符：①「设置卡这一个渲染面的接入点」——`readoutText(t)` 单参、被 `config-provider-card.tsx:417` 独调；②「真源是 `StripQuotaReading` + `stripReadoutOf`、9.1 须同时接两处」——`tsx:87/124/219` 实存。**但 `config-provider-card.tsx:25` 仍写「9.1 / 7.1 落地时只改那一处」、`:415` 仍写「当前值：唯一取值点 = `readoutText`（9.1 / 7.1 的接入点）`」，与改后 readout.ts 的「两处都不是改一处就全通」直接冲突**（同一事实两套说法）。属 Suggestion（S3）：该文件不在 7.1 的 `_Boundary` 内，整改者不越界是合理处置，应交 9.1 或 settings 票收口。 |
| **F-1 250 vs 248** | 如实 | `tokens.css:49-52` 注释「264 − 左右各 8 → 250」算术错（264−16=248）；`--card-w:250px`（:51）、载体 `--dcp-card-w:250px`、`--dcp-rail-w:264px`（载体:615）均在；实现按 250 落地，R3 断 `--dcp-card-w==='250px'`。待 7.2 实测溢出的登记成立。 |

## 二、三类偏离清单核对结果

逐条实读设计稿（`tokens.css`、`app.css:1-80`、`states.html:22-28`）与实现：

- **A 浅色逐项对齐**：**属实**。实读 token 载体：`dcp-text #18181b`、`muted #6b6b73`、`ok #18181b`、`warn #b45309`、`danger #dc2626`、`idle #d4d4d8`、`card-w 250px`、`card-h 48px`、`radius 10px`、`fs-12 12px`、`sp-2/6/8` 与设计稿逐项同值（大小写归一）。`app.css:57` 的 `#D4D4D8`（`.sep`）→ `css:160 var(--dcp-idle)`；`app.css:75`（`.pager i`）→ `css:188`。无虚报。
- **B 深色语义映射（两处）**：**属实且未虚报**。① `css:49` 的 hover 描边取 `--dcp-idle`，载体深色块为 `#3f3f46`（浅色 `#d4d4d8`）→ 深色下确实变深灰；② `css:50` 的 hover 阴影 `color-mix(in srgb, var(--dcp-text) 7%, transparent)`，深色 `--dcp-text: #ededf0` → 成浅影，而非设计稿固定黑调 `rgba(24,24,27,.07)`。设计稿这两个值不随主题变化，登记正确。`design.md:260-262` 的授权条款实存。
- **C 增补三条**：**属实**。① `css:134-135` `overflow:hidden` + `white-space:nowrap`（`app.css:47-53` 无此二声明）；② `css:24` `box-sizing:border-box`（设计稿靠 `tokens.css:79` 的全局 reset）；③ `css:40` 容器 `font-size:var(--dcp-fs-12)` 且 `css:74/115/131` 三处子元素各自保留（设计稿只在三处写），取值同为 12px。
- **漏项（2 条，判为清单不完整，非虚报）**：
  1. `.quota.is-static:hover`（`app.css:26`，特异性 0,3,0）→ `.quotaStatic:hover`（`css:63`，0,2,0）。设计与实现**不再同特异性**：设计稿靠特异性压住 `.quota:hover`（0,2,0），实现改为依赖书写顺序（63 行在 48 行之后）。**M15（把 `.quotaStatic` 段前置到 `.quota` 之前）→ 29 例全绿**，即该顺序依赖**零护栏**。
  2. `.pager i.on`（`app.css:76`，0,2,1）→ `.pagerOn`（`css:191`，0,1,0）、`.pagerDot`（`css:184`，0,1,0）。设计稿靠特异性，实现靠顺序。**M12（`.pagerOn` 段前移到 `.pagerDot` 之前）→ 29 例全绿**，当前点会静默退化为 idle 灰而无任何用例转红。

  这两条与整改者已登记的 hover 交叠同源（类名改写即特异性改写），**应在清单里单列一类**；因当前渲染正确、仅缺护栏，判 Suggestion（S2），不阻断。

## 三、两件待裁决事的意见

1. **空态与 hover 的 `box-shadow` 交叠**：**可接受，不判缺陷**。理由：设计稿 `states.html:22-28` 的空态悬停本就无阴影（`.quota:hover` 的阴影被 `.quota.is-empty` 后置压掉），实现的当前顺序给出同一结果；M3 已证基础声明顺序无关、M13 证 hover 交叠无护栏。给 Suggestion（S2）：补 `.quota.quotaEmpty:hover { box-shadow: none; border-color: var(--dcp-idle) }`——**不新增设计口径**（两值均为设计稿已定义值），可同时消除交叠、去掉整改者所担心的「自造取值」顾虑；或在文件头补一行「空态段必须位于两处 `:hover` 之后」。
2. **点列 `aria-hidden`**：**不判缺陷，留待控制器裁决**。需求 5.3（`requirements.md:63`）要求「标出当前位置与总条数」，设计稿 `states.html:126` 同为 `aria-hidden` 纯视觉点列，实现与设计稿逐项一致；视觉面达标。辅助技术不可见属实（`data-pager-on` 不参与可访问名）。补 `aria-label`（含「第 n / 共 m」）需新增一条 i18n 文案，超出本票「新增键 0 个」口径，故 **Suggestion（S4）：建议随 7.2 挂载时承接，或另立票**；7.1 不补合理。

## 四、变异实验（16 条，语法全部有效，无 PARSE_ERROR）

| # | 文件:行 | 原片段 → 改后片段 | 红掉用例 | 失败数 |
|---|---|---|---|---|
| V1 | `tsx:378` | `clickable ? css.quota : …` → clickable 且 `readout.dot==='danger'` 时追加 `css.out`（静态分支不动） | D3 | 1 |
| V7 | `tsx:378` | clickable 分支容器类名 → `${css.quota} ${css.quotaStatic}`（多挂非档位类） | D2、D3、S1、N1 | 4 |
| M2(=V3) | `tsx:265` | `<span data-window={cell.dimension}>` → `tone==='hot'` 时挂 `css.hot` | D2 | 1 |
| M3(=V6) | css 空态段 | 整段前置到 `.quota` 之前 | **无（全绿）** | 0/29 |
| M4(=V5) | `css:199` | `.quota.quotaEmpty {` → `.quotaEmpty {` | E1（`Error: 缺少规则`，`cssRuleOf` 防恒真的预期抛错） | 1 |
| M5 | `tsx:378` | 两分支都追加 danger 时的 `css.out` | D3 | 1 |
| M6 | `tsx:394` | 去 `{count > 1 && …}` 竖条守卫 | C1 | 1 |
| M7 | `css:145` | `.quotaValue.hot` 的 token → `--dcp-danger` | D2 | 1 |
| M8(=V4) | `tsx:378` | clickable 分支 `readout.dot==='idle'` 时追加 `css.out` | S1 | 1 |
| M9 | `tsx:251` | `cellOf(window,false)` → `true` | S1、S5 | 2 |
| M10 | `css:27` | `height: var(--dcp-card-h)` → `auto` | H2、R3 | 2 |
| M11 | `css:206` | 删空态 `box-shadow: none` | E1 | 1 |
| M12 | `css:184-193` | `.pagerOn` 段前移到 `.pagerDot` 之前 | **无（全绿）** | 0/29 |
| M13 | css 空态段 | 前置到 `.quota:hover` 之前 | **无（全绿）** | 0/29 |
| M14 | `tsx:378` | 只在**静态分支** idle 时追加 `css.out` | D4 | 1 |
| M15 | `css:59-66` | `.quotaStatic` 段前置到 `.quota` 之前 | **无（全绿）** | 0/29 |

失败原因核对：V1/V7/M2/M5/M6/M7/M8/M9/M10/M11/M14 均为 `AssertionError`（逐条消息见 `.log`）；M4 为 `cssRuleOf` 的预期 `Error`（与前轮 R9 同类，属防护性抛错，不是恒真）。**M3/M12/M13/M15 是探针（期望全绿），如实记录为 0 红，未冒充红。**

**与回执声称的核对（复现 ≥2 条，含 V1）**：V1 → 红 D3 / 1，与 `fix-7.1.md:86` 一致；V7 → 4 红，与 `:92` 一致；M3(=V6) → 全绿，与 `:91` 一致；M4(=V5) → E1 抛错，与 `:90` 一致。**派发前提里「整改称 7 条变异全红」与回执原文不符**：`fix-7.1.md:82` 的表内 V6 明确标「无（全绿）」，回执并未声称 7 条全红——属如实，前提措辞需修正。

## 五、还原证明与门禁

- 备份：`cp` → `/tmp/rev-7-1b/{tsx.bak,css.bak,spec.bak}`；每条变异后 `cp` 覆盖还原 + `cmp` **逐字节**验证，16 条全部通过（`TSX_CMP_OK` / `CSS_CMP_OK` / `spec CMP_OK`）。
- md5（评审结束现状）：`tsx=19dc239fdd9ccae012fa0bb5ce1332c2`（= 前轮评审基线同值，即组件未被整改改动，回执声称属实）、`css=4129d2e3fb9f661bdb942b479ea13290`、`spec=fe4643dc05f86d90e1156497ce9209f1`（三者与备份同值）。
- 未使用 `git checkout --` / `git restore` / `git stash`；`git status --porcelain -uall` 仍为「1 修改 + 5 未跟踪」（本回执与 `.log` 未 `git add`）。
- 门禁（首跑 / 全部变异还原后末跑，全包、无过滤，各 6 项）：`typecheck RC=0`、`test RC=0`（49 文件 **1329 例**）、`build RC=0`、`lint RC=0`、`fmt:check RC=0`、`check:repo RC=0`。两次同值。

## 六、机械检查

`as never` / `: any` / `as any` 四文件命中 0（`R-1-CM-TYPE-2`）；`TBD/TODO/FIXME/HACK/XXX` 四文件命中 0；新 tsx 与 css 的字面色值（`#[0-9a-f]{3,8}` / `rgba?(`）命中 0；样式文件为 `panels/instance-strip-card.module.css`（与组件同名同目录，`R-1-CL-I18N-4` 合规）；`src/client/` 无新增二级目录、`panels/` 在落点表内（`R-2-CM-PKG-3` 合规）；`credentialRef` 在 tsx 中命中 0，不进 DOM 属性（`R-1-HS-CFG-6` 不涉）；i18n 新增键 0 个（`i18n/` 不在改动面，`git diff --name-only` 仅 `readout.ts`）；`tasks.md` 本轮零改动。

## 七、巡查：前轮成立的项未被破坏（抽查 6 条）

四档着色（M7 红 D2）、`hot`/`out` 只染 `<b>`（M2 红 D2、M14 红 D4）、竖条与点列仅在 >1 时出现（M6 红 C1）、高度恒定（M10 红 H2/R3）、取不到数不写 0 且不借旧值着色（M9 红 S1/S5）、空态三件套（M11 红 E1）——**六条全部仍有判别力**，整改未造成覆盖退化。

## 八、发现

**S1（Suggestion）｜helper 的「容器类名逐字等于基类」是刻意的规格固化，但缺一行护栏说明**
`spec.tsx:175`。V7 实证它（连同 N1）会因「多挂一个类」而红；这不是误判，但 7.2 若合法给容器加类会连带红两条。建议在该行加注释：容器类名若需扩展，须同步改 helper 与 N1。

**S2（Suggestion）｜S-2 清单漏登记「特异性弱化」两类，且 hover 交叠的替代修法比回执所述更省**
① `.quotaStatic:hover`（设计 0,3,0 → 实现 0,2,0）、`.pagerOn`（设计 `.pager i.on` 0,2,1 → 实现 0,1,0）两处由「靠特异性」改成「靠书写顺序」，**M15 / M12 全绿即零护栏**；应按「就地改写」补进清单第三类。② 空态 hover 交叠可直接补 `.quota.quotaEmpty:hover{box-shadow:none;border-color:var(--dcp-idle)}`，两值均为设计稿已定义值，不属「新增设计口径」——回执 `fix-7.1.md:38` 的理由需修正。

**S3（Suggestion）｜S-3 只清了一处旧口径，`config-provider-card.tsx` 两处仍与 readout.ts 冲突**
`:25`「9.1 / 7.1 落地时只改那一处」、`:415`「唯一取值点 = `readoutText`（9.1 / 7.1 的接入点）」与改后的 readout.ts「两处都不是改一处就全通」并存，违反「同一事实不得新旧并存」。该文件不在 7.1 的 `_Boundary` 内，整改者不越界合理；须由 9.1 票面收口（票面写明「同时接 `readoutText` 与额度条 `quotaOf`」）。

**S4（Suggestion）｜点列 `aria-hidden` 的可访问缺口随 7.2 承接**
需求 5.3「标出当前位置与总条数」在视觉面已达标、与设计稿一致；补 `aria-label` 需新增 i18n 键，超本票口径。建议 7.2 或另立票。

**F（FYI）｜派发前提与回执原文的偏差**
「整改称 7 条变异全红」不成立：`fix-7.1.md` 表内 V6 明标「无（全绿）」，V6 本就是顺序无关性的正向探针。回执在这一点上是如实的，控制器前提措辞应修正，避免后续据错误前提判「自述不实」。

## 九、结论

Blocker-1 已真正封堵：前轮全绿的「只在 clickable 分支染 danger」现在 V1 实测红 D3（`AssertionError`），整格染色（M2）、静态分支染色（M14）、idle 态染色（M8）各有对应用例转红；helper 为共用单点、不是复制。S-1 修法有效（M3 证基础声明顺序无关，M4/M11 证规则文本有护栏）。S-2 三类清单内容如实，但漏登记两处特异性弱化（S2）；S-3 的 readout.ts 已与事实一致，`config-provider-card.tsx` 两处旧口径待 9.1 收口（S3）。六项门禁两跑全 0，1329 例全绿，`tasks.md` 零改动，组件文件 md5 与前轮基线同值。**无实质缺陷，判 APPROVED**；S1–S4 与 §二两条漏项建议随 7.2 / 9.1 一并收口。
