---
- STATUS: APPROVED
- VERDICT: APPROVED
TASK: 8.3 详情测试（补测票）
REVIEWER: review-8-3
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/review-8.3.log
---

# Review — 任务 8.3 详情测试（补测票）

评审对象：`task-back/impl-8.3.md` + 工作区未提交改动（2 tracked 测试文件、+97 行；`src/` 零改动）。
只读；变异一律 `cp` 备份 → `cp` 还原 → `cmp` 逐字节，全程未用 `checkout/restore/stash/reset`。

## 结论

四条覆盖点的「已覆盖 / 新增」判定**诚实**：实现者给出的 21 处行号我逐条去读，所指断言与自述形态一致；三条「已覆盖」都有实测变异证明其判别力（`M5` 钉住 6.1 的最近刷新时间、`M6` 钉住损坏段操作数、`M2` 钉住打开期间更新），两条新增用例各带来既有 21 例**够不到**的判别面（`M3`、`M4` 各只红新例，既有 1305 例全绿）。
需求 6.1 的五项字段**无漏断**，其中最容易漏的「多实例 `fetchedAt` 取最大值」经 `M5` 实测确认被 `:252` 钉住。
新增用例不含读 CSS 源文本的断言，7 条变异全部为 `AssertionError`（无 `PARSE_ERROR` 冒充红）。六项门禁两轮全绿（RC 全 0），`src/` 零改动、`tasks.md` 勾选未被改动。
`settings.spec.tsx` 的 S3 偶发红**不是**负载下的默认超时过紧，也不是被掩盖的产品竞态，而是测试在「同步点」之前就断言了回滚终态；结论与级别见 §四（Suggestion，一行 `waitFor`）。

## 一、四条覆盖点判定是否诚实（附实测判据）

| # | 覆盖点 | 实现者判定 | 我的实测 | 判定诚实 |
|---|---|---|---|---|
| 1 | 逐实例投影字段（含阈值） | 部分已覆盖（`instance-dialog.spec.tsx:202/226-227/230/238-241/252/271/204/339`）+ 新增 1 例 `:279` | 上述行号逐条读过，断言形态与自述一致（`:226-227` 确为「换值 + 旧值不残留」、`:233-234` 两实例各出各品牌名、`:238-241` 两胶囊取字典、`:339` 确为 `toBe('¥82.40')`）。补 1 例的缺口真实：改前两段里只有一个订阅窗口类实例（另一段为金额类，本就不出阈值行），故「阈值 / 读数取第一条订阅窗口类实例」可全绿 —— `M1`、`M3` 实测各只红新例 | ✅ |
| 2 | 损坏段操作数 | 已覆盖（`:389` 计数口径、`:396` 坏段 `toHaveLength(0)`、`:414/:457` 1 坏 2 好逐段 0、`:461/:463` 反向自证数到脚上 2 钮） | 逐条读过：计数口径是 `button, input, select, textarea, a[href]` 的真实 DOM 计数，不是「不出现某段文字」；反向自证确在同一口径数到 2 个钮。`M6` 往坏段塞一个 `<button>` → 4 个 D3 用例全红，证明这组断言真的咬住写操作数 | ✅ |
| 3 | 打开期间更新 | 同层已覆盖（`:489-511` 读数 80%→12% + `isSameNode`、`:513-529` 新增一家后已有段同一节点）+ 跨层新增 1 例 `sidebar-strip-panel.spec.tsx:684` | 逐条读过；同层两例确有 `isSameNode` 与文本换值（`M2` 实测红）。跨层缺口真实：既有 22 例全部走 `render(<InstanceDialog props/>)`，够不到 store→挂载面→弹层这条路径；`M4`（弹层改读打开时快照）只红 D11、既有 1305 例全绿 | ✅ |
| 4 | 关闭不改配置 | 已覆盖（`:532` 深冻结 + 卸载后再核、`:571` Esc 同口径、跨层 `sidebar-strip-panel.spec.tsx:599` D2） | 读过 `:533-568`：投影 `Object.freeze` 深层冻结、`JSON.stringify` 前后逐字相等、`onRefresh`/`onOpenSettings`/`fetch` 全零调用、卸载后再核一次。断的是「无写 + 投影未被改写」，不是「弹层消失」 | ✅ |

例数口径核对：`instance-dialog.spec.tsx` 现有 22 个 `it(`，其中 1 个是 8.3 新增 → 8.1 交付 21 例，全包 1307 例（=1305+2）与自述一致。

## 二、需求 6.1 五字段逐项对照

| 6.1 字段 | 钉住它的用例（行号） | 断言形态（非恒真判据） | 结论 |
|---|---|---|---|
| provider 名 | `:230`（`:233-234` 两家各出各的品牌名、`:247-249` 未命名不重复品牌名）；新增 `:306-307` | `toBe('Open Code Go')` / `toBe('Command Code')` / `toBe('DeepSeek')` 字面值，逐段 | 已断 |
| 额度类型 | `:230`（`:238-241` 订阅 / 余额两胶囊）；新增 `:320-322` | `toBe(zh[KEY.instanceKindSubscription])` / `…Balance`，两实例对照 | 已断 |
| 额度结论（读数） | `:202`（`:204`、`:220` 三格逐值）、`:330`（`:339` 金额段单格 `¥82.40`）；新增 `:309-310` | `toEqual(['80%','57%','33%'])` 类字面数组 + 换值后旧值不残留 | 已断 |
| 阈值 | `:202`（`:206-207` 旧值、`:222-227` 新值 + 不残留）、`:271`（`:273` 字面文本）、新增 `:314-318` | `toBe(thresholdTextOf(...))` + `toContain('50%')` + `not.toContain('20%')` + 两段互不相等 | 已断 |
| 最近刷新时间 | `:252`（`:255-264`） | 输入序为 `[older 03:05, newer 12:41]`，断言 `latestFetchedAt(...)` 与 DOM `[data-dialog-when]` 都是 `12:41`，另一支全 `undefined` → 破折号。`M5`（把 `latestFetchedAt` 改成取第一条）实测只红本用例：`AssertionError: expected '03:05' to be '12:41'` | 已断（含「多实例 `fetchedAt` 不同 → 取最大值」；见 Suggestion-2 的残余面） |

## 三、变异实验（7 条，全部语法有效、全部 `AssertionError`）

判定面栏的「既有/新增」由红掉的用例名区分；`M1`、`M2` 是复现实现者自述的 M1、M4（用例名与失败数与自述逐字相符），`M3`–`M7` 为我自建的判别实验。

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 |
|---|---|---|---|---|
| M1 | `instance-dialog.tsx:294` | `instance={instance}` → `instance={{ ...instance, thresholds: ordered[0].instance.thresholds }}`（阈值全取第一条） | **新增**「两个订阅窗口类实例各带各的阈值与读数」（仅此一例） | 1 failed / 1306 |
| M2 | `instance-dialog.tsx:151` | `<Fragment key={cell.dimension}>` → `<Fragment key={cell.text}>` | 8.1 D4「注入新读数…」+ **新增** D11 | 2 failed / 1305 |
| M3 | `instance-dialog.tsx:294` | `quota={quotaOf?.(instance.id)}` → 窗口类实例改取「第一条窗口类实例」的读数 | **新增**「两个订阅窗口类实例…」（`expected [ '80%','57%','33%' ] to deeply equal [ '9%','57%','33%' ]`） | 1 failed / 1306 |
| M4 | `sidebar-strip-panel.tsx:47,137-139,157` | 弹层 `instances` 改读打开时 `useRef` 快照（关态时刷新快照） | **新增** D11（`打开期间 store 写入没有反映到弹层: expected '实例甲' to be '实例乙'`） | 1 failed / 1306 |
| M5 | `instance-dialog.tsx:100-104` | `latestFetchedAt` 的 `max` 循环 → 取第一条实例的 `fetchedAt` | `:252`「头部最近刷新时间取各实例 fetchedAt 的最大值…」 | 1 failed / 1306 |
| M6 | `instance-dialog.tsx:198-200` | 损坏分支尾部插入 `<button type="button" data-mut="write">重试</button>` | D3 全部 4 例（`expected <button …> to have a length of +0 but got 1`） | 4 failed / 1303 |
| M7 | `config-provider-card.tsx:218` | 回滚 effect `setAccepted(null)` 改为 `setTimeout(…, 20)` 后执行（仍在 20ms 后收敛） | `settings.spec.tsx` S3（`expected '改坏了' to be '个人'`，与实现者记录的首跑失败信息逐字相同） | 1 failed / 1306 |

要点：
- **无 `PARSE_ERROR` 冒充红**：7 份日志里 `Parse|Transform failed|SyntaxError|Unexpected` 命中 0，失败原因全部是 `AssertionError`（原文见 `review-8.3.log`）。
- **两条新用例各自带来既有用例没有的判别面**：`M3`（读数串值）、`M4`（跨层快照）只红新例，既有 1305 例全绿 —— 若删掉这两条新例，这两类缺陷在测试面上完全不可见。
- **「已覆盖」三条的判别力同样实测**：`M5`→字段 5、`M6`→损坏段操作数、`M2`→打开期间更新（同层 D4 部分）。三条判定不是靠「读起来像」得出的。

## 四、`settings.spec.tsx` S3 偶发失败的结论与级别

**证据链**：
1. 失败形态不是默认超时：实现者日志里该用例耗时 **26ms**、错误为 `AssertionError: expected '改坏了' to be '个人'`（`:909` 的回滚断言），而 `await screen.findByText(...)`（`:906`，默认 1000ms）当时**已成功返回**——若是超时过紧，红的是 `Unable to find an element…` 而非回滚断言。`review-6.2b.md:127-128` 记录的也是同一条消息、同一个行号。
2. 机制定位（读码）：改名失败的回滚是**两步收敛**——`markRow(slot,'error')` 先在一次提交里画出 `role="alert"` 行内提示（此时 `accepted` 仍是乐观名），`config-provider-card.tsx:218-220` 的 `useEffect(… status==='error' → setAccepted(null))` 要在其后的提交里才把名字换回 store 原值。测试在第一步一出现就断言第二步的结果，故存在一个「提示已在、名字未回滚」的可观察中间帧。
3. 实证（`M7`）：把该 effect 的 `setAccepted(null)` 推迟 20ms（终态仍收敛），S3 立刻稳定红，且失败信息与实现者/6.2b 记录的**逐字相同**（`expected '改坏了' to be '个人'`，1 failed / 1306）。即：只要回滚比提示晚一帧，这条断言就会红 —— 这正是偶发红的成因，而非超时。
4. 「偶发」而非「必现」：本机全包连跑 **60 轮**（40 轮静置 + 20 轮 8 线程 CPU 满载压测）**零失败**，说明中间帧窗口极窄、需调度抖动才被观测到。

**结论与级别**：这是**真实的两步收敛时序**（不是 `findByText` 的 1000ms 默认超时过紧），但**不是被测试掩盖的产品竞态**：产品终态确定性收敛（回滚 effect 无条件执行，`error` 行内态无自动清除，见 `cost-panel-settings-card.tsx:155-169`、`config-provider-card.tsx:218-224`），用户侧最多看到一帧（一个提交）的「提示已出、名字仍是新名」，无任何验收项被违反，也不需要产品改动。问题在**测试的同步点**：`:906` 等的是「提示出现」这个中间信号，`:909` 断的却是「回滚完成」这个终态。

- 级别：**Suggestion**（非阻塞）。收口方式一行、不改行为：把 `:909` 的断言包进 `await waitFor(() => expect(cardOf('inst-a').querySelector('[data-instance-label]')?.textContent).toBe('个人'))`。
- **为何不判 Blocker**：Blocker 的口径是「测试在掩盖产品竞态」。此处产品没有需要修的竞态（终态无条件收敛、`M7` 证明改的是收敛时机而非收敛结果），漏出去的只是测试的等待粒度。
- **为何不算「改松断言」**：`waitFor` 断言的仍是**逐字回滚值 `'个人'`**，且超时（1000ms）内不收敛仍会红 —— 比现在的「立刻断言」只严不松（现在的写法对「永不回滚」与「晚一帧回滚」给同一结果，改后对前者必红、对后者必绿）。
- 该文件不在本票文件面、8.3 也未改动它；建议由控制器另立 flaky 登记或在下次触及 `settings.spec.tsx` 时顺手收口。

## 五、还原证明

`cp` 备份 → 变异 → `cp` 还原 → `cmp` 逐字节：

```
cmp /tmp/mut-8-3/instance-dialog.tsx.bak      packages/dsh-cost-panel/src/client/components/panels/instance-dialog.tsx        → CMP_F1_OK
cmp /tmp/mut-8-3/sidebar-strip-panel.tsx.bak  packages/dsh-cost-panel/src/client/components/panels/sidebar-strip-panel.tsx    → CMP_F2_OK
cmp /tmp/mut-8-3/config-provider-card.tsx.bak packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx → CMP_OK
```

`git diff --stat -- packages/dsh-cost-panel/src` = **空**（`git diff --name-only -- packages/dsh-cost-panel/src` 亦为空）；`git status --porcelain -uall` 只剩本票的两处 `M` 测试文件 + `?? task-back/impl-8.3.md`。

## 六、门禁（两轮，各六项）

| 轮次 | typecheck | test | build | lint | fmt:check | check:repo |
|---|---|---|---|---|---|---|
| 基线（变异前） | 0 | 0（1307/1307，50 文件） | 0 | 0 | 0 | 0 |
| 还原后复跑 | 0 | 0（1307/1307，50 文件） | 0 | 0 | 0 | 0 |

无 `-- <name>` 过滤，两轮都是全包（约 1307 例，单轮约 2.5s）。

## 七、机械检查

- `git diff --name-only -- packages/dsh-cost-panel/src` = 空 → **`src/` 零改动** ✅
- `tasks.md`：不在 `git status` 中；`8.3` 仍为 `- [ ]`（未被勾选）✅
- `TBD|TODO|FIXME|HACK|XXX` 于两个改动文件：0 命中 ✅
- `as never`（`R-1-CM-TYPE-2`）：0 命中 ✅
- 明文凭据（`sk-…` 等）：0 命中 ✅
- 新增用例读 CSS 源文本（`cssRuleOf|DIALOG_CSS|STRIP_CSS_SOURCE|readFileSync`）：0 命中 ✅（既有 D0 的源文本断言未改动，属 8.1 遗留，不在本票新增面）
- `aria-modal`：`grep -rn 'aria-modal' packages/dsh-cost-panel/src` = 0 命中；`role="dialog"` 在 `instance-dialog.tsx:279`；该文件无任何 `focus` 调用。`docs/limits/cost-panel.md:54` 登记的三项（无焦点陷阱 / 无 `aria-modal` / 关闭不归还焦点）与代码事实逐项相符 ✅
- `aria-modal` 未补的判断**成立**：`aria-modal="true"` 声明的是「框外内容对 AT 不可用」，而本弹层只对指针成立模态（遮罩拦点击、Esc、点遮罩关），键盘仍可 Tab 进遮罩后的侧栏 —— 此时补属性会造出「AT 视框外为不可用」与「焦点仍能走进去」并存的半真声明。补齐需先定焦点陷阱与焦点还原锚点（属界面行为决策），且 8.3 是测试票、票面不含无障碍面，留待决合理 ✅

## 八、发现清单（无 Critical / 无 Important）

- **Suggestion-1（对应 §四）**：`settings.spec.tsx:909` 的即时断言改为 `await waitFor(...)` 包一层，仍在断言逐字回滚值。S3 的偶发红属测试同步点问题，非产品缺陷。
- **Suggestion-2**：`:252` 用「older 在前、newer 在后」的输入序，故能区分「取第一条」但**区分不了「取最后一条」**（后者的实现同样返回 `12:41`）。一行加固：把 `newer` 放首位、`older` 放次位（`latestFetchedAt` 的入参序随之改），即可把「取末条」也从绿变红。
- **FYI-1（回执小瑕）**：`impl-8.3.md` 内部例数不自洽 —— §一 写「8.1 交付 21 例」「既有 21 例」，§四 却写「既有 22 例的 CSS 源断言未改动」（实测既有 21 例、全文件 22 例含新增）。不影响结论，不改判。
- **FYI-2（文档指向会过期）**：`docs/limits/cost-panel.md:54` 写「建议 8.3 或后续票补齐（焦点陷阱 + `aria-modal`）」，8.3 收口后该指向就过期了；下次触及该文档时把落点改成后续票号（本票按票面不改 `docs/`，正确）。
- **FYI-3（复现口径）**：实现者自述的 M2（`useRef` 快照，`:47,139,159`）与 M3（`key={instance.id-label}`）我未逐字复现，改用等价变异取得同一判别面：M4（打开时快照）红 D11、M2 我这条（`key={cell.text}`，即实现者的 M4）红 D4+D11 —— 与自述的红点集合一致。M1 为逐字复现，用例名与失败数相符。
