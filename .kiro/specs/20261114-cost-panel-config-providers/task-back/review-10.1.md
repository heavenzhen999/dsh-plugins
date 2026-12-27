---
- STATUS: CHANGES_REQUESTED
- VERDICT: CHANGES_REQUESTED
- TASK: 10.1 三面一致性
- RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0 STD=0
- EVIDENCE: task-back/review-10.1.log
---

## 结论摘要

三面链路**确实无重算**（窗口判据单一、host 零改动、收敛口径与 HEAD 既有降级行为一致），四条收敛理由逐条属实；唯一阻断项是**用例 C2 的「设置卡不染色」两条断言恒真**——设置卡真的给该格加档位类并按暖色绘制时，C2 仍 7/7 全绿（M6 实测），而回执 `impl-10.1.md:50/:67` 与 `docs/limits/cost-panel.md` 都声称这条口径已被断言钉住。除该条外无实质缺陷。

目录：`## 1 必查清单`（1-1…1-5）· `## 2 收敛是否正当` · `## 3 两条待裁决` · `## 4 变异实验` · `## 5 还原证明` · `## 6 门禁与机械检查` · `## 7 严重级别发现`

## 1 必查清单

### 1-1 「失败原因三面逐字相同」被收敛是否正当

| 收敛的四条理由 | 我的实测判据 | 判定 |
| --- | --- | --- |
| ① 设计稿把该列无数据定成 `—`、`.thr dd` 无档位槽位 | `design/cost-panel-sidebar/settings.html:53` 全行只有 `color:var(--text)`（无暖/危色）；`:141` 同屏 `<dd>18%</dd><span class="lim">≥ 20%</span>`——18% 低于 20% 仍按正文色画；`:172` 第四张未配置凭据卡写 `<dd>—</dd>`。三处行号逐条核对**准确** | 属实 |
| ② 该列是 `repeat(3,1fr)` 三窄格，塞整句会重复三遍并折行 | `settings.html:50` `.thr{grid-template-columns:repeat(3,1fr)}`、`:51` `.thr div{display:flex;align-items:baseline;gap:6px}`；实现侧 `cost-panel-settings-card.module.css:461-491` 同构 | 属实 |
| ③ `loading`/`disabled` 本无原因，只在失败档改形态会让三档规则分裂 | `instance-quota.ts:98-103` 的 `REASON_KEY` 只列 `no-credentials`/`unsupported`/`unauthorized`/`error` 四档，`loading`/`disabled` 确无原因 | 属实 |
| ④ 需求 7.3 原文是「沿用既有降级口径」，既有口径就是 `—` | `git show HEAD:.../instance-quota.ts` 的 `readoutCellText` 前置门即 `quota.status !== 'ok' → dash`；同命令取 HEAD 的 `stripReadoutOf`：非 `ok` 且保留窗口位时**只出破折号、不写原因**——两处既有口径都被本票原样保留（唯一行为差异是条面现在把 `NaN` 也判为无读数） | 属实 |

**结论：收敛在实质上不违反 6.2 / 7.1–7.3。** 三面对「有没有数」的结论同值、都不落地伪造数值、都沿用 HEAD 既有降级形态；差异只是「原因文案的落点」从三处缩到两处，而设置卡从来就没有原因位。**不给 Blocker。**

但票面 `tasks.md:221` 的可观察完成仍写「失败原因在三个渲染点上逐字相同」，实现侧把它收窄后只登记在 `docs/limits/cost-panel.md` 与本回执——见 Suggestion 4。

### 1-2 三面链路是否真的无重算

| 判据 | 实测 | 判定 |
| --- | --- | --- |
| (a) 三面是否还有自判 `status === 'ok'` / 自算百分比 / 自做「已用→剩余」/ 自判档位 | `rg` 全包 src：client 内 `status === 'ok'` 只剩 `instance-strip-card.tsx:250`（整条读数形态的二分，不是逐格判据）与 `instance-quota.ts:218`/`:242`（唯一判据内部 + 余额支）；`percentUsed` 在 client 零命中（只在注释）；`100 -`/`100 *` 类算式零命中；详情面 `formatPercent` 仅用于**阈值行**（`instance-dialog.tsx:102`），不碰额度百分比；设置卡无任何阈值比较（`rg 'tone\|warn\|danger' config-provider-card.tsx` 只命中凭据态 `data-dot-state` ok/idle） | 无重算 |
| (b) `usableWindowsOf` 三面共用 | 设置卡：`readoutCellText:244`；条：`stripReadoutOf:238`；详情：同一个 `stripReadoutOf`（`instance-dialog.tsx:58/:189`）。**M7**（让设置卡绕过判据、直接读 `quota.windows`）→ C3b 红 1 failed，证明设置卡这一面确实被该判据约束，不是只有两面用 | 属实 |
| (c) 是否还有「同一事实两套写法」残留 | 窗口路已单一：原 `cellOf(window, usable:boolean)` 的正反两套分支在 diff 中被删除。**余额/金额路的 `ok` 门仍分两处写**：`instance-quota.ts:241-242`（`quota === undefined \|\| quota.status !== 'ok'`）与 `instance-strip-card.tsx:250-253`（`if (quota.status === 'ok')` 内才出 amount）。两处今日行为一致（都出破折号），故不构成缺陷 | 见 Suggestion 1 |
| host 侧零改动 | `git diff -- src/behaviors/ src/routes/ src/shared/` **空输出**；`git diff --stat` 只有 4 文件 / +91 −18 | 未越界 |

### 1-3 「逐字相同」的断言是否真有判别力

| 用例 | 比较形态 | 复现结果 |
| --- | --- | --- |
| C1 | **三处互比**（`expect(strip).toEqual(settings)`、`expect(dialog).toEqual(settings)`，spec:442-443）+ 一条字面锚（:445） | 基绿；M3/M7 不命中它（`ok` 态无变化） |
| C3 / C3b / C4a / C4b | 互比 + 字面锚（:485、:533-534、:566、:588-589） | M3 → **C3b 红**（1 failed，`expected {rolling:'72%'…} to deeply equal {rolling:'—'…}`）；M7 → **C3b 红**；M8 → **C3/C4a/C4b 红**（3 failed，`expected '余额获取失败' to be '—'`） |
| C5 | 三面 DOM 条目集合 + 读数同值 | M4 → **C5 红**（1 failed，`expected ['inst-a'] to deeply equal ['inst-a','inst-1']`） |
| C2 | 条/详情两面 `data-dot-state` 互等 + 两面 `<b>` 的 `tone\|类名` 互等 + 设置卡两条 `not.toContain` | M5 → **C2 红**（1 failed，`{…(3)} to deeply equal {…(3)}`）；但 **M6（设置卡真着色）→ 7/7 全绿** |

**阻断项**：`spec:464-465` 的 `expect(cell.className).not.toContain(stripCss.hot / stripCss.out)` 恒真。该格类名出自 `cost-panel-settings-card.module.css`（`config-provider-card.tsx:66` 只 import 本模块，`:410` 挂 `css.thrValue`），CSS module 类名按文件哈希，跨模块永不相等——M6 生效期间的探针实测：`cell.className = "_thrValue_f4346a _hot_f4346a"`，`stripCss.hot = "_hot_8114e2"`。即设置卡该格已挂 `hot` 类并被 `#b45309` 绘制，C2 仍全绿。

### 1-4 新增/删除后三面同步

C5（spec:602-656）用真 `POST /instances` / `DELETE /instances/:id` + **一次显式 `store.refreshNow()`**，断言三面 DOM 条目集合 1→2→1、存活实例三面读数逐字相同；M4 证明它能抓「详情钉住挂载时数组」。删除后的自动重读确未在本票：`cost-panel-settings-card.tsx:274-287` 的注释显式声明「删除失败提示、空态回归与三面同步归 10.3」，与回执一致。票面要求的是「触发一次刷新后同步」，显式 `refreshNow()` 足以证明 → **通过**（裁决见 §3②）。

### 1-5 单实例失败不出现「一处成功一处失败」

C4a（失败实例占首位 `inst-a` + 正常 `inst-b`，`data-instance-count=2`，条目集合两面各 2 条）与 C4b（正常实例占首位）互补覆盖；断言失败面在设置卡恒 `—`、条原因 = 详情原因，正常面三面同值。M8 使这两条同时红，证明它们不靠「三面同错」通过。

## 2 收敛是否正当

**正当，不给 Blocker。** 理由不是「措辞吻合」，而是三条实质：①三面对「有没有数」的结论同值且都来自同一个 `usableWindowsOf`；②三面都绝不落地伪造数值（非 `ok` 一律不写数字，M3/M7 证明这条被断言咬住）；③失败原因的展示沿用的是 HEAD 既有形态（设置卡 `—`、条/详情在有保留窗口位时同样只出破折号），本票没有放宽也没有收紧 7.3 的既有口径。设置卡「不显示原因」这个用户可见差异，`docs/limits/cost-panel.md` 新增条已写清（「**差异只在失败原因的落点**：额度条与详情写字典原因文案……设置卡当前值列写设计稿的无数据口径 `—`」），出处与「不修的理由」俱在。

## 3 两条待裁决

**① 设置卡该列是否加档位色 —— 同意实现者：不加。** 设计稿该列只有 `color:var(--text)`（`settings.html:53`），同屏 `18%` 低于 `≥ 20%` 仍正文色（`:141`），第四张卡无数据即 `<dd>—</dd>`（`:172`）；设置卡的头 `dot` 只表达凭据态（`config-provider-card.tsx:299-301`，`data-dot-state` 恒 `ok`/`idle`），不承担额度档位。加色 = 设计稿变更 + `docs/standards` 口径增补，且要同批改写 C2，不属本票实现面。**附带条件**：裁决①若将来落地，当前 C2 抓不住它（见 Important）——修复该条后这条裁决才有测试兜底。

**② 删除后自动重读归 10.3、C5 用显式 `refreshNow()` 验同步 —— 可接受。** 票面原文是「新增与删除各触发**一次刷新**后，三处同步反映变化」，量的是刷新后的三面一致性，不是「删除动作自身自动触发重读」；后者属 10.3（承接点已在 `cost-panel-settings-card.tsx:274-287` 的注释与 `tasks.md:230-235` 的 10.3 票面写明）。

## 4 变异实验

全部只跑 `tests/client/three-face-consistency.spec.tsx --maxWorkers=1`；每条均 `cp` 备份 / `cp` 还原 / `cmp` 逐字节核验，未用 `git checkout|restore|stash|reset`。

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 / 类型 |
| --- | --- | --- | --- | --- |
| M3（仅条面把保留旧值当本轮读数） | `panels/instance-strip-card.tsx:238` | `const usable = usableWindowsOf(quota)` → `const usable = (quota.windows ?? []).filter((w) => typeof w.remainingPercent === 'number')` | C3b | 1 failed（6 passed）/ `AssertionError: expected { rolling:'72%', … } to deeply equal { rolling:'—', … }` |
| M5（详情自算档位） | `panels/instance-dialog.tsx:141` | `{toneClassOf(cell.tone)}` → `{toneClassOf('normal')}` | C2 | 1 failed / `AssertionError: expected { …(3) } to deeply equal { …(3) }` |
| M4（详情钉住挂载时数组 = 反向自证） | `panels/instance-dialog.tsx:52 / :266` | `import { Fragment, useEffect }` → 加 `useState`；`const ordered = instances.map(...)` → `const [pinnedInstances] = useState(instances)` + `pinnedInstances.map(...)` | C5 | 1 failed / `AssertionError: expected [ 'inst-a' ] to deeply equal [ 'inst-a', 'inst-1' ]` |
| M7（设置卡一面绕过统一判据） | `behaviors/instance-quota.ts:244` | `const window = usableWindowsOf(quota).find(...)` → `const window = (quota?.windows ?? []).find(...)` | C3b | 1 failed / `AssertionError: expected { rolling:'—', … } to deeply equal { rolling:'72%', … }` |
| M8（详情原因退化成破折号兜底 = 两面分叉） | `panels/instance-dialog.tsx:195` | `const reason = readout.reason ?? t(KEY.panelUnavailable)` → `const reason = t(KEY.panelUnavailable)` | C3 / C4a / C4b | 3 failed / 全 `AssertionError`（`expected '余额获取失败' to be '—'`） |
| **M6（设置卡该格真着色）** | `settings/config-provider-card.tsx:410` + `settings/cost-panel-settings-card.module.css` 追加 `.thrValue.hot{color:#b45309}` | `className={css.thrValue}` → `` className={`${css.thrValue} ${css.hot}`} `` | **无（7/7 全绿）** | 0 failed / RC=0 → **判别力为零** |

各日志 `grep -c 'PARSE_ERROR\|SyntaxError\|TypeError'` 均为 **0**，无语法无效的假红。M6 之后另加一次只改断言的探针（`spec` 内 `console.log('PROBE_CLASS', …)`）取到 `cell.className = "_thrValue_f4346a _hot_f4346a"`、`stripCss.hot = "_hot_8114e2"`，探针文件已还原。

（过程瑕疵记录：M4 首轮还原因前一步 `cd` 使相对路径失效而未生效，导致首轮 M6 被 M4 污染（红的是 C5）；补做 `cmp` 后重跑得干净结果 7/7，上表采信干净结果。）

## 5 还原证明

```
CMP_OK quota.ts.bak / strip.tsx.bak / dialog.tsx.bak / dialog2.tsx.bak /
       card.tsx.bak / settingscard.module.css.bak / spec.tsx.bak
M3_RESTORE_CMP_OK  M4_RESTORE_CMP_OK  M5_RESTORE_CMP_OK  M7_RESTORE_CMP_OK  M8_RESTORE_CMP_OK
```

还原后 `git status --porcelain -uall` 与派发前逐字一致（4 改 + 2 增），`git diff --stat` = `4 files changed, 91 insertions(+), 18 deletions(-)`；`tasks.md` 未被改动。

## 6 门禁与机械检查

| 门禁 | RC |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 |
| `pnpm -C packages/dsh-cost-panel test`（54 文件 / 1332 例） | 0 |
| `pnpm -C packages/dsh-cost-panel build` | 0 |
| `pnpm lint` | 0 |
| `pnpm fmt:check` | 0 |
| `pnpm check:repo` | 0 |
| `pnpm check:standards` | 0 |

变异前一轮同七项亦全 0（两轮独立各跑一次全包）。机械项：`as never` 无（`index.ts:110` 唯一命中是注释「不用 `as never`」）；未新增样式文件（R-1-CL-I18N-4 无新面）；未新增 `src/client` 子目录（R-2-CM-PKG-3 无新面）；diff 内无字面色值（hex/rgb 零命中）；新用例文案全取 `zh[KEY.*]`（`DASH`/`FAILED`/`CURRENCY_CNY`）；无新增 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`；`tasks.md` 勾选未改。

## 7 严重级别发现

1. **Important（阻断）— C2「设置卡不染色」两条断言恒真，回执据此的结论不实。** `three-face-consistency.spec.tsx:464-465` 拿 `stripCss.hot`/`stripCss.out`（额度条模块的哈希类名）去判设置卡格的 `className`，跨模块永不相等：M6 让设置卡该格真实挂上 `hot` 类并按 `#b45309` 绘制，C2 仍 7/7 全绿。因此 `impl-10.1.md:50`「设置卡三格恒 `—` 且带 `hot`/`out` 类名即红」与 `:67`「设置卡若被染色，`not.toContain` 翻面——钉的是判断 1 的落点口径」两句与事实不符，`docs/limits/cost-panel.md` 新条目所依赖的「已被 C2 钉住」也不成立。**整改**：改成拿设置卡自身模块的类名集合断言（`expect([...settingsCellOf(...).classList]).toEqual([settingsCss.thrValue])`），或对 `toneOfWindow`/`toneClassOf` 做 spy 断言设置卡面 0 次调用；改完必须用 M6 复验（应 1 failed）并同步修正回执与 `docs/limits` 里「钉住」的表述。
2. **Suggestion — 余额/金额路的 `ok` 门仍是两处写法。** `instance-quota.ts:241-242` 与 `instance-strip-card.tsx:250-253` 各自比一次 `status`/是否出 `amount`，`usableWindowsOf` 只覆盖窗口路，故回执「`readoutCellText` 不再自己比 `status !== 'ok'`」对窗口成立、对余额不成立。今日两处行为一致（都出破折号），不构成缺陷；建议后续把余额支也收敛成 `usableAmountOf(quota)` 一类单点，或在模块注释里声明「余额路仍是两处」以免后人误信已收敛。
3. **Suggestion — 缺「余额类实例取数失败」的用例。** C3/C3b/C4a/C4b 的失败实例均为订阅窗口类（`kind: 'opencode-go'`），C5 的金额类实例（`deepseek`）只覆盖成功态。故「金额通道失败时设置卡 `—`、条/详情出原因」这条落点未被钉住（代码路径正确，仅无断言）。
4. **Suggestion — 收敛的落点应在 tasks.md 侧显式登记。** `tasks.md:221` 的可观察完成仍写「失败原因在三个渲染点上逐字相同」，与实现口径（两处）不同；目前该收窄只写在 `docs/limits/cost-panel.md` 与本回执。建议控制器在 `tasks.md` 10.1 的可观察完成处注明收敛（评审者不改 `tasks.md`，仅提出）。
