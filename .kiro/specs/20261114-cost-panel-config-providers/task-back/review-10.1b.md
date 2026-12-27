---
- STATUS: APPROVED
- VERDICT: APPROVED
- TASK: 10.1 三面一致性（整改复评）
- RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0 STD=0
- EVIDENCE: task-back/review-10.1b.log
---

## 结论摘要

前轮唯一的 Important 阻断（C2 两条跨模块 `not.toContain` 恒真）**已消除**：M6 逐字复现后 C2 转红（`expected [ '_thrValue_f4346a', '_hot_f4346a' ] to deeply equal [ '_thrValue_f4346a' ]`，1 failed），M10 得 C2+C2b 双红，另三条通道（属性 / 内联样式 / 条侧类名）各自单点实测均能红。Blocker-2 的两处不实陈述已就地改写，边界披露对「改 `.thrValue` 规则自身」一条**准确**，但括号里的枚举（「不加类…不写内联样式」）不成立：M14 给祖先格 `[data-thr-cell]` 加档位类 + 后代规则，9/9 全绿——属未披露盲区，非阻断。Suggestion-1/2 均落地且被 M9 咬住。七项门禁两轮全 0（54 文件 / 1334 例）。**放行。**

## 1 Blocker-1 · 恒真断言

| 复核项 | 实测判据 | 判定 |
| --- | --- | --- |
| (a) M6 复现 | `config-provider-card.tsx:410` `<dd className={css.thrValue}>` → `${css.thrValue} ${css.hot}` + CSS `.thrValue.hot{color:#b45309}`：**RC=1 / Tests 1 failed \| 8 passed**，`AssertionError: expected [ '_thrValue_f4346a', '_hot_f4346a' ] to deeply equal [ '_thrValue_f4346a' ]`；失败点 `:508` | 转红 ✓（与 fix-10.1.md:89 逐字一致） |
| (a) 根因 | 设置卡模块哈希 `f4346a`、额度条模块 `8114e2`（M13 探针取到 `_quotaValue_8114e2`；M14 的 CSS 追加未影响哈希）；旧 `not.toContain(stripCss.hot)` 拿 `_hot_8114e2` 比 `_hot_f4346a`，跨域永不命中 | 前轮判定成立 |
| (c) C2b 独立性 | M10（设置卡 `import { toneClassOf }` + `${toneClassOf('hot')}`）：**2 failed**，`expected [ … ] to deeply equal [ '_thrValue_f4346a' ]`（C2）+ `expected "vi.fn()" to be called +0 times, but got 3 times`（C2b，3 = 三列各调一次） | spy 独立可判 ✓ |
| (c) 对照半条有效 | C2b 的「挂条开详情后 spy >0」使「0 次」不会被「函数根本没人调」冒充；`vi.mock` 只包 `toneClassOf` 一个导出（`importOriginal` 透出其余），9 例全绿说明三面渲染未受影响 | 成立 |
| (d) 属性通道 | M12（该格挂 `data-window-tone="warn"`）：C2 红，`AssertionError: expected true to be false` | 非恒真 ✓ |
| (d) 内联样式通道 | M11（该格 `style={{color:'#b45309'}}`）：C2 红，`expected 'color: rgb(180, 83, 9);' to be null` | 非恒真 ✓ |
| (d) 条侧类名通道 | M13（注入 `stripCss.quotaValue`，并临时关掉 `:508` 单量该行）：C2 红，`expected '_thrValue_f4346a _quotaValue_8114e2' not to contain '_quotaValue_8114e2'` | 非恒真，但见 F3 |

### (b) `expect([...cell.classList]).toEqual([settingsCss.thrValue])` 是否过刚

**判断：属可接受的规格固化，级别 Suggestion（不阻断，建议保留现状）。**

- 该格是单用途文本节点（`<dd>` 内只有一个文本子节点，无子元素），「恰好一个类」是当下真实的设计不变量，不是偶发热快照；
- 与「不含任何档位类」的否定式相比，正面枚举严格更强：否定式要枚举档位类名，而档位类名恰在**另一个 CSS module**（`hot`/`out` 哈希不同域）——那正是本轮要消灭的跨模块依赖，且将来新增第三档（如 `unknown`）时否定式静默放过；
- 误红代价可接受：将来合法加类时失败消息直接列出两个类名，是一次显式、低成本的规格确认；重命名 `.thrValue` 键时由 `settingsCss.thrValue` 自动跟随，不误红；
- 成本侧：本仓无存量 `classList` 精确断言先例（`rg "classList" packages/*/tests --glob '*.tsx' \| rg toEqual` 仅命中本文件），故这是一处新口径；建议在 `:502-506` 注释里再补半句「此格加类须同批改本条」。

## 2 Blocker-2 · 回执与文档陈述

| 对象 | 现状核对 | 判定 |
| --- | --- | --- |
| `impl-10.1.md:50` | 已改为如实陈述：C3 判三格 `—` 与两面原因逐字相等；C2 判「类名集合逐字等于它自己模块的单个值样式类」，并写明整改前两条拿的是额度条模块哈希类名、两模块不同域故恒真、M6 实测仍 7/7 全绿；C2b 为不依赖类名的结构断言 | 与实测一致 ✓ |
| `impl-10.1.md:67` | 判别力列：挂档位类 → C2 红（M6，1 failed）、复用 `toneClassOf` → C2+C2b 双红（M10，2 failed）；`impl-10.1.md:28` 用例清单已改成 9 例 | 与实测一致 ✓ |
| `docs/limits/cost-panel.md` 新条 | 写明判据落点、M6/M10 实测、《抓不到的边界》= 改 `.thrValue` 规则自身的 `color`（DOM 无类无属性变化） | 该条准确，另有 F1/F2 |
| 边界准确性 | 前一轮我实测的恒真形态正是「跨模块类名」，本轮已换成同模块类名集合 + 三条 DOM 通道，M6/M10/M11/M12 逐条咬住 | 准确 ✓ |

**未披露盲区（F2）**：M14（`config-provider-card.tsx:406` 祖先 `[data-thr-cell]` 挂 `css.hot` + `.thrCell.hot .thrValue{color:#b45309}`）实测 **RC=0 / 9 passed**。即「给祖先格加类并按后代规则染色」既不被类名集合断言（只看 `[data-thr-value]` 自身）也不被 `style` / `data-window-tone` 提交断言抓到，而边界段落的括号枚举「不加类…」会让人误以为已覆盖。

## 3 Suggestion-1 · 余额路 `ok` 门单点

`rg` 全包 `src`：client 侧余额/金额「能不能落地」的判据只有 `instance-quota.ts:161`（`usableAmountTextOf`）一处；`stripReadingOf:178` 用它产出投影，`readoutCellText:266` 的 `balance` 列用它，条/详情消费的是投影的 `amountText`（`instance-strip-card.tsx:251` 只在 `ok` 分支取用）。残留 `instance-strip-card.tsx:250 status === 'ok'` 与其 `:234 status === 'loading'` 均为渲染形态分派（读数行 / 原因行、`when` 标签），不参与「数值能不能落地」；**不是**又一个应收敛的重复判据。判定：**已收敛，属实**。

## 4 Suggestion-2 · C6

`three-face-consistency.spec.tsx:610-639`：fixture `status:'error'` + `remaining: 82.4` + `currency:'CNY'`（陈旧真值确实随读数进入 store），断言设置卡 `{balance: DASH}`、条原因 = 详情原因 = `FAILED`、两面 `[data-window]` 命中 0、档位两面 `idle`。**「有陈旧真值也不能当读数」这个关键点被直接钉住**：M9 摘掉金额门后 `expected { balance: '¥82.40' } to deeply equal { balance: '—' }`（1 failed），证明断言咬的正是它而非空转。

## 5 前轮成立项未被破坏

- 窗口路单点：M7′（设置卡 `readoutCellText` 绕 `usableWindowsOf`）→ C3b 红 `expected { rolling: '—', weekly: '—', …(1) } to deeply equal { rolling: '72%', weekly: '57%', …(1) }`；M3′（条面 `stripReadoutOf:238` 绕判据）→ C3b 红 `expected { rolling: '72%', … } to deeply equal { rolling: '—', … }`。两面都仍被同一个判据约束。
- host 侧零改动：`git diff -- src/behaviors/ src/routes/ src/shared/` 输出 0 行。
- 收敛口径与 `tasks.md:217-223`（控制器收窄版）一致：原因只在条/详情逐字相同，设置卡 `—`；勾选框未被实现者改动（`git diff` 中无 `- [x]` 行）。
- 取数单点：`instanceReadingOf` 是 `quotaOf` 的唯一实现（`index.ts:178-179`），用例 `mountStrip` 与生产共用同一函数。

## 6 变异实验

每条：语法有效（`grep -cE 'PARSE_ERROR|SyntaxError|TypeError'` 全 0）→ 失败均为 `AssertionError` → `cp` 还原 → `cmp` 逐字节核验。未用 `git checkout|restore|stash|reset`；M13 额外备份/还原了 spec 本体。

| # | 文件:行 | 原片段 → 改后片段 | 红掉用例 | 失败数 / 消息 |
| --- | --- | --- | --- | --- |
| **M6** | `settings/config-provider-card.tsx:410` + 设置卡 CSS | `<dd className={css.thrValue}>` → `` `${css.thrValue} ${css.hot}` ``；追加 `.thrValue.hot{color:#b45309}` | C2 | 1 failed / `expected [ '_thrValue_f4346a', '_hot_f4346a' ] to deeply equal [ '_thrValue_f4346a' ]` |
| **M10** | `:66` / `:410` | 加 `import { toneClassOf }`；className 追加 `toneClassOf('hot')` | C2 + C2b | 2 failed / `expected [ '_thrValue_f4346a', …(2) ]…`；`expected "vi.fn()" to be called +0 times, but got 3 times` |
| M11 | `:410` | 追加 `style={{ color: '#b45309' }}` | C2 | 1 failed / `expected 'color: rgb(180, 83, 9);' to be null` |
| M12 | `:410` | 追加 `data-window-tone="warn"` | C2 | 1 failed / `expected true to be false` |
| M13（探针） | `:66` / `:410` + spec `:508` | 注入 `stripCss.quotaValue`；临时注释掉类名集合断言 | C2 | 1 failed / `expected '_thrValue_f4346a _quotaValue_8114e2' not to contain '_quotaValue_8114e2'` |
| M14（盲区对照） | `:406` + 设置卡 CSS | 祖先格挂 `css.hot`；追加 `.thrCell.hot .thrValue{color:#b45309}` | 无 | **0 failed / 9 passed → 未覆盖** |
| M7′ | `behaviors/instance-quota.ts` `readoutCellText` | `usableWindowsOf(quota).find(...)` → `(quota?.windows ?? []).find(...)` | C3b | 1 failed / `expected { rolling: '—', weekly: '—', … } to deeply equal { rolling: '72%', … }` |
| M9 | `behaviors/instance-quota.ts:161` | 摘掉 `\|\| quota.status !== 'ok'` | C6 | 1 failed / `expected { balance: '¥82.40' } to deeply equal { balance: '—' }` |
| M3′ | `panels/instance-strip-card.tsx:238` | `usableWindowsOf(quota)` → `(quota.windows ?? []).filter((w) => typeof w.remainingPercent === 'number')` | C3b | 1 failed / `expected { rolling: '72%', weekly: '57%', … } to deeply equal { rolling: '—', … }` |

## 7 还原证明

```
M6.card_CMP_OK   M6.css_CMP_OK   M10.card_CMP_OK  M11.card_CMP_OK  M12.card_CMP_OK
M13.card_CMP_OK  M13.spec_CMP_OK  M7.card_CMP_OK   M9.quota_CMP_OK  M3.strip_CMP_OK
M14.card_CMP_OK  M14.css_CMP_OK
```

还原后 `git status --porcelain -uall` = 5 改（含控制器改的 `tasks.md`）+ 2 回执 + 1 新测试文件（本轮新增 `review-10.1b.md` / `.log` 之前的状态）；`git diff --stat` = `5 files changed, 119 insertions(+), 21 deletions(-)`，与整改前逐字一致。

## 8 门禁与机械检查

变异前、还原后两轮独立全包，七项 RC 全 0：

| 门禁 | 变异前 | 还原后 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 0 |
| `pnpm -C packages/dsh-cost-panel test`（54 文件 / 1334 例） | 0 | 0 |
| `pnpm -C packages/dsh-cost-panel build` | 0 | 0 |
| `pnpm lint` | 0 | 0 |
| `pnpm fmt:check` | 0 | 0 |
| `pnpm check:repo` | 0 | 0 |
| `pnpm check:standards` | 0 | 0 |

机械项：`as never` 0（`as unknown as` 3 处仅测试替身，与存量 spec 同形态，`R-1-CM-TYPE-2` 只禁 `as never`）；未新增样式文件（`R-1-CL-I18N-4` 无新面）、未新增 `src/client` 二级目录或 `src` 文件（`R-2-CM-PKG-3` 无新面）；diff 内字面色值 0 命中；新增用例无硬编码中文文案（断言全取 `zh[KEY.*]`，fixture 里的 `'个人'`/`'官方'` 是实例名数据）；无新增 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`；`tasks.md` 勾选未动；9 个用例。

## 9 严重级别发现

1. **Suggestion — `docs/limits/cost-panel.md` 该条的判据清单不准。** ①「由 C2 的**两条**结构断言……」实测 C2 内共 9 条 `expect`（类名集合 / `data-window-tone` ×2 / 内联样式 / 条侧类名 / 文本相等 + 档位两面），「两条」对不上；②该条尾部「用例：…（C1–C5）」已过期——文件现有 9 例（C1、C2、C2b、C3、C3b、C4a、C4b、C6、C5），同一条正文里 4 次点名 C2b 却把 C6 漏在枚举外。建议改成「C1–C6（含 C2b）」并去掉「两条」的计数。
2. **Suggestion — 边界披露的括号枚举不成立（未披露盲区）。** 该条写「把 `.thrValue` 自身规则的 `color` 改掉（**不加类**、不走取色函数、不写内联样式）不在判据面内」——实测 M14「祖先 `[data-thr-cell]` 加类 + `.thrCell.hot .thrValue{color}`」9/9 全绿，即「加了类却没被抓」。建议二选一：括号改为「`[data-thr-value]` 自身 DOM 的类与属性不变」，或加一行 `expect([...cell.parentElement.classList]).toEqual([settingsCss.thrCell])` 把父格类集合也钉住。
3. **FYI — C2:514 被 :508 完全包含，独立判别力为零。** `toneClassOf` 的 `TONE_CLASS.hot = `${css.quotaValue} ${css.hot}``，故 M10 的注入其实同时含条侧基类，但失败红在 `:508`（先执行），`:514` 从未被走到；M13 探针（关掉 `:508`）才让它出现。结论：该行不是恒真（注释所述「条侧基类恒在，挂上即被这条抓」属实），但在 `:508` 存在时不可能成为失败点，属冗余的保险断言——保留无害，不必按 Blocker 处理。
4. **FYI — `instance-quota.ts` 模块头「唯一残留的 `status` 比较」不准确。** `stripReadoutOf` 里除 `:250` 的「读数行 / 原因行」分派外，还有 `:234 status === 'loading'`（`when` 标签分派）。建议改为「残留的 `status` 比较都只在 `stripReadoutOf` 的渲染形态分派里（`:234` 标签 / `:250` 行形态）」。
