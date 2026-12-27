# 任务 4.4 整改回执（4.4b）· 文案与凭据面核对

- 任务：`tasks.md` 4.4 节（_Requirements: 11.1, 11.2, 11.3, 12.1, 12.2, 12.3_）
- 评审依据：`task-back/review-4.4.md`（G1 / G2 / G3 / G4；VERDICT: FAIL）
- 首轮回执：`task-back/impl-4.4.md` —— 保留首轮记录，正文不改；仅在其 `:59` 行末加一句更正标注
- 本轮改动面：三份 `tests/client/i18n/copy-audit.spec.ts` + 本回执 + 上述一句标注。未改 `src/**`、`scripts/**`、`docs/standards|limits/**`、`tasks.md`；未提交、未推送、未建分支
- 状态：完成（三包测试 / typecheck / `check-repo` / `lint` 全绿，见 §3.3）

## 1. 缺口（逐条复现，认下评审结论）

### G1 · 存量豁免把同文件的新站点一起放行（我复现成立）

**复现**：改实现前，在 `open-design-mcp-settings-card.tsx` 末尾追加第二条同形态拼句，实跑读数为
`拼句命中 2 条（存量 1 / 新增 0）`、`14 passed` —— 第二条确实存在但不报红。

**根因**：`isKnown` 的配对键是（文件、判据、`site.snippet.includes(known.match)`），`match` 取的是
`KEY.errorPrefix` 这一子串。同一文件里任何含该子串的拼句都被认作那条存量，于是存量登记的实际含义
变成「该文件该判据下不限条数」。

**连带**：`impl-4.4.md:59` 据此写「同文件出现第二条…都会红（变异 C 已证）」，与实测相反；变异 C 只证了
「另一个文件」这一支。

### G2 · 带插值的模板串对三条判据全不可见（我复现成立）

**复现**：改实现前，在成本面板组件里注入 `` const note = `共 ${1} 条` ``，实跑 `94/94（键 94 / 字面量 0）`、
`14 passed` —— 既不进分母，也不判 11.2，也不判 11.3。

**根因**：`scanSources` 只收 `isStringLiteralLike` 与 `JsxText`；带插值的 `TemplateExpression` 只进
`recordAssembly`，而 `assemblyRules` 在没有取词调用时早退返回空。模板里的中文字面段（head / middle /
tail）在两侧都没有入口。

**影响面**：`数量 / 量词 + 插值` 是中文文案最自然的写法，requirement 11.2 对它失明；现源码零命中，属潜在洞。

### G3 · 回执陈述与实测相反

`impl-4.4.md:59` 的「同文件第二条也会变红」如上不成立。本轮如实更正，并把咬住它的机械装置换成计数口径。

### G4 · 读数口径没写作用域

读数只覆盖 `src/client/**`，但首轮 spec 注释（原 `:58`）与回执（`impl-4.4.md:9`）的表述读起来像全包读数。
实证：`packages/dsh-cost-panel/src/shared/types.ts:92` 的 `'deepseek-account': 'DeepSeek 账号'` 经
`src/client/behaviors/channel-label.ts:23-24`（`CHANNEL_LABELS[id] ?? id`）上屏，消费点三处：
`src/client/components/settings/config-provider-card.tsx:220`（配置页）、`src/client/components/panels/instance-strip-card.tsx:169`、
`src/client/components/panels/instance-dialog.tsx:131`。该标签有可解释的豁免依据（需求 5.4 / 1.7 与
`instance-dialog.tsx:125` 注释「通道名不翻译」），但口径必须写清，不能靠读者默认。

## 2. 整改

三份 spec 是同一份审计器的三份副本（受「只改三包 `tests/client/**`」约束，无法提到共享包），本轮先用
成本面板版改完、再逐字生成另两份，`diff` 只剩 `@module` 行、`KNOWN_ASSEMBLIES` 块与三处读数。下文行号
给成本面板版；open-design 版自 `KNOWN_ASSEMBLIES` 起整体偏移 +14 行，session-notification 版行号相同。

### 2.1 11.3 存量判定改为计数口径（对应 G1）

- `KnownAssembly.match: string` → `expectedCount: number`（`:123-130`）：登记口径从「含有某段子串」改成
  「该『文件 + 判据』的期望出现次数」。open-design 的存量项登记 `expectedCount: 1`（OD 版 `:131-146`）。
- 新增 `judgeAssemblies(sites, knowns)`（`:385`）：按 `(file, rule)` 分组计数，
  - 实际 > 期望 → 该组整组进 `extra`（消息带 `actualCount` / `expectedCount` 与该组全部站点行号）；
  - 实际 < 期望 → 该组进 `short`（存量项在源码里消失 / 台账漂移）；
  - 期望表按组求和，登记多条同组条目也不改变语义。
- 11.3 用例（`:662`）改为断言 `extra` / `short` 双空，日志改为
  `拼句命中 N 条（存量期望 M / 新增 K）` —— 「存量」从此是**次数**，不是「有登记即可」。
- 结果：同文件出现第二条即 `actualCount 2 > expectedCount 1`，整组计入新增；别处出现同类拼句是
  「无登记的新组（期望 0）」；存量被修掉而未删登记行则由 `short` 顶红。三支都有常驻自证（§3.1）。

### 2.2 扫描面覆盖模板字面段，11.3 增第 4 条判据（对应 G2）

- `scanSources` 增 `recordText` 与 `TemplateExpression` 分支（`:461-477`）：把 head 与每个
  `templateSpans[i].literal` 的中文字面段逐段计入 `textSites`（行号取该段自身所在行）；
  `TaggedTemplateExpression` 的模板同为 `TemplateExpression`，由同一支覆盖；无插值的标签模板仍走
  `isStringLiteralLike`。字面段是**按段**计的（`` `共 ${n} 条` `` 的「共」「条」各一条），因此也进 11.1 分母。
- `assemblyRules` 增第 4 条 `literal-text-plus-value`（`:296-347`，规则在 `:347`）：模板 / `+` 拼接里出现含 CJK 的
  字面段，且同一句里还有取值表达式，即判「自拟中文与运行时取值拼成一句」；早退条件从「没有字典文案就
  返回」改成「既没有字典文案也没有 CJK 字面段才返回」，否则 `` `共 ${n} 条` `` 这类无取词调用的写法
  仍会被早退吞掉。
- 原有豁免未放宽：`sentence-glue` 仍只在有字典文案时判（口径不变）；占位符插值
  （`t(…).replace('{code}', …)` / `fmt(t(…), {…})`）的中文在取词侧、字面段里没有 CJK，故不命中；
  「字典词 + 纯分隔符 + 取值」的连接符只有空白 / `·` / `≥`，也不命中——两条例外各有一条常驻正例锁定。
- 11.2 侧：模板段的 CJK 段进 `textSites` 后自动进入 `unregistered` / `hardcodedDictionaryText` 判定，
  无需另设分支。

### 2.3 回执陈述更正（对应 G3）

- `impl-4.4.md:59` 仅在行末追加一句：`※ 已由 4.4b 更正：首轮的存量判定按（文件、判据、子串），同文件第二条不咬住。`
  其余内容（含变异 C 的记录）未动，首轮记录保持可追溯。
- 咬住同文件第二条的装置改为计数口径（§2.1）：判断依据从「代码里含 `KEY.errorPrefix` 子串」变成
  「该『文件 + 判据』的出现次数等于登记的 1 次」。

### 2.4 读数口径写清作用域（对应 G4）

- 三份 spec 头注释（成本面板版 `:1-34`）改为：**分母作用域 = 本包 `src/client/**`（跳过字典本体
  `src/client/i18n/`）**，分母 = 该面内取词键（去重）+ 该面内中文字面量（去重，含模板字面段）。
  排除项与理由一段写清：`src/shared/**` 的数据面字符串不在判面（通道展示名一类常量经 client 侧映射
  上屏，需求 5.4 已定「通道名不翻译」，按 `R-2-CL-CFG-18` 属运行时取值）；宿主下发的 chrome 文案、
  端点 / 命令 / 工具名 / 端口 / 路径 / 错误原文（含宿主侧下发的错误原文）同为运行时取值；纯符号不含 CJK。
  并明写「读数只对 `src/client/**` 成立，不是 `src/**` 的全量读数」。
- 新增机械核对用例（`:634`）把作用域钉住：`SOURCES` 非空、每条路径都以 `src/client/` 开头、
  路径集合里没有 `src/shared/`。11.2 的用例名同步改为「本包 client 源码自持文案全部来自字典」。
- 具体排除项的落点写在这里（不为了凑数并进分母）：成本面板 `src/shared/types.ts:92` 的
  `'DeepSeek 账号'` → `client/behaviors/channel-label.ts:23-24` → 三个消费点（见 §1-G4）；
  open-design 宿主侧 `src/routes/{detect,status,test}.ts` 共 14 处中文字面量（`writeRouteError(…)`
  与 `BODY_TOO_LARGE` 一类错误原文）与 `src/shared/paste.ts:121` 的解析失败说明，均按「错误原文」
  归运行时取值，不上配置页文案判面；session-notification 的 `src/routes|src/shared` 零中文。
- 因此三包读数仍然只报 `94/94`、`59/59`、`25/25`，但表述已带作用域；`src/shared/**` 的差额作为
  口径差记录在本节，不冒充已覆盖。

## 3. 自证

### 3.1 常驻自证（喂注入文本给同一套分析器，不依赖真实源码）

在三包同构的「判据自证」组新增 7 条，三包各 `21 passed`（原 14 条 + 7）：

| 用例（成本面板版行号） | 注入 | 断言（精确值） |
| --- | --- | --- |
| `:634` 扫描面口径 | 真实源码路径集合 | 全部以 `src/client/` 开头、无 `src/shared/` |
| `:736` 模板段漏登记 → 11.2 红 | `` `共 ${count} 条` `` | `unregistered.map(text)` 恰为 `['共','条']` |
| `:742` 模板段 + 取值 → 11.3 红 | 同上 | 命中规则含 `literal-text-plus-value` |
| `:747` 标签模板同样进扫描面 | `` tag`共 ${count} 条` `` | 字面段恰为 `['共','条']` |
| `:752` 存量：同文件多一条 | 同一字典前缀模板写两条 + 登记 `expectedCount: 1` | `extra` 的 `[actual, expected]` 恰为 `[[2, 1]]`、`extraSites` 2 条 |
| `:766` 存量：别处同类拼句 | 站点在 `other.tsx`、登记在 `fixture.tsx` | `extra.map(file)` 为 `['other.tsx']` |
| `:777` 存量：登记项消失 | 只有无中文的代码 + 登记 1 条 | `short.map(actual)` 为 `[0]` |

原有 14 条（分母 / 分子 / 句号 / 写死字典文案 / 三条判据正例 / 两条口径外正例）全部保留并仍绿。

### 3.2 变异自证（改真实源码 → 红 → 还原，md5 逐字核对）

| # | 改了什么（临时） | 红了哪条（原始消息） | 还原核对 |
| --- | --- | --- | --- |
| F · G1 同文件第二条 | `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx` 末尾追加 `` export const __auditExtra = (detail: string): string => `${translate(KEY.errorPrefix)}${detail}` `` | 11.3 一条：`AssertionError: 新增拼句（实际条数 > 登记次数）：[{"file":"src/client/components/settings/open-design-mcp-settings-card.tsx","rule":"dict-text-plus-text","expectedCount":1,"actualCount":2,"sites":[…line 203…, …line 361…]}]`；`Tests 1 failed | 20 passed (21)` | 改后 md5 `d52af1bc18963f6c8f7cde28823fbc07` → 还原后 `9c9a9348041cc0b04e2a0fd6b12698f8`（与改前逐字一致）；复跑 `21 passed`、日志 `拼句命中 1 条（存量期望 1 / 新增 0）` |
| G · G2 带插值中文模板 | `packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.tsx` 末尾追加 `` export const __auditNote = (count: number): string => `共 ${count} 条` `` | 4 条红：11.1 分母用例红在 `expect(READING.textCount).toBe(0)`（`expected 2 to be +0`，模板两段被计入字面量）；11.1 分子 = 分母用例红在 `expect(READING.numerator).toBe(READING.denominator)`（`expected 94 to be 96`）；11.2 `expected [ … ] to deeply equal []`（«共» «条» 两条未登记）；11.3 `AssertionError: 新增拼句（实际条数 > 登记次数）：[{"file":"src/client/components/panels/instance-strip-card.tsx","rule":"literal-text-plus-value","expectedCount":0,"actualCount":1,"sites":[…line 488…]}]`；`Tests 4 failed | 17 passed (21)` | 改后 md5 未单独记（同文件改前 `2bda90dbeb60c449b3154a527266b430`）→ 还原后 `2bda90dbeb60c449b3154a527266b430` 一致；复跑 `21 passed`、`94/94（键 94 / 字面量 0）`、`拼句命中 0 条` |

两处变异都只碰 `src/client/**` 的一行追加，跑完立即用备份还原；`git status --short` 与 `git diff --stat`
核对无残留（见 §3.4）。

### 3.3 复跑计数（还原后的最终读数）

| 命令 | 读数 | RC |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | `Test Files 82 passed (82)` / `Tests 2062 passed (2062)` | 0 |
| `pnpm -C packages/dsh-open-design-mcp test` | `Test Files 25 passed (25)` / `Tests 323 passed (323)` | 0 |
| `pnpm -C packages/dsh-session-notification test` | `Test Files 17 passed (17)` / `Tests 260 passed (260)` | 0 |
| 三包审计 spec 单独跑（`vitest run tests/client/i18n/copy-audit.spec.ts`） | 各 `21 passed`；日志 `94/94`、`59/59`、`25/25`；拼句 `0`、`1（存量期望 1 / 新增 0）`、`0` | 0 |
| 三包 `pnpm -C packages/<pkg> typecheck` | 三个 `RC=0` | 0 |
| `node scripts/check-repo.mjs` | `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` | 0 |
| `pnpm lint` | `oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts` 零诊断 | 0 |

测试数增量：三包各 +7 条 = 21 条/包（2055 → 2062、316 → 323、253 → 260）。

### 3.4 工作树状态

`git status --short` 共 9 条，全部是未跟踪（`??`），无已跟踪改动（`git diff --stat` 为空）：

- 本票产出：三份 `packages/*/tests/client/i18n/copy-audit.spec.ts`、`task-back/impl-4.4b.md`；
  `task-back/impl-4.4.md` 也仍是未跟踪文件（本轮只在 `:59` 追加了那句更正标注，其余未动）。
- 非本票产出、本轮未触碰：`task-back/review-4.4.md`（评审回执）、`task-back/impl-4.5.md` 与
  `review-4.5.md`、`docs/todo/20261203-配置页迁移差异.md`（并发任务 4.5 的产出）。

未提交、未推送。

## 4. CONCERNS

1. **三份副本仍需同改**：审计器仍只能同源复制（约束仍是「只改三包 `tests/client/**`」），本轮已用「先改一份
   再逐字生成」把漂移压到零，但没有机械装置强制三份一致；将来改判据需三处同改。
2. **分母读数仍钉死**：`94 / 59 / 25` 是当期读数，新增文案键或新增中文模板段都会变红并需同步更新期望值——
   这是「读数落盘」的代价，刻意保留；它咬不住「同数换键」（评审 G4-Suggestion 未要求本轮处理）。
3. **带插值模板段按段计**：`` `共 ${n} 条` `` 登记整句时无法与分段对齐（登记的是「共 … 条。」整句，扫描得的是
   「共」「条」两段）。这类文案的正解是走字典占位符条目（`fill` / `t(…).replace('{…}')`），自拟整句只放行
   无插值的整句；本轮三包 `src/client/**` 零命中，故无实际影响。
4. **第 4 条判据只覆盖模板与 `+`**：JSX 文本夹表达式（`<span>共 {n} 条</span>`）不进 11.3，但它的两段
   `JsxText` 会进 11.2 的字面量候选并顶红，实际仍有咬合；若将来要按 11.3 判这类形态需另立一支。
5. **存量违规仍未修（硬约束）**：open-design `settings-card.tsx:203` 的「`errorPrefix` + 运行时原文」仍在，
   本票只做「登记次数 = 1、多一条即红」；台账 `docs/todo/20261026-规范落地差距.md:188` 引用的行号仍是
   156（现行为 203），建议 4.5 差异登记时一并更新。
6. **读数口径与标准判定面仍有差**：标准 `R-2-CL-CFG-18` 的主口径是渲染树可见文案节点，本审计是源码级
   （取词键 + 字面量 + 模板段）。源码级咬得住「文案从哪来」，咬不住「某状态下某节点是否真的渲染」；
   动态键（`t(KIND_KEY[kind])`）计入分母但不参与句读判定。首轮已记录，本轮只补作用域与排除项，未改口径性质。
