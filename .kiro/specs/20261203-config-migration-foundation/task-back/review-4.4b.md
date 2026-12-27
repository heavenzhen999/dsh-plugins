---
STATUS: DONE
VERDICT: APPROVED
TASK: 4.4 文案与凭据面核对（4.4b 整改复审）
RC: 0
EVIDENCE: task-back/review-4.4b.md
---

# 任务 4.4b 评审回执 · 文案与凭据面核对（整改复审）

评审对象：`task-back/impl-4.4b.md` 及其改动的三份 `packages/*/tests/client/i18n/copy-audit.spec.ts`。
首轮结论：`task-back/review-4.4.md`（FAIL，G1 / G2 / G3 / G4，其中 G4 为 Suggestion）。
证据来源：自读三份 spec 的关键实现段（判据、扫描、计数、用例）、**自己重打两处变异 + 一处额外探针**、
自跑三包全量测试与两个门禁、独立复算排除项。首轮回执 `impl-4.4.md` 未改动（仅 `:59` 行末追加更正标注）。

## 裁决

**APPROVED。** 首轮四条缺口逐条收敛，两处必须重打的变异都由我独立复现为红，还原后 md5 逐字一致；
原有豁免未放宽，两条口径外正例仍在绿；三包计数与门禁尾行与回执一致。

| 缺口 | 收敛判定 | 我的证据 |
| --- | --- | --- |
| G1 同文件第二条被存量吞掉 | **已收敛** | 变异 F：追加第二条同形态拼句 → 11.3 红，`actualCount 2 / expectedCount 1`，组内列出 :203 与 :360 两个站点 |
| G2 插值模板对三条判据不可见 | **已收敛** | 变异 G：注入 `` `共 ${count} 条` `` → 4 条红（11.1 分母 / 11.1 分子 / 11.2 未登记 / 11.3 第 4 条） |
| G3 回执陈述与实测相反 | **已收敛** | `impl-4.4.md:59` 原文保留、行末追加 `※ 已由 4.4b 更正：首轮的存量判定按（文件、判据、子串），同文件第二条不咬住。`；咬住它的装置换成计数口径 |
| G4 读数口径没写作用域 | **已收敛** | 头注释 `:1-34` 写明 `src/client/**` 与排除项及理由；新增机械用例 `:634` 钉住作用域（`SOURCES` 全部以 `src/client/` 开头、无 `src/shared/`） |

## 1. 机制自查（不看回执，读代码）

**1.1 存量改为计数口径**（`judgeAssemblies`，cost-panel `:389-440`）

- `KnownAssembly.match: string` 已不存在，字段是 `expectedCount: number`（`:123-130`）。
- 按 `(file, rule)` 分组：实际 > 期望 → 组进 `extra`（带 `expectedCount` / `actualCount` / 组内全部站点）；实际 < 期望 → 进 `short`；同组登记多条时期望求和（`entry.count += known.expectedCount`），语义正确。
- 关键点：`extra` 是**整组**入列而非仅多出的那一条（`sites: group.sites`），所以报错时存量与新站点都能定位——变异 F 的原始消息证实了这一点。

**1.2 模板字面段进扫描面**（`scanSources`，`:461-483`；`assemblyRules` 第 4 条，`:347`）

- `recordText(node.head, node.head.text)` + 每个 `span.literal`（`:477-478`）——`TemplateHead` / `TemplateMiddle` / `TemplateTail` 都不是 `StringLiteralLike`，不会被上面的字面量分支重复计入；`NoSubstitutionTemplateLiteral`（无插值）仍走字面量分支，两条路径互斥。
- `TaggedTemplateExpression` 的 `template` 在有插值时就是 `TemplateExpression`，由同一支覆盖（自证 `:747` 断言字面段恰为 `['共','条']`）。
- 第 4 条判据触发条件 `hasCjkGlue && expressionIndexes.length >= 1`：`hasCjkGlue` 只看 Han 范围的字面连接符，所以「字典词 + `·` / `≥` / 空白 + 取值」不会被误判（正例 `:724` 仍断言 `assemblySites` 为空）。

**1.3 早退条件改动是否放宽了既有判据**（这是我自己加查的一项）

`assemblyRules` 早退从 `if (dictionaryIndexes.length === 0) return []` 改为 `if (dictionaryIndexes.length === 0 && !hasCjkGlue) return []`。逐条核对：`sentence-glue` 仍显式要求 `dictionaryIndexes.length > 0`；`dict-text-plus-text` 依赖 `hasLeadInText`（只能由字典文案算出）；`dict-texts-adjacent` 遍历 `dictionaryIndexes`。**三条字典侧判据的闸门一个都没动**，早退放宽只服务于新增的第 4 条。结论：豁免未放宽。

**1.4 豁免仍成立的两条常驻正例**（`:724` / `:729`，在我跑的 21 条里都是绿）

- `口径外：标签 + 取值的读数式拼接不判`（`\`${t(KEY.label)} ≥ ${percent}\``）→ 断言 `assemblySites` 为空。
- `口径外：字典自带的占位符插值不判`（`.replace('{code}', code)` 与 `fmt(t(…), {…})` 两行一起）→ 断言为空。
- 另有存量侧三支自证：同文件多一条 → `[[2, 1]]`（`:752`）、别处同类 → `['other.tsx']`（`:766`）、登记项消失 → `[0]`（`:777`）。这三条把 G1 的三种走向都钉住了，不再依赖「真实源码恰好只有一条」。

## 2. 我自己重打的两处变异（原始消息）

**变异 F · G1 的同手法**：在 `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx` 末尾追加

```ts
export const __auditExtra = (detail: string): string => `${translate(KEY.errorPrefix)}${detail}`
```

```
× 模板 / 拼接表达式里没有新增拼句，存量条数与登记次数逐组相等
AssertionError: 新增拼句（实际条数 > 登记次数）：[{"file":"src/client/components/settings/open-design-mcp-settings-card.tsx",
 "rule":"dict-text-plus-text","expectedCount":1,"actualCount":2,"sites":[
   {…"line":203,"snippet":"`${translate(KEY.errorPrefix)}${transportError}`"},
   {…"line":360,"snippet":"`${translate(KEY.errorPrefix)}${detail}`"}]}]
Tests  1 failed | 20 passed (21)
```

**结论：红了，且不是被存量吞掉。** 首轮正是这一手法实测为绿。

**变异 G · G2 的同手法**：在 `packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.tsx` 末尾追加

```ts
export const __auditNote = (count: number): string => `共 ${count} 条`
```

```
× 分母口径：…  AssertionError: expected 2 to be +0
× 分子 = 分母：94 / 94 条…  AssertionError: expected 94 to be 96
× 本包 client 源码自持文案全部来自字典…  AssertionError: expected [ {…}, {…} ] to deeply equal []
× 模板 / 拼接表达式里没有新增拼句…  AssertionError: 新增拼句（实际条数 > 登记次数）：[{"rule":"literal-text-plus-value",
  "expectedCount":0,"actualCount":1,"sites":[{"line":487,"snippet":"`共 ${count} 条`"}]}]
Tests  4 failed | 17 passed (21)
```

**结论：红了，四条都在**——11.1 分母（字面量 0 → 2）、11.1 分子=分母（94 → 96）、11.2 未登记两段、11.3 第 4 条判据。首轮同一手法实测为绿且读数不变。

**还原自证（md5 逐字）**

| 文件 | 改前 | 变异后 | 还原后 |
| --- | --- | --- | --- |
| `open-design-mcp-settings-card.tsx` | `9c9a9348041cc0b04e2a0fd6b12698f8` | `19dae369dfc522e0d7ce2973b9f74c22` | `9c9a9348041cc0b04e2a0fd6b12698f8` ✔ |
| `instance-strip-card.tsx` | `2bda90dbeb60c449b3154a527266b430` | `e026d06aa67b20c0ff9732421df0a5eb` | `2bda90dbeb60c449b3154a527266b430` ✔ |

还原后复跑：OD `拼句命中 1 条（存量期望 1 / 新增 0）` / `21 passed`；cost-panel `94/94（键 94 / 字面量 0）`、`拼句命中 0 条` / `21 passed`。
`git diff --stat` **空**，`git status --short` 只有本票未跟踪文件（三份 spec + 三份回执 + 4.5 的差异簿），无已跟踪改动。

**探针 H（我额外加的，非要求项）· 同数换键**：把存量站点改成 `${translate(KEY.errorPrefix)}${String(transportError)}`（仍是违规，条数仍 1）→ `拼句命中 1 条（存量期望 1 / 新增 0）`、`21 passed`，**绿**。这印证了计数口径的已知边界（见 §5-1），不构成否决：违规条数没有增加，台账行仍需人工同步。

## 3. 复跑计数（原始读数）

| 命令 | 读数 | RC |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | `Test Files 82 passed (82)` / `Tests 2062 passed (2062)` | 0 |
| `pnpm -C packages/dsh-open-design-mcp test` | `Test Files 25 passed (25)` / `Tests 323 passed (323)` | 0 |
| `pnpm -C packages/dsh-session-notification test` | `Test Files 17 passed (17)` / `Tests 260 passed (260)` | 0 |
| 三包审计 spec 单跑 | 各 `21 passed`（14 + 7，`0` 条 skip/todo）；日志 `94/94`、`59/59`、`25/25`（字面量均 0）；拼句 `0`、`1（存量期望 1 / 新增 0）`、`0` | 0 |
| `node scripts/check-repo.mjs` | `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` | 0 |
| `pnpm lint` | `$ oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts`，零诊断 | 0 |

测试数增量：2062−7=2055、323−7=316、260−7=253，与首轮回执的基线自洽（+7 条/包）。
`config-page-keys.spec.ts`（框架键 5 × 三包 × zh/en = 30 条）本轮未被触碰（`git status` 对该文件为空），在 82 个测试文件内悉数通过。

## 4. 三份 spec 的同源性（我自己看的 diff）

`diff -u` 成本面板版 vs 另两份，差异只有三块：

1. `@module` 行（`:34`）；
2. `KNOWN_ASSEMBLIES` 块——仅 open-design 有登记（`:139-146`，`expectedCount: 1`），另两份为空数组（`:132`），这也是 OD 版 +14 行的唯一来源；
3. 三处读数 hunk（`:614` / `:622` / `:662` → OD 版 `:628` / `:636` / `:676`）：`it()` 标题里的数字、`expect(...).toBe(94|59|25)`、`console.log` 的包名与数字。

其余 700 余行逐字相同：判据、扫描、计数、11.2 判定、7 条新增自证全在共享段（`literal-text-plus-value` 三处同为 `:347`（OD `:361`）、`recordText(node.head…` 同为 `:477`（OD `:491`）、作用域用例同为 `:634`（OD `:648`））。**「除头部 / 登记块 / 读数外仍同源」成立。**

## 5. 读数口径与排除项（我独立复算，不信回执）

- **成本面板排除项**：`src/shared/types.ts:92` 的 `'deepseek-account': 'DeepSeek 账号'` ✔；`client/behaviors/channel-label.ts:23-24` 的 `CHANNEL_LABELS[id] ?? id` ✔；三个消费点 `settings/config-provider-card.tsx:220`、`panels/instance-strip-card.tsx:169`、`panels/instance-dialog.tsx:131` 逐行命中 ✔。注释依据（需求 1.7 / 5.4「通道名不翻译」）在 `instance-dialog.tsx:125` ✔。
- **open-design 排除项**：我用 `rg '[\x{4e00}-\x{9fa5}]'` 排除注释行后复算，`src/routes` + `src/shared` 共 **15 行**：`routes/test.ts` 10 行（`:41,55,58,72,74,76,78,129,133,144`）、`routes/detect.ts` 3 行（`:34,48,52`）、`routes/status.ts` 1 行（`:30`，合计 14，与回执「routes 共 14 处」一致）+ `src/shared/paste.ts:121` 1 行。均为错误原文 / 路由错误体，归「运行时取值」的口径自洽。
- **session-notification 排除项**：`src/routes` + `src/shared` 非注释中文行 **0** ✔（与回执「零中文」一致）。
- 作用域机械用例断言了三件事：`SOURCES` 非空、每条路径以 `src/client/` 开头、集合内无 `src/shared/`——它挡的是「有人把 `collectSources` 的根目录改宽而读数不变」这一类静默漂移，比只写注释更硬。

## 6. 残留（均为非阻塞，记录备查）

1. **同数换键盲区（我实测，见探针 H）**：同 `(file, rule)` 组内把存量站点替换成另一处违规、条数不变时判绿。回执 CONCERNS #2 已自认。当前 OD 只有 1 条存量，风险有限；若将来 11.3 出现第二条登记项，建议把登记口径从「次数」升到「次数 + 片段指纹」。
2. **第 4 条判据语义比 11.3 字面宽**：11.3 原文是「两段字典文案、或字典文案与运行时文本拼成一句」，`literal-text-plus-value` 判的是「自拟中文 + 取值」。对未登记句它与 11.2 重复（无「。」且未登记本就红），不会产生额外噪声；spec 头注释已把它写进 11.3 判据并给了理由，属可接受的口径扩张。
3. **模板段按段计、登记整句无法对齐**（回执 CONCERNS #3）：正解是字典占位符条目；三包 `src/client/**` 实测零命中，无实际影响。
4. **三份副本无机械同源装置**（CONCERNS #1）：本轮靠「先改一份再逐字生成」压到零漂移（diff 已证），但下次改判据仍要三处同改。受 4.4 的「只改三包 `tests/client/**`」约束不能提到共享包，属结构债而非本票缺陷。
5. **存量违规 `open-design-mcp-settings-card.tsx:203` 仍在**（硬约束不改 `src/**`），台账 `docs/todo/20261026-规范落地差距.md:188` 引用的行号仍是 156（现行为 203）——建议仍挂在 4.5 差异登记里一并更新。
6. **源码级口径 ≠ 渲染树口径**（首轮已记，本轮只补作用域、未改性质）：`R-2-CL-CFG-18` 的主口径是渲染树可见文案节点，本审计咬「文案从哪来」，咬不住「某状态下某节点是否真渲染」；动态键计入分母但不参与句读判定。这不属于本票可解范围。

## 7. 边界自证

本轮只读代码、只跑命令、临时变异全部还原；未提交、未推送、未建分支、未改 `src/**`（还原后 md5 与改前逐字一致）、未改 `tasks.md`（仍未勾选 4.4）、未改 `review-4.4.md`（首轮 FAIL 记录保持原样）。
