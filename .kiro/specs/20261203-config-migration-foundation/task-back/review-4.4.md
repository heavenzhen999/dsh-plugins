---
STATUS: DONE
VERDICT: FAIL
TASK: 4.4 文案与凭据面核对
RC: 0
EVIDENCE: task-back/review-4.4.md
---

# 任务 4.4 评审回执 · 文案与凭据面核对

评审对象：`tasks.md:240-246`（_Requirements: 11.1, 11.2, 11.3, 12.1, 12.2, 12.3_；_UI: SC-02, SC-03, SC-07_）。
需求面：`requirements.md:127-143`（需求 11 三条 + 需求 12 三条）。
实现回执：`task-back/impl-4.4.md`（只作线索）。
证据来源：自读三份审计 spec、自写两套互证的复算脚本（正则口径 + 独立 AST 遍历）、四处变异与一处探针、
自跑三包审计 spec / 框架键 spec / `check-repo` / `lint`。

## 裁决

**FAIL。** 读数本身属实（94/94、59/59、25/25 经两套独立口径复算一致），12.x 六个落点零漂移，
但 11.2 / 11.3 的判据各有一处「不咬」的缺口，且回执对 11.3 关键设计给出了与实测相反的断言：

- **G1（关键设计，实测不成立）** 存量拼句登记把**同一文件**里的新站点一并豁免 —— 回执
  `impl-4.4.md:59` 写「同文件出现第二条或别处出现同类拼句都会红（变异 C 已证）」，变异 D 实测**绿**。
- **G2（判据洞）** 11.2 的「中文字面量」口径不含**带插值的模板串**：`共 ${n} 条` 这种最常见的
  中文写法既不入分母也不判违规 —— 变异 E 实测**绿**、读数不变。
- **G3（口径表述）** 11.1 的读数作用域是 `src/client/**`，但 spec 注释与回执把它写成「本包自持文案
  100% 来自字典 / 三包字面量 0 条」，未带作用域限定；实测 `src/shared/types.ts:92` 的 `'DeepSeek 账号'`
  经 `channelLabel` 上配置页与运行期三面。该项有可解释的豁免依据（见 §6-G3），但必须把口径写清。
- **G4（Suggestion）** 分母是纯计数，对「键换键」不敏感（变异 A 实测分母仍 25，只有 `missingZh` 变红）。

## 1. 复算读数（两套口径互证，结论与回执一致）

**方法 A（正则，不复用实现）**：对 `packages/<pkg>/src/client/**`（跳过 `src/client/i18n/`）逐文件匹配
`\bKEY\.([A-Za-z_$][\w$]*)` 与 `\bKEY\[\s*'([^']+)'\s*\]`，按名去重得键集合。

**方法 B（独立 AST 遍历）**：另写一份 `ts.createSourceFile` 遍历，取 `expression` 为标识符 `KEY` 的
`PropertyAccessExpression` / `ElementAccessExpression`。两套集合互差为空（`onlyRe=[]`、`onlyAst=[]`），
说明「键数」不因实现写法而偏移，也不是注释里的 `KEY.x` 凑数（正则命中的写法与 AST 完全重合）。

**中文字面量**：按文本承载节点分类扫（`StringLiteral` / `NoSubstitutionTemplateLiteral` / `JsxText` /
`TemplateHead` / `TemplateMiddle` / `TemplateTail`），三包 `src/client/**` 内 **0 条**。
（注意：这个 0 只覆盖上述节点，带插值模板串的**字面段**不在其中 —— 见 G2。）

| 包 | 分母构成 | 我的读数 | 回执读数 | 一致 | zh / en 齐备 |
| --- | --- | --- | --- | --- | --- |
| dsh-cost-panel | 键 94 + 字面量 0 | 94/94 | 94/94 | ✓ | `missingZh` / `missingEn` / `cjkEn` 三侧全空 |
| dsh-open-design-mcp | 键 59 + 字面量 0 | 59/59 | 59/59 | ✓ | 同上 |
| dsh-session-notification | 键 25 + 字面量 0 | 25/25 | 25/25 | ✓ | 同上 |

**5 个框架键 × 三包 × zh/en = 30 条**：三包 `tests/client/i18n/config-page-keys.spec.ts:22-28` 各登记
5 键、`:69-76` 断言 5 × 2 = 10 条非空；我实跑三包该文件各 `5 passed`，合计 30 条属实。

## 2. 判据是否真能咬住

**咬得住的部分**：spec 自带 8 条 fixture 自证（`copy-audit.spec.ts:559-612`）把坏形态喂给同一套分析器，
不靠真实源码；11.3 另有 `stale` 反向断言（`KNOWN_ASSEMBLIES` 里的项必须仍在，`spec:536-543`），
台账失效同样红；11.2 的 `unregistered` / `declarationsWithoutPeriod` / `staleDeclarations` 三支都有效
（变异 B 实测三条用例红）。

**G1 · 存量登记按「文件 + 判据 + 子串」配对，同文件新站点被豁免**（实测）

`isKnown`（`copy-audit.spec.ts:531-534`）的判据是 `known.file === site.file && known.rule === site.rule &&
site.snippet.includes(known.match)`。`match` 取的是 `KEY.errorPrefix` 这一**子串**，因此在
`open-design-mcp-settings-card.tsx` 里再写一条 `${translate(KEY.errorPrefix)}${别的取值}`，仍会被认作存量。
变异 D（把同样的拼句追加到**同一文件**末尾）实测：

    拼句命中 2 条（存量 1 / 新增 0）
    Tests 14 passed (14)   RC=0

即第二条站点存在、但不报红。回执 `impl-4.4.md:59` 的相反断言不成立；变异 C 只证了「另一个文件」这一支，
不足以支撑「同文件也红」。

**G2 · 带插值的模板串既不进分母、也不判 11.2**（实测）

`scanSources`（`spec:352-357`）只收 `isStringLiteralLike` 与 `JsxText`；带插值的 `TemplateExpression`
只进 `recordAssembly`，而它不含取词调用时 `assemblyRules` 直接返回空（`spec:300`）。于是
`` const note = `共 ${1} 条` `` 对三条判据全部不可见。变异 E 实测：

    [copy-audit] 字典命中率 25/25（键 25 / 字面量 0）
    Tests 14 passed (14)   RC=0

这类形态是中文文案最自然的写法（数量 + 量词 + 插值），req 11.2 要求「字典未覆盖的句子只能是两类自拟整句
且以「。」结尾」，模板串里的中文段同样是一条自拟句，当前口径放过了它。现源码零命中（G2 是**潜在洞**，
不是现存违规），但判据自称的覆盖面比实际宽。

**G3 · 读数作用域与表述不一致**

`spec:58` 的注释写「本包自持文案 100% 来自字典（下面的读数用例断言字面量为 0）」；`spec:511` 的用例名是
「本包自持文案全部来自字典」。而扫描面被 `collectSources`（`spec:142-163`）限定在 `src/client/**`。
实际存在跨目录可见文案：`packages/dsh-cost-panel/src/shared/types.ts:92` 的 `'deepseek-account': 'DeepSeek 账号'`
经 `client/behaviors/channel-label.ts:24`（`CHANNEL_LABELS[id] ?? id`）上屏，消费点三处：
`src/client/components/settings/config-provider-card.tsx:220`（**配置页**）、`src/client/components/panels/instance-strip-card.tsx:169`、
`src/client/components/panels/instance-dialog.tsx:131`。

该项**有可解释的豁免依据**：`instance-dialog.tsx:125` 明写「通道名不翻译」，属需求 1.7 / 5.4 的既有裁定；
`R-2-CL-CFG-18` 也把「工具名 / 路径 / 错误原文」列为运行时取值而非文案。问题不在「该不该翻译」，
而在**读数与回执没有写作用域**：回执 §2 的排除项里没有「通道展示名」这一类，`impl-4.4.md:9` 直接说
「中文字面量三包均为 0 条」，读者会把它当 11.1 的全量读数。同理，open-design 宿主侧
`src/routes/{detect,status,test}.ts` 的十余条中文错误原文会经卡的 `alertText`（拼句现存项本身）上屏，
按条款算「错误原文」不判，但也应在口径里点名。

**G4 · 分母对「键换键」不敏感**（实测）：把 `t(KEY.preview)` 换成 `t(KEY.previewLabel)`（不存在的键），
分母仍是 25（少一键多一键），只有 `missingZh` 那条红。也就是说「分母读数」只能咬住**新增/删除**键，
咬不住同数替换；若替换成另一个**已存在**的键（`t(KEY.title)` → `t(KEY.panelLabel)`），三条用例全绿而
界面文案已经错了。建议补一条键集合指纹（或分类计数）让读数能区分替换。

## 3. 12.1 / 12.2 / 12.3 落点核对（逐条点开，零漂移）

| 面 | 回执给的落点 | 实读 |
| --- | --- | --- |
| 12.1 | `settings-field-row.spec.tsx:707`「apiKey 只靠字段名也默认遮蔽并可切换」 | 命中：`usesSecretControl()` 真、`host.textContent` 不含明文、切换节点文案「显示」，点击后 `data-text` 为明文且 `onEdit` 零调用 |
| 12.1 | `:684`「凭据遮蔽同时看已保存取值与草稿文本」 | 命中：草稿是凭据、已保存是引用名 → 仍遮蔽；反向（已保存是凭据、草稿空）→ `data-configured="true"` |
| 12.1 | `:781`「只读项命中时遮蔽文本并给切换节点」 | 命中：`data-settings-secret-masked` 存在、切换节点不带 `data-settings-reset`（复位计数 0）、点击不触发 `onEdit` |
| 12.1 | `:734` / `:751` | 命中：`secretName` 含连字符取值仍命中；`Bearer abc.def` 字段名中性也遮蔽 |
| 12.1 | `:801` | 命中：`describe('isCredentialShaped 机械判据')` 的词元 / 限定词 / 引用名豁免表 |
| 12.2 | `parse-preview.spec.tsx:181`「环境变量行只列键名」 | 命中：断言行内不含 `OD_DATA_DIR` / `OD_SIDECAR_CLIENT_ENDPOINT` 的取值 |
| 12.2 | `:148` 七项键值齐全 | 命中 |
| 12.3 | `settings-field-row.spec.tsx:616` / `:758` / `:765` | 命中：`:616` 多行走 `[data-settings-textarea]` 且 `usesSecretControl()` 假；`:758` / `:765` 多行含密钥形态仍不遮蔽，textarea 值含 `-----BEGIN KEY-----` |

**「12.2 只有 open-design 有承载面」成立**：`Object.keys` / `Object.entries` 在 cost-panel 与
session-notification 的 `src/client/**` 内零命中，只有 `parse-preview.tsx:52` 的 `Object.keys(server.env)`
这一处键值概览。不补假用例的处理是对的。

## 4. 变异 / 探针记录（每处都还原到字节级）

| # | 改了什么（临时） | 哪个用例红了 | 还原核对（md5） |
| --- | --- | --- | --- |
| A / 11.1 | `notifications-section.tsx:323` `t(KEY.preview)` → `t(KEY.previewLabel)` | 「分子 = 分母：25 / 25 条…」`AssertionError: expected [ 'previewLabel' ] to deeply equal []`；分母那条**未红**（见 G4） | `1d841afb51df33d17c70b60376a93931` 一致 |
| B / 11.2 | cost-panel 卡尾追加 `'这句自拟说明没有句号'`，并临时在 `DECLARED_SENTENCES` 登记同文本（不修复制） | 3 条：「分母口径…读数为 94 条」「本包自持文案全部来自字典…」「清单口径可执行…」；正是句号规则那支（`declarationsWithoutPeriod`） | 卡 `ef9dc2455d43acf35654cfcce29793eb`、spec `7555051925f978259110b0235554ffa7` 一致 |
| C / 11.3 跨文件 | `probe-result.tsx` 追加 `${translate(KEY.errorPrefix)}${detail}` | 「模板 / 拼接表达式里没有新增拼句」红，消息点名 `{"file":"src/client/components/settings/probe-result.tsx","line":185,"rule":"dict-text-plus-text"}` —— 别处新站点不被存量遮住 | `dc796592682d506cdd2ca10ef005a91f` 一致 |
| D / 11.3 同文件 | `open-design-mcp-settings-card.tsx` 末尾追加**同一形态**的第二条 | **没有红**：`拼句命中 2 条（存量 1 / 新增 0）`、`14 passed` —— 即 G1 | `9c9a9348041cc0b04e2a0fd6b12698f8` 一致 |
| E / 探针 | `notifications-section.tsx` 追加 `` const X = `共 ${1} 条` `` | **没有红**：读数仍 `25/25（字面量 0）`、`14 passed` —— 即 G2 | `1d841afb51df33d17c70b60376a93931` 一致 |

## 5. 规则面 / 依赖面核对

- **`R-1-CM-TEST-7`（落点与 import 面一致）成立**：三份 spec 落在 `tests/client/i18n/`，import 的可归属面
  只有 `client/i18n` 一个（其余是 `node:fs` / `node:path` / `node:url` / `typescript` / `vitest`，不计面），
  单面支要求落点 = 该面目录或其镜像下沉 —— 实落即该面目录。`node scripts/check-repo.mjs` 全段 RC=0，
  `tests` 段零命中。
- **`R-1-CM-TEST-6`（不实连网络、不写用户目录）成立**：只 `readFileSync` 读仓内源码、`new URL(import.meta.url)`
  定根；无 `fetch` / `axios` / socket，无 `homedir()` / `~` 展开、无任何写盘。check-repo 无 TEST-6 报错。
- **`typescript` 依赖不需要新增**：三包 `package.json` 的 `devDependencies.typescript` 均已是 `~5.7.2`
  （全仓 9 包同款），`import ts from 'typescript'` 属既有依赖。
- **未越界**：本轮三份 spec 只在 `tests/client/i18n/`，未触碰 `src/**`；三份文件除包名、分母读数与
  open-design 的存量登记外逐字相同（`diff` 只落在 `:23`、`KNOWN_ASSEMBLIES` 段与三处读数/日志行）。

## 6. 问题清单

**G1（Critical，判据关键设计失效 + 回执断言不实）**
- 位置：`packages/dsh-open-design-mcp/tests/client/i18n/copy-audit.spec.ts:119-126`（存量登记）、`:531-534`
  （`isKnown` 配对键）；回执 `impl-4.4.md:59`。
- 证据：变异 D —— 同文件追加第二条 `dict-text-plus-text`，实测 `存量 1 / 新增 0`、14/14 绿。
- 影响：requirement 11.3 的「新拼句必须为 0」在**已有违规的那个文件**里失去约束力；而这恰是最可能再长出
  同类拼句的文件。回执据此声称「同文件第二条也会红」，会让后续 `kiro-validate-impl` 与 5.1 的覆盖矩阵
  按不存在的保证记账。
- 建议：把存量项改成站点级唯一标识（如 `file` + `rule` + 归一化 `snippet` **全等**，或「同键匹配出现次数
  不得超过 1」），并补一条**同文件第二站点**的变异自证（期望红）；回执同步改正那句话。

**G2（Important，判据洞）**
- 位置：`copy-audit.spec.ts:348-370`（`scanSources` 只收 `isStringLiteralLike` / `JsxText`）、`:300`（无取词
  即不计拼句）。
- 证据：变异 E —— `` `共 ${1} 条` `` 注入后 14/14 绿、读数不变。
- 影响：req 11.2（字典未覆盖的句子只允许两类整句且以「。」结尾）与 req 11.1（每条可见文案都能查到）对
  「数量 / 量词 + 插值」这一类中文文案完全失明；这也是后续最可能出现的写法。
- 建议：把 `TemplateHead/Middle/Tail` 里含 CJK 的段也计入字面量（或显式写明「带插值模板不在口径内」并
  在 4.5 差异簿登记为差额），并补一条对应自证。

**G3（Important，口径表述）**
- 位置：`copy-audit.spec.ts:58`、`:511`、`impl-4.4.md:9`；实证 `src/shared/types.ts:92` +
  `client/behaviors/channel-label.ts:24` + 三个消费点（`config-provider-card.tsx:220`、
  `instance-strip-card.tsx:169`、`instance-dialog.tsx:131`）。
- 证据：扫描面 = `src/client/**`（`spec:153`），而可见中文标签在 `src/shared/`；三包「字面量 0 条」只在
  该面内成立。
- 影响：`178/178` 被当作 req 11.1 的全量读数上报；`R-2-CL-CFG-18` 的判定面是**配置页渲染树**，`src/shared/`
  里的展示常量恰好落在扫描面之外，属于口径差而不是实现缺陷，但读数不带作用域就是虚高。
- 建议：把 spec 注释与回执的表述改为「`src/client/**` 内」；在排除项里补「通道展示名（需求 5.4 定为不翻译）」
  与「宿主侧错误原文」，并在 4.5 差异簿登记一条差额（或把该标签并入字典，二选一由控制器裁定）。

**G4（Suggestion）**
- 位置：`copy-audit.spec.ts:491-497`（分母计数断言）。
- 证据：变异 A 中分母仍 25，仅 `missingZh` 红；换成另一个已存在的键则三条全绿。
- 影响：读数断言只能咬住键数的增减，咬不住「同数替换」这类真实回归。
- 建议：补键集合指纹（排序后拼接的哈希）或按屏/模块分类的读数，仍然保持「读数落盘」的形态。

## 7. 原始读数（自跑）

| 命令 | 读数 | RC |
| --- | --- | --- |
| 三包 `vitest run tests/client/i18n/copy-audit.spec.ts --maxWorkers=1` | cost-panel `14 passed` / od `14 passed` / sn `14 passed`；日志 `94/94`、`59/59`、`25/25`；拼句 `0`、`1（存量 1 / 新增 0）`、`0` | 0 |
| 三包 `vitest run tests/client/i18n/config-page-keys.spec.ts` | 各 `5 passed`（5 键 × zh/en = 10 条/包，合计 30） | 0 |
| `node scripts/check-repo.mjs` | `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` | 0 |
| `pnpm lint` | 输出仅命令行 `$ oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts`（`--format=unix` 零诊断不打印条目） | 0 |

还原核对：五处变异文件 md5 与改前逐字一致（见 §4 表）；`git status --porcelain` 无已跟踪改动
（`git diff --stat` 为空），未提交、未推送、未建分支。
