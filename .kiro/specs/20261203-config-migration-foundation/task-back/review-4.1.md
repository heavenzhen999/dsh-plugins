---
STATUS: DONE
VERDICT: FAIL
TASK: 4.1 成本面板配置页与运行期断言
RC: 0
EVIDENCE: task-back/review-4.1.md
---

# 任务 4.1 评审回执

评审对象：`tasks.md:211-218`（4.1 成本面板配置页与运行期断言，_Requirements: 3.1, 7.3, 7.5, 10.2, 12.1_）。
实现回执：`task-back/impl-4.1.md`（控制器代写；实现本体在工作树里）。
证据来源：自读实现与测试文件、自跑四包测试与 `check-repo`、自做变异复核；回执只作线索，不作证据。
变异纪律：`cp → 改 → 跑 → cp 回 → md5 比对`（本工作树里实现文件本就带未提交改动，故不对其使用 `git checkout --`）。

## 裁决

**FAIL。**

四组要求里三组成立且判据咬得住（弹窗、凭据遮蔽、行关形态的承接），第 1 组
「停用态快照非空、字段取值等于已保存值、非启用字段可编辑」的第三个子句
**「非启用字段可编辑」在四包范围内没有任何可执行判据**——变异实测四包全绿（见 §2 变异 B），
属"验证无效"，按评审口径必须 FAIL。其余两处为回执证据不全与承接表述问题，不单独构成 FAIL。

## 1. 逐条要求的证据

### 1.1 停用态快照非空、字段取值等于已保存值、非启用字段可编辑（需求 7.5）

| 子句 | 落点 | 用例名 | 断言读的是什么 | 判 |
| --- | --- | --- | --- | --- |
| 非空 + 取值 = 已保存值 | `packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx:300` | 「启用字段为假时仍按已保存取值成页（插件停用不改配置页的可读性）」 | `calls[0].state.status === 'ready'`；`state.value` 全等 `{ enabled: false, threshold: 42 }`。夹具 `FIELD_DEFAULTS` 是 `{enabled:true, threshold:80}`（同文件 `:93`），`threshold:42` ≠ 默认 80，故这条**能区分"读已保存"与"读默认"** | PASS |
| 非启用字段可编辑 | 无 | — | 全仓没有任何用例在 `enabled: false` 快照下断言"非启用字段仍可编辑"。唯一相邻的两条：`:543`（「回退分支没有写入通道但字段仍须可编辑：状态位取真」）判的是**命名空间不可用**分支（需求 3.4）；`:379`（「不整页只读：不可用分支里卡的 `edit` 改得动草稿」）同样是不可用分支 | **FAIL** |
| 本包（cost-panel）对「停用态」的判据 | 无 | — | `config-fields.ts` 的 `CONFIG_FIELDS` 只有 `refreshMs`（无 `enabled` 字段），本包配置页无法表达"启用字段为假"这一形态；回执据以支撑的 `settings.spec.tsx:1188`（G2）判的是"缺命名空间仍成页"，`:1205`（G2b）判的是"默认快照 + 就绪分支"，都不是停用态 | 见 §3 F2 |

### 1.2 行关且启用字段为真时的禁用与就地提示（桩喂「行关」）

本包配置项无启用字段，该形态在 cost-panel 无承载对象——回执 CONCERNS 1 的这一步陈述经核实为真
（`packages/dsh-cost-panel/src/client/components/settings/config-fields.ts` 的 `CONFIG_FIELDS` 只有 `refreshMs`）。
判据落在有承载对象的包与其共享面：

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `packages/dsh-open-design-mcp/tests/client/components/settings/parameters-section.spec.tsx:328` | 「行关且启用草稿为真：启用字段禁用，说明位就地换成『先在插件列表里启用』」 | 开关 `disabled === true`；行内 `[data-settings-field-hint]` 文本 === `zh[KEY.hintPluginRowOff]`；行文本不含原说明；原文编辑区 `disabled === false`（禁用只锁启用行）；`actions.edit` 零调用 |
| `…:345` | 「行关但启用草稿为假：不呈现行关形态（仍可编辑，说明仍是启用说明）」 | 开关 `disabled === false`；行文本含原说明、不含行关提示 |
| `…:356` | 「行开（缺省）且启用为真：不呈现行关形态」 | 开关 `disabled === false`；行文本不含行关提示（防形态串到常态） |
| `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx:383` | 「行级 disabled 同时作用到控件与复位按钮」 | 控件 `disabled` 与复位按钮 `disabled` 同为真 |

### 1.3 两处弹窗都由宿主弹窗组件承载，且不在配置条目子树内（需求 10.2）

**回执只引了实例详情一处（`instance-dialog.spec.tsx`），新增实例那处的证据行号漏引。** 两处都真实存在：

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `packages/dsh-cost-panel/tests/client/components/panels/instance-dialog.spec.tsx:664` | M1「渲染树里是宿主弹窗节点（aria-modal + portal 到 body + className 透传）」 | `aria-modal === 'true'`；`className` 含 `dialogCss.sheet`；`parentElement.parentElement === document.body`；`[data-instance-dialog]` 为 null（自绘标记退场） |
| `…:677` | M2「不落在配置条目子树内：挂在 `[data-plugin-config]` 里渲染，弹窗仍门户到配置条目之外」 | 条目子树 `querySelector('[role="dialog"]')` 为 null；`entry.contains(sheet)` 为 false；`sheet.closest('[data-plugin-config]')` 为 null |
| `…:697` / `…:708` | M3 Esc 关闭一次 / M4 遮罩点击关闭一次 | `onClose` 恰 1 次；点卡片内部 0 次 |
| `packages/dsh-cost-panel/tests/client/components/settings/add-provider-dialog.spec.tsx:723` | M1（新增实例弹窗） | 同上：`aria-modal`、portal 到 body、`[data-add-dialog]` 为 null |
| `…:734` | M2（新增实例弹窗） | 同上：条目子树内零 dialog、`closest('[data-plugin-config]')` 为 null |
| `…:748` / `…:755` | M3 Esc / M4 遮罩点击 | `onCancel` 恰 1 次；点卡片内部 0 次 |

### 1.4 凭据字段默认遮蔽并可切换（需求 12.1）

本包无凭据输入面——回执的陈述经核实为真（`docs/limits/cost-panel.md:30`「设置卡、实例卡与新增弹窗都**不提供**凭据输入控件」；`src/client/components/settings/` 下只有 `secretConfigured/Show/Hide` 等取词键）。
遮蔽能力在共享字段行，判据成立（变异 C 实测红）：

| 文件:行 | 用例名 | 断言读的是什么 |
| --- | --- | --- |
| `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx:707` | 「apiKey 只靠字段名也默认遮蔽并可切换」 | `usesSecretControl()` 为真；`host.textContent` 不含明文；切换按钮文案「显示」；点切换后 `onEdit` 零调用、`[data-host-value-field]` 的 `data-text` 才是明文 |
| `…:684` | 「凭据遮蔽同时看已保存取值与草稿文本：任一侧命中都走遮蔽控件」 | 两个命中面各自单独即可触发遮蔽 |
| `…:781` | 「只读项命中时遮蔽文本并给切换节点，切换不触发 `onEdit`」 | 只读项 `[data-settings-secret-masked]` 在；切换节点不带 `data-settings-reset`；切换后文本出现明文、按钮转「隐藏」 |

## 2. 变异复核记录

三处变异均按「cp 备份 → 打卡片/组件 → 跑测试 → cp 回 → md5 比对」执行，还原后 md5 与改前逐字节相同。

### 变异 A：停用态（`enabled === false`）回退默认值

- 改了什么：`packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx` 的 `FormConfigPage`，在
  `unavailable` 分支后追加一条早退——已保存 `enabled === false` 时改渲染 `DefaultValuesPage`（即"停用就回落默认值"，
  需求 7.5 明令禁止的形态）。
- 哪条红了：`plugin-config-page.spec.tsx:300`（「启用字段为假时仍按已保存取值成页」），读数
  `Test Files 1 failed | 22 passed (23)`、`Tests 1 failed | 322 passed (323)`。
- 同时读数（同一变异下其余三包）：`dsh-cost-panel` 81 files / **2040 passed**、`dsh-open-design-mcp` 24 files /
  **302 passed**、`dsh-session-notification` 16 files / **239 passed**——**本包（成本面板）对该契约零判据**。
- 还原：md5 回到 `0ae8e23a283b678fbcef15a704c7f525`，四包复绿（见 §4）。

### 变异 B：停用态下把非启用字段一并锁成只读

- 改了什么：同文件把卡状态位改成
  `writable: shell.writable && (snapshot.value as {enabled?:unknown}|undefined)?.enabled !== false`。
- 哪条红了：**没有**。`dsh-plugin-shared` 23 files / **323 passed**、`dsh-cost-panel` 81 files / **2040 passed**、
  `dsh-open-design-mcp` 24 files / **302 passed**、`dsh-session-notification` 16 files / **239 passed**，四包全绿。
- 结论：任务 4.1 第 1 组的「非启用字段可编辑」**没有可执行判据**——把停用态页面整体锁成只读，测试面毫无反应。
- 还原：md5 回到 `0ae8e23a283b678fbcef15a704c7f525`，四包复绿。

### 变异 C：关闭凭据遮蔽（4.1 第 4 组的判据强度复核）

- 改了什么：`packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx` 可编辑文本行的
  `const secret = …` 改为 `false`（先试过只改只读分支的 `masked`，只红 2 条、不足证，故改到编辑面）。
- 哪条红了：5 条，含 `:707`「apiKey 只靠字段名也默认遮蔽并可切换」与 `:684`「凭据遮蔽同时看已保存取值与草稿文本」；
  读数 `Test Files 1 failed | 22 passed (23)`、`Tests 5 failed | 318 passed (323)`。
- 还原：md5 回到 `1d4ad95bf306f59f157d86777ed7a324`，shared 复绿（323 passed）。

## 3. 发现的问题

### F1（Critical）「非启用字段可编辑」没有可执行判据

- 位置：`packages/dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx:300`（该条只判 `status` / `value` / 保存键计数，不含编辑面）；对照 `design.md:526` 与 `tasks.md:212` 的第 1 组第三子句。
- 证据：变异 B（`enabled === false` 时把 `writable` 置假）下四包读数为 323 / 2040 / 302 / 239，**全绿**。
- 影响：需求 7.5 的"停用态仍可读"落地时，一旦有人把"停用 → 整页只读"当成合理行为（这恰好是 7.5 的反面），
  现有测试一条都不会红；配置页在插件停用后变成不可编辑这一回归可以无声上线。
- 建议：在 `:300` 这条或紧邻新增一条，两条判据任选其一（建议两条都加）：
  ① 断言 `calls[0].state.writable === true`（停用态下仍可编辑）——最小改动；
  ② 用 `registerPage` 挂载、在 `enabled:false` 快照下点一次非启用字段的编辑，断言草稿变脏（与 `:379` 同形，但快照改成 `ready + enabled:false`）。
  并把 `:300` 的标题思路沿用："停用不改配置页的可编辑性"。

### F2（Important）成本面板本包对「停用态」零判据，任务 4.1 的第一组实际挂在共享包的合成字段面上

- 位置：`packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx:1188`（G2）/ `:1205`（G2b）。
- 证据：变异 A 下 cost-panel 2040 全绿；G2 判的是 `unavailable` 回退分支（需求 3.4），G2b 判的是默认快照就绪分支，
  且 G2b 的断言是 `select.value === String(CONFIG_DEFAULTS.refreshMs)`——夹具的已保存值**就是**默认值，
  无法区分"读已保存"与"读默认"。另：`settings.spec.tsx` 全文没有 `makeScope({ user: … })` 形态的夹具，
  即本包配置页从未渲染过"已保存值 ≠ 默认值"的刷新频率。
- 影响：任务 4.1 的主体是"成本面板配置页"，但该页的"读到已保存值"这一半只由共享包用合成字段
  （`threshold:42`）间接证明；本包层面的回归（例如卡改成渲染 `spec.defaultValue`）不会被本包测试发现。
- 建议：给本包补一条"非默认已保存值成页"的用例——`makeScope({ user: { refreshMs: 600_000 } })`，断言刷新频率下拉
  `value === '600000'`、零写入；这条同时可作为 F1 修复在本包的落点。

### F3（Suggestion）回执漏引"新增实例弹窗"的证据行号

- 位置：`task-back/impl-4.1.md` §1 表第三行；实际证据在 `packages/dsh-cost-panel/tests/client/components/settings/add-provider-dialog.spec.tsx:723/734/748/755`。
- 证据：该文件 M1–M4 四条与 `instance-dialog.spec.tsx:664/677/697/708` 同形，回执一条都没引。
- 影响：断言存在，结论不受影响；但"两处弹窗"只给出一处的行号，审阅者无法从回执核到第二处，容易误判为漏做。
- 建议：回执表第三行补上 `add-provider-dialog.spec.tsx:723（M1）、:734（M2）、:748（M3）、:755（M4）`。

### F4（Suggestion）「凭据遮蔽」组的行号正确但缺一条"零凭据控件"的反向自证

- 位置：`packages/dsh-cost-panel/src/client/components/settings/`（无凭据输入面）。
- 证据：回执 CONCERNS 3 说"本包以零 `type=\"password\"` 控件的方式满足"，但没有对应用例；实际是借 `docs/limits/cost-panel.md:30` 的文档陈述与源码阅读成立。
- 影响：不构成缺口（需求 12.1 在本包无对象），但"本包没有凭据面"是可机械判定的，缺一条就少一层保险。
- 建议：4.4（文案与凭据面核对）里补一条断言：渲染本包配置页后 `document.querySelectorAll('input[type="password"], [data-settings-secret-toggle]')` 为空。

## 4. 读数（自跑，原始计数）

基线（变异前）与收口（全部还原后）各跑一遍，读数一致：

| 命令 | 读数 | RC |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | `Test Files 81 passed (81)` / `Tests 2040 passed (2040)` | 0 |
| `pnpm -C packages/dsh-open-design-mcp test` | `Test Files 24 passed (24)` / `Tests 302 passed (302)` | 0 |
| `pnpm -C packages/dsh-session-notification test` | `Test Files 16 passed (16)` / `Tests 239 passed (239)` | 0 |
| `pnpm -C packages/dsh-plugin-shared test` | `Test Files 23 passed (23)` / `Tests 323 passed (323)` | 0 |
| `node scripts/check-repo.mjs` | `check:repo通过（扫描 23 段 / 9 包（插件包 8 + 源码直出共享库 1））` | 0 |

还原核对（逐字节）：实现文件的 md5 全部回到改前取值——`open-design-mcp-settings-card.tsx`=9c9a9348…、
`fields.ts`=f8922c69…、`notifications-section.tsx`=1d841afb…、`plugin-config-page.tsx`=0ae8e23a…、
`settings-field-row.tsx`=1d4ad95b…。本次评审只新增本文件，未改实现文件、未提交、未推送、未建分支。

## 5. 一句话

四组里三组判据咬得住，第 1 组的「非启用字段可编辑」在四包范围内一条判据也没有（变异 B 全绿），
且本包自身对「停用态」零判据——`FAIL`，补两条用例（`writable` 为真 + 非默认已保存值成页）即可转 `PASS`。
