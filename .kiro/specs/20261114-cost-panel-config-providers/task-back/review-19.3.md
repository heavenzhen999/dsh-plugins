---
VERDICT: APPROVED
TASK: 19.3 删除凭据弹层、文案键与设计台凭据屏
RC: 0
EVIDENCE: task-back/review-19.3.md（本轮四门禁 /tmp/review-19.3-{test,tc,fmt,lint}.log、逐文件比对 /tmp/r193c3-{grep,orphan}.log、变异 /tmp/r193c3-mut{A,B,C}.log、还原复核 /tmp/review-19.3-final-{test,fmt}.log）
---

## 复审判定

**判定：APPROVED。** 前两轮的两条 Important 均已按判据闭合：`settingsCredential*` 整组五键（KEY / zh / en 三侧）连同其分组注释全删，无悬空引用、无本票新造成的死键；第 4 处边界连带已在 `tasks.md:417` 登记（计数词已同步为「4 处」）。追加裁决的 `i18n/index.ts:92` 已就地改写为平实描述且不再指代任何已删实体。`-25` 例账目经独立复算与正反两次变异精确闭合。四道门禁全绿。仅余三条 Suggestion/FYI，不构成接受阻塞。

### 一、前两轮两条 Important 的闭合核验

**① `settingsCredential*` 五键真删净、三侧一致、零悬空引用 —— PASS。**

逐键对比 HEADS（`git show HEAD:…index.ts`）与工作区文件，脚本统计三处集合：

| 侧 | HEAD | 现在 | 差 |
| --- | --- | --- | --- |
| `KEY` 常量取值 | 80 | **68** | −12 |
| `zh` 键 | 80 | **68** | −12 |
| `en` 键 | 80 | **68** | −12 |

删除的 12 键逐名列出（脚本输出，非目测）：`settingsCredentialTitle/Ref/Configured/Missing/Source`（5）、`instanceCredentials`、`instanceCredentialMissing`、`instanceCredentialKey`、`instanceCredentialHint`、`instanceCredentialSave`、`instanceCredentialReadonlyHint`（6）、`instanceClose`（1）。**三侧删除集合逐键相同（对称性实测 `true`），新增键 0 个，`KEY` 无单侧残留。**

消费者侧闭合：把 HEAD 版 `credential-dialog.tsx` 消费的 6 个 `KEY.*` 逐一回查工作区，**六个键的当前产品消费者全为 0、在 KEY 常量里也全为 0**，即「被删组件的消费面」与「被删键集合」完全对齐，无一个键漏删、也无一个键留着空指针。

残留 grep：`grep -rn 'settingsCredential\|instanceClose\|credential-dialog' packages/dsh-cost-panel/src packages/dsh-cost-panel/tests` → **RC=1，0 行**（`/tmp/r193c3-grep.log` 行数 0）。全仓 `settingsCredential(Configured|Title|Ref|Missing|Source)` 在 `packages/**` 的 `src`/`tests` 零命中；仅剩 `历史计划归档`（历史计划）与 `packages/dsh-cost-panel/lib/**`（构建产物，`.gitignore:2` 已忽略、`git ls-files` 跟踪数为 0，属陈旧生成物，不构成仓库残留）。

**② 第 4 处边界连带登记 —— PASS。** `tasks.md:417` 列举 4 项齐全，且上轮 Suggestion 5 的计数词不一致已修正（「删除面连带 3 处」→「删除面连带 **4** 处」）。

### 二、机械检查（自跑实测，非采信回执）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| 回归安全 | PASS | `pnpm -C packages/dsh-cost-panel test` **RC=0**，60 文件 / **1376 例**（`/tmp/review-19.3-test.log`） |
| typecheck | PASS | `pnpm -r typecheck` **RC=0**，`grep -c 'error TS'` = **0** |
| 格式 | PASS | `pnpm fmt:check` **RC=0**，615 文件（`All matched files use the correct format.`） |
| lint | PASS | `pnpm lint`（`oxlint --deny-warnings packages scripts`）**RC=0** |
| 残留 grep | CLEAN | 上条命令 **RC=1 / 0 行** |
| 占位标记 | CLEAN | `git diff` 新增行对 `TBD\|TODO\|FIXME\|HACK\|XXX` 零命中 |
| 密钥形态 | CLEAN | 新增行对 `sk-…` / `api_key=` 类字面量零命中 |
| 边界 | WITHIN | 13 项改动全在 `_Boundary` + 4 项 override 内（见四·4） |
| 键集三侧闭合 | PASS | KEY / zh / en 均 68，`satisfies Record<CostPanelKey, string>` 编译期闭合 |
| RED 判别力 | VERIFIED | 删除型任务，以正反变异替代（见三） |

### 三、`-25` 例账目闭合（独立复算 + 双向变异）

**逐文件比对**（基线用上轮收尾全量日志 `/tmp/r193c3-restore.log` = 1401，与本轮 1376 比对）：60 文件清单完全一致，**唯一变化的文件是 `tests/client/i18n/locales.spec.ts`：394 → 369（−25）**，其余 59 文件逐个用例数相等。无一处误删、无一个文件被静默跳过。

`-25` 的分解与键集断言的展开面精确吻合：该键**不在** `INSTANCE_KEYS`、**不在** `L2_ALLOWLIST`（现 5 项），故 `instances-locales.spec.ts` 的 D1/D2/D3 逐键用例数不变（实测 29 例未变）；只剩 `locales.spec.ts` 对 `Object.keys(zh)` 的逐键展开 —— L2 两例（`en !== zh`、无 CJK）+ L3 一例（占位符集合）+ L4 两例（zh 非空、en 非空）= **每键 5 例 × 5 键 = 25**。

**正向复算（变异 C）**：把五键按原值原位置回填三侧 → `vitest run` 得 **60 文件 / 1401 例，RC=0**（`/tmp/r193c3-mutC.log`）。`1376 + 25 = 1401` 与上轮基线逐一相等，**账目双向闭合，非同量巧合**。变异后已还原，还原文件 `sha256` 与变异前逐字相同（`621e9def…`），还原后复跑 **RC=0 / 1376 例**。

**键集守卫仍能因多键/缺键而红（最小变异，均还原）**：

| 变异 | 结果 | 说明 |
| --- | --- | --- |
| A：删 `zh[KEY.instanceName]` 单条 | **RC=1，7 例红**（`i18n` 目录 386 passed / 7 failed），含 `D1 两侧键集合相等`、`D2 KEY 与字典互为覆盖`、`L1 键集完全相同`、`两段键数相等`、`zh[instanceName] 逐字出现在设计台` | 缺键必红 |
| B：在 zh 加一个多余键（不补 KEY/en） | **typecheck RC=2，1 条 `error TS2353`**（`'zzzExtraKey' does not exist in type Record<CostPanelKey, string>`） | 多键在编译期即红 |

判定力未因本轮删键而放宽。

### 四、本轮五项核查逐项

**1. 五键真删净 / 三侧一致 / 无悬空引用 —— 达成。** 见一·①。

**2. `-25` 账目闭合、无死键、键集断言仍具判别力 —— 达成。** 见三。另做**同类死键全量扫描**（HEAD 与工作区同法跑，避免上轮漏判重演）：对全部 68 个键在 `src/**`（排除 `i18n/`）检索 `KEY.<k>` 与字面量形态，**本票新造成的孤儿键 = 0**；`HEAD 22 个 → 现在 16 个`，销掉的 6 个正是本票删除的 `settingsCredential{Missing,Ref,Source,Title}` 与 `instanceCredential{Hint,Save}`，剩余 16 个均为 HEAD 即已存在的历史无消费键（如 `cardTierPeak`、`settingsWarnThreshold`，由继承的既有测试以字面量/表驱动方式消费），不属本票责任。

**3. `i18n/index.ts:92` 改写在语义上平实、无已删实体指代 —— 达成。**
`// —— 实例（设置卡实例列表、新增弹窗、详情、额度条空态）——`。四处列举都是**当前仍存在**的载体（设置卡实例列表、新增弹窗、详情弹层、额度条空态），沿革前缀「实例化改造：」已按裁决去掉，且「凭据弹层」不再出现。对同文件另两处实例分组（`:203` 的中文「实例（实例化改造）」、`:295` 的 `Instances (instance model)`）复核：均不含凭据指代，无需改动。边界内 `src/**` 对「凭据弹层」的其余提及（`config-provider-card.tsx:12`、`cost-panel-settings-card.tsx:19`）都是「卡内**没有**凭据入口 / 不持有凭据弹层开关」的否定式结构断言注释，指代对象是被否定的能力而非被删组件，语义正确，不作要求。

**4. 边界遵守 —— WITHIN，无第 5 处溢出。**
`git status --porcelain -uall` 非新增改动 **13 项**，逐项落点：`design/cost-panel-sidebar/credential.html`（删，边界内）、`design/cost-panel-sidebar/settings.html`（边界内）、`src/client/i18n/index.ts`（边界内）、`src/client/components/settings/credential-dialog.{tsx,module.css}`（删，边界内）、`tests/client/components/settings/{credential-dialog.spec.tsx(删),settings.spec.tsx}`（`tests/client/settings` 边界内）、`tests/client/i18n/{locales,instances-locales}.spec.ts`（`tests/client/i18n` 边界内）、`tasks.md`（控制者台账，非实现者改动），其余 4 项落在 override 枚举内：`tests/client/components/panels/sidebar-strip-panel.spec.tsx`、`src/client/components/panels/instance-dialog.module.css`、`tests/client/components/settings/config-provider-card.spec.tsx`、`tests/client/i18n/locales.spec.ts`。
**`panels/**` 除已登记的 `instance-dialog.module.css` 注释外零改动；`behaviors/**` 零改动；`client/settings` 其它组件（`cost-panel-settings-card.tsx`、`config-provider-card.tsx`、`add-provider-dialog.*`、`settings-model.ts`、`readout.ts`）零改动** —— 逐条以 `git status` 清单核对，非抽样。
连带改动的语义复核：`instance-dialog.module.css:28-30` 改写后的取值与 `.overlay` 真实规则逐项相符（`background: color-mix(in srgb, var(--dcp-text) 32%, transparent)`、`z-index: 40`，见同文件 `:53-54`），非凭空描述；`sidebar-strip-panel.spec.tsx` 的 D4 对照物改指 `add-provider-dialog.module.css`，两处 `.overlay` 的 `background` 与 `z-index` 实测逐字相同，断言口径（同包弹层遮罩共用 z-index 且 < 1000）不变，用例仍具判别力。

**5. 四道门禁 —— 全 0。** 见二。

### 五、Findings

**1. [Suggestion] 迁入的 E1 用 document 级选择器，其中两条过宽，存在误红风险。**
`settings.spec.tsx:1528` 的 `CREDENTIAL_FACE_SELECTOR` 含 `[aria-haspopup="dialog"]` 与 `[class*="cred"]`，而 `expectNoCredentialFace()` 对 `document` 求值。设置卡的「新增实例」行（`[data-instance-add]`）语义上就是「打开弹窗」的控件：一旦按可访问性常规给它补上 `aria-haspopup="dialog"`，E1 会在与本票无关的改动下变红；`[class*="cred"]` 在 CSS Modules 哈希类名上是子串匹配，同属偶发误命中面。建议把枚举收窄到 `[data-instance]` 容器内求值，或去掉 `[aria-haspopup]` 这一条改由「实例卡内不存在开层触发点」表达。

**2. [Suggestion] E2 的「点遍所有按钮」遍历含破坏性控件。**
`settings.spec.tsx:1579` 遍历 `[data-instance] button` 逐次点击并断言无 dialog，`records` 只记录 `UpdateRecord`，未拦 `removeInstance` —— 删除按钮也在遍历面内。当前 fake 的 `removeInstance` 是 `vi.fn()` 故不抛，但该写法把「不该点的控件」一并点了，后续若给删除加确认流程会连带影响本用例。建议遍历前排除删除按钮，或改为对「无开层触发点」的结构断言。

**3. [FYI] 回执「两份 `CREDENTIAL_FACE_SELECTOR` 的重复随之收敛为一份」与实测不符。**
常量现仍存在两份：`config-provider-card.spec.tsx:614`（组件级 C14）与 `settings.spec.tsx:1528`（设置卡级 E1/E2）。层级不同、断言的渲染面不同，保留两份有理由，但回执表述应更正为「迁入后仍是两份、互不共享」，以免下游按「只有一份」核账。

**4. [FYI] 20.3 收口时的跨边界提醒：陈旧「凭据」表述在 i18n 边界内也有一份。**
`zh[KEY.description]`（`'每个实例对应一份订阅，凭据与阈值各存一份。…'`）与设计台 `settings.html:94` 是同一句文案的两个落点。裁决已把 `settings.html:94` / `add-instance.html:92` 归 20.3，但 20.3 的边界未必覆盖 `client/i18n` —— 若只改 HTML 会立刻触发 `instances-locales.spec.ts` 的设计台逐字对账（该用例对 `description` 走 D3 的 haystack 包含断言），两处须同批改。

**5. [FYI] 「那两个键」按**键**判定已达成，字面值仍有一处同值不同键。**
`zh[KEY.panelNoCredentials]` 的值同为「未配置凭据」，但其语义是余额条空态、消费者 `src/client/behaviors/instance-quota.ts:103` 健在，不属本票删除对象。票面判据是「键」而非「值」，故不构成缺口；仅提示 20.3 的文案收口若按字面值检索会命中它，勿误删。

### 六、判定依据摘要

已确认合格：`settingsCredential*` 五键三侧全删、删集与已删组件的消费面逐一对齐、边界内零悬空引用、本票新造成孤儿键为 0；`-25` 例经「逐文件比对 + 恢复式变异回到 1401 精确相等」双向闭合，键集守卫对缺键（7 例红）与多键（TS2353）均保持判别力，变异全部还原且 `sha256` 逐字一致；`i18n/index.ts:92` 改写平实、无已删实体指代；13 项改动全在边界与 override 内，`behaviors/**` 与 `client/settings` 其它组件零改动，两处连带改写的描述与实际 CSS 规则逐项相符；四道门禁 RC 全 0。三条 Suggestion/FYI 均为测试健壮性与台账表述层面，不改变可观察完成判据，不构成接受阻塞。
