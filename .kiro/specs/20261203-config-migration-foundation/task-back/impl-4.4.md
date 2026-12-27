# 任务 4.4 实现回执 · 文案与凭据面核对

- 任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 4.4 节（_Requirements: 11.1, 11.2, 11.3, 12.1, 12.2, 12.3_；_UI: SC-02, SC-03, SC-07_；_Depends: 4.1–4.3_）
- 工作目录：`.dsh/worktree/worktree/auto-2f21200b`
- 状态：完成（未提交、未推送；只新增三份 `tests/client/i18n/copy-audit.spec.ts`）

## 1. 结论

- **11.1 字典命中率**：三包各新增一份可复跑的静态审计 spec，读数 **94/94（成本面板）、59/59（open-design）、25/25（session-notification）**，合计 178/178；中文字面量三包均为 **0 条**。
- **11.2 两类自拟整句**：三包自持文案全部来自字典，自拟整句清单为空，**当前命中 0 条**；判据在「新增自拟整句但漏登记 / 漏句号」时变红（已用注入源文本与变异自证两路验证）。
- **11.3 无拼句**：机械判据覆盖「两段字典文案直连」「字典文案 + 运行时文本拼一句（含标准点名的 `errorPrefix` 前缀形态）」「连接符带句读」三支；**当前新增命中 0 条**。存量命中 **1 条**：open-design `open-design-mcp-settings-card.tsx:203` 的「错误前缀 + 错误原文」，已登记在 `docs/todo/20261026-规范落地差距.md:188`，本票按硬约束不改 `src/**`，在 spec 里按「存量项（文件 + 判据 + 代码片段）」登记，新增同类拼句仍会红。
- **5 个框架键 × 三包 × zh/en = 30 条**：由三包既有 `config-page-keys.spec.ts` 承接（每包 10 条），本次复跑全绿，未重复造用例。
- **12.1 / 12.2 / 12.3**：复用既有用例，逐条落点见 §3；其中 12.2 只有 open-design 有承载面，其余两包无键值集合概览，如实记为不适用，不补假用例。

## 2. 11.1 字典命中率：口径与读数

**分母口径**：本包 `src/client/**`（跳过字典本体 `src/client/i18n/`）里出现的可见文案条目数 =

1. 组件 / 行为模块引用的字典取词键（`KEY.<name>` / `KEY['<name>']`，按名去重）；
2. 源码里的中文字面量（字符串、无插值模板、JSX 文本，按文本去重）。

**分子**：其中能在包字典 `zh` 取到非空取值的条数（字面量只有在登记为两类自拟整句时才算命中；与字典取值逐字相同的字面量按「把字典文案写死」单列为违规，不算命中）。

**排除项**（不是本包自持文案）：宿主下发的 chrome 文案（由宿主字典取词）、字段取值 / 命令 / 工具名 / 端点 / 路径 / 错误原文这类运行时值、纯符号（`—` / `·` / `¥` / `1m` 等，不含 CJK）、字典本体自身。包装组件的 5 个框架键由共享包装组件取词、不在包内组件里出现，故不在本审计分母内，另由 `config-page-keys.spec.ts` 按 5 × 2 承接。

| 包 | 分母构成 | 读数 | 落点 |
| --- | --- | --- | --- |
| dsh-cost-panel | 取词键 94 + 字面量 0 | **94/94** | `packages/dsh-cost-panel/tests/client/i18n/copy-audit.spec.ts:491`（分母 = 94）、`:499`（分子 = 分母 + en 齐备） |
| dsh-open-design-mcp | 取词键 59 + 字面量 0 | **59/59** | `packages/dsh-open-design-mcp/tests/client/i18n/copy-audit.spec.ts:505`、`:513` |
| dsh-session-notification | 取词键 25 + 字面量 0 | **25/25** | `packages/dsh-session-notification/tests/client/i18n/copy-audit.spec.ts:491`、`:499` |

同一条用例还断言：每个被引用的键在 `en` 侧非空、且 `en` 取值不含中文字符（英文不靠兜底落到中文）。审计器与断言同文件：取词键收集 `:124`（`collectSources`，跳过 `src/client/i18n/`）、`:312`（`scanSources`）、`:383`（`measureHits`）。

**5 个框架键 30 条读数**：`config-page-keys.spec.ts:69`（三包各一份）断言 5 键 × zh/en = 10 条非空，三包合计 **30/30**（本次三包测试全绿）。

## 3. 11.2 / 11.3 判据与当前命中数

### 11.2 两类自拟整句（范围说明 `scope` / 状态说明 `status`）

- 判据：`src/client/**` 的中文字面量若不在字典取值集合里，就必须登记进 `DECLARED_SENTENCES`（`copy-audit.spec.ts:62`），登记项必须带类别（只收 `scope` / `status`）与落点，且文本以「。」结尾；漏登记 → 「未登记字面量」红，登记但漏句号 → 「清单未以句号结尾」红，登记项在源码里消失 → 「台账失效」红。写死字典取值同样红（换字典不换词）。
- **当前命中数：0**（三包字面量均为 0，清单均为空）。判据的自证见 §5 的注入坏形态用例（成本面板版 `copy-audit.spec.ts:559/566/574`；OD / SN 同构偏移 +14 / 0）与变异 A。

### 11.3 无拼句

三条机械判据（`copy-audit.spec.ts` 的 `assemblyRules`，成本面板版 `:273`）：

1. `sentence-glue`：模板 / `+` 拼接的字面连接符里出现句读或全角括号（`。；，：！？（）`）；
2. `dict-text-plus-text`：字典文案本身以句读收尾（`。！？；：`）后又接了别的段——标准 `R-2-CL-CFG-18` 点名的「`t(KEY.errorPrefix) + 错误原文`」由本支咬住；
3. `dict-texts-adjacent`：相邻两段字典文案之间没有任何字面连接符。

**口径外**（标准同条豁免，用例里各有正例锁定）：字典自带的占位符插值（`t(…).replace('{code}', …)` / `fmt(t(…), {…})`）、「字典词 + 纯分隔符（空白 / `·` / `≥`）+ 取值」的读数式拼接。

**当前命中数**：成本面板 0、session-notification 0、open-design **1（存量）**。存量项为 `src/client/components/settings/open-design-mcp-settings-card.tsx:203`：

```ts
`${translate(KEY.errorPrefix)}${transportError}`   // 字典 '错误：' + 运行时 / 字典错误原文
```

该形态在 `docs/todo/20261026-规范落地差距.md:188` 已登记（台账行号 156 已漂移，现行为 203），修法是拆成两段独立文案或把字典条目改成整句占位符模板；按本票硬约束不改 `src/**`，因此在 spec 里以「文件 + 判据 + 代码片段」登记为存量（`copy-audit.spec.ts:119`），断言**新增 = 0、存量必须仍在**——同文件出现第二条或别处出现同类拼句都会红（变异 C 已证）。※ 已由 4.4b 更正：首轮的存量判定按（文件、判据、子串），同文件第二条不咬住。

## 4. 12.1 / 12.2 / 12.3 逐面点名（复用既有用例）

| 面 | 咬住它的用例（文件:行 + 用例名 + 断言读什么） |
| --- | --- |
| 12.1 默认遮蔽 + 显示/隐藏切换 | `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx:707`「apiKey 只靠字段名也默认遮蔽并可切换」：读 `[data-host-secret-field]` 是否存在、`host.textContent` 不含明文、切换节点文案「显示」→ 点击后 `data-text` 为明文且 `onEdit` 零调用；`:684`「凭据遮蔽同时看已保存取值与草稿文本」：已保存 / 草稿任一侧命中都走遮蔽控件，明文不上屏；`:781`「只读项命中时遮蔽…」：只读遮蔽 + 切换节点不参与复位计数；`:734` / `:751` 分别从字段名、取值形态（`Bearer `）两侧验证按键模式命中；`:801` 是 `isCredentialShaped` 的词元 / 限定词 / 引用名豁免表 |
| 12.2 键值集合概览只列键名 | `packages/dsh-open-design-mcp/tests/client/i18n/parse-preview.spec.tsx:181`「环境变量行只列键名…」：读 `rowOf(env)` 的行文本与 `within` 查询，断言 `OD_DATA_DIR` / `OD_SIDECAR_CLIENT_ENDPOINT` 的取值不在该行、全页各只出现一次（`:148` 另断言七项键值齐全）。**只有 open-design 有键值集合概览**（`parse-preview.tsx` 的 `env` 行 = `Object.keys` 拼接）；成本面板实例卡 / session-notification 上传槽没有「键值集合概览」这一渲染面，不补用例 |
| 12.3 整段原文编辑器不遮蔽 | `settings-field-row.spec.tsx:616`「多行走 textarea，不套遮蔽」（读 `[data-settings-textarea]` 的值与 `usesSecretControl()` 为假）；`:758`「多行原文即使带密钥标记也不套遮蔽」；`:765`「多行原文含密钥形态也不遮蔽」（读 textarea 值含 `-----BEGIN KEY-----`、零遮蔽控件）。open-design 的 `rawConfig` 走共享字段行的多行形态，`settings-card.spec.tsx` / `parse-preview.spec.tsx` 直接以 textarea 编辑该字段 |

三包配置页自身没有凭据字段（成本面板设置卡无凭据输入面，open-design 只有 `rawConfig` / `enabled`，session-notification 只有音量 / 三行事件 / 音频槽），故 12.1 / 12.3 的能力面落在共享字段行，不在包内重复造一份；这与 4.1 回执的口径一致。

## 5. 判据自证与变异自证

**常驻自证**（成本面板版 `copy-audit.spec.ts:550` 起，OD :564 / SN :550，与真实源码无关，喂注入源文本给同一套分析器）：漏句号字面量、登记但漏句号、写死字典文案、逗号串句、两段字典文案直连、整句 + 运行时、`errorPrefix` 前缀形态 → 各判据均命中；「标签 + 取值」与占位符插值 → 不命中（口径锁定）。

**变异自证**（临时在 `tests/client/i18n/audit-mutation.fixture.tsx` 写坏形态、临时把它加进审计输入，跑完即删、spec 逐字还原；未改 `src/**`）：

| 变异 | 手法 | 结果（红在哪） | 还原 |
| --- | --- | --- | --- |
| D · 11.1 | `t(KEY.notInPackageDictionary)` | 2 条红：分母读数「expected 95 to be 94」、分子用例「missingZh = ['notInPackageDictionary']」 | 删除 fixture + 还原 `SCAN` 行；`git status` 只剩三份新增 spec |
| A · 11.2 | `'这句自拟说明没有句号'` | 3 条红：两条读数 + 「本包自持文案全部来自字典」 | 同上 |
| B · 11.3 | `` `${t(KEY.instanceThreshold)}，${t(KEY.panelBalance)}` `` | 1 条红：「模板 / 拼接表达式里没有新增拼句」 | 同上 |
| C · 11.3 存量 vs 新增 | 在**另一文件**注入 `` `${t(KEY.errorPrefix)}${message}` `` | 1 条红：消息点名新站点 `{"file":"tests/client/i18n/audit-mutation.fixture.tsx","rule":"dict-text-plus-text"}`，证明存量登记不会遮住新拼句 | 同上 |

每次变异后均以 `git status --short` 核对只剩三份未跟踪 spec，并在还原后重跑全绿（§6 的计数即还原后的最终读数）。

## 6. 验证命令与原始计数

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | `Test Files 82 passed (82)` / `Tests 2055 passed (2055)`；`[copy-audit] 94/94`、`拼句命中 0 条（存量 0 / 新增 0）` |
| `pnpm -C packages/dsh-open-design-mcp test` | `Test Files 25 passed (25)` / `Tests 316 passed (316)`；`[copy-audit] 59/59`、`拼句命中 1 条（存量 1 / 新增 0）` |
| `pnpm -C packages/dsh-session-notification test` | `Test Files 17 passed (17)` / `Tests 253 passed (253)`；`[copy-audit] 25/25`、`拼句命中 0 条（存量 0 / 新增 0）` |
| `pnpm -C packages/dsh-plugin-shared test`（12.1 / 12.3 的承载面） | `Test Files 23 passed (23)` / `Tests 323 passed (323)` |
| `pnpm -C packages/{dsh-cost-panel,dsh-open-design-mcp,dsh-session-notification} typecheck` | 三个 `RC=0` |
| `node scripts/check-repo.mjs` | `RC=0` · `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| `pnpm lint` | `RC=0`（oxlint 零告警） |

## 7. CONCERNS

1. **11.3 存量违规未修（硬约束）**：open-design `settings-card.tsx:203` 的「`errorPrefix` + 运行时原文」正是标准 `R-2-CL-CFG-18` 点名的最常见拼句。已在 `docs/todo/20261026-规范落地差距.md:188` 登记（该行引用的行号 156 已因本次迁移漂移到 203，建议 4.5 差异登记时一并更新）。本票不改 `src/**`，审计以「存量项 + 新增必须为 0」表达；修法建议：把 `errorPrefix` 条目改为整句占位符（如 `'错误：{message}'`）并用 `fmt`/`.replace` 插值，或拆成两段独立节点。
2. **命中率是源码级口径，不是渲染树口径**：标准 `R-2-CL-CFG-18` 的判定方式 ① 取渲染树可见文案节点；本审计取「组件引用的取词键 + 中文字面量」（任务 4.4 允许的可解释口径之一），理由是三包屏与状态组合多、渲染树口径需为每屏造夹具且仍会漏未覆盖状态。代价：动态键（`t(KIND_KEY[kind])` 一类）计入分母但无法解析其字典取值，故只参与「是否有字典取词」与拼句的连接符 / 直连判据，不参与「以句读收尾」判据；运行时拼出的文案（如宿主下发）不在判面。
3. **「标签 + 取值」读数式拼接按标准豁免处理**：成本面板 `instance-dialog.tsx:117,119,175`、`instance-strip-card.tsx:276,328` 与 open-design `probe-result.tsx:176` 都是「字典词 + 纯分隔符 + 取值」形态，依标准「纯分隔符（`·`、`：`、空格）与字典词的相邻不是拼句」不计命中；其中 `instance-strip-card.tsx:276` 是「字典词 + 数值 + 字典词」，仍属读数行而非句子。若评审要把这类也算违规，判据需放宽 `dict-texts-adjacent` / 连接符判定，会新增 6 处命中，属口径决策而非实现缺陷。
4. **12.2 只有 open-design 有判面**：成本面板与 session-notification 没有「键值集合概览只列键名」的渲染面（成本面板实例是结构化字段行，session-notification 是音量 / 事件 / 音频槽），按「不造凑数用例」处理；若后续新增键值概览，需在对应包补同形断言。
5. **12.1 的遮蔽能力在三包内无直接渲染面**：三包配置页都没有凭据字段（成本面板设置卡明确无凭据输入面），故 12.1 只能由共享字段行的机械判据与用例承接；实机 / 组件级是否真的走到遮蔽控件，取决于包侧是否登记了命中密钥模式的字段——本仓当前没有。此点与 4.1 回执 CONCERNS 3 同口径。
6. **审计器是三份同源副本**：受「只改三个包 `tests/client/**`」约束，无法把审计器提到共享包；三份文件除包名、分母读数与 open-design 的存量登记外逐字相同。将来改判据需三处同改（已用统一文案与同构断言降低漂移，但没有机械装置强制三份一致）。
7. **读数断言会随文案增长变红**：分母 94 / 59 / 25 是当期读数，新增文案键会让对应用例变红，需要同步更新期望值并把新读数写进后续回执——这是「读数落盘」的代价，刻意保留，不放宽为「只判分子 = 分母」。
