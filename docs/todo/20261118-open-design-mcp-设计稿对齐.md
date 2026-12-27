# 已完成：Open Design MCP 设计稿对齐

> 状态：**已完成**（2026-12-08：7 条结论关闭 6、转 C-06 1，`MANUAL_VERIFY_REQUIRED` 全数结账）
> 类型：清单 ｜ 落点：`docs/todo/20261206-补漏清单.md`

> 定位：旧批稿子 `open-design-mcp/` 五屏与设置卡实现的逐项对齐复核（`.kiro/specs/20261116-open-design-mcp/tasks.md` 4.2）。该批稿子 2026-12-07 移出仓（见 `20261206-补漏清单.md` D-01），下面七条里的 `card-*.html` / `components.css` 均指这一批，
> 行号指移出前版本。
> 字段：位置 / 标准值 / 现状 / 影响 / 建议。
> 分类口径：已就地处理且只动文案的不在此登记（稿文案偏离 `zh` 字典的按字典改稿、实现偏离稿的按稿改实现）；已就地处理但**动了稿的结构或样式**的照常登记并标 `MANUAL_VERIFY_REQUIRED`（本票的 #7 即此类）。
> 以下七条全部标 `MANUAL_VERIFY_REQUIRED`（依据 `tasks.md:206`：稿的结构或布局缺陷要标 `MANUAL_VERIFY_REQUIRED` 并登记）：实现侧按已批准契约是对的，改动会越出 4.2 边界（`src/shared/*` 契约禁改、折叠态不写配置归 tasks 3.4、布局面归 1.4），回传控制器裁决是否新增改稿票 / 契约票 / 布局票。

## 1 折叠态「已配置 · 已停用」的操作按钮（MANUAL_VERIFY_REQUIRED）

- **`card-states.html:63-68`**
  - 标准值：`tasks.md:165-166`：「折叠态含状态徽标、一行摘要、测试与展开按钮」+「两态共用同一份状态数据，折叠态不写配置」
  - 现状：稿画「启用」+ 展开开关；实现给「测试」+ 展开开关（`actionsOf`：`hasConfig && idle` → `test/toggle`）
  - 影响：稿与 tasks 3.4 的边界冲突——照稿改实现会引入折叠态写配置
  - 建议：改稿把「启用」换成「测试」；启用开关留在展开态（`card-expanded.html:86-95` 已有）

**结论（2026-12-08）：关闭。** 锚点 `card-states.html:63-68` 属旧批稿子，已随 `308e8a35`（2026-12-07）删 `design/**`（该提交删 `design/` 下 22 个文件）移出仓；当前 OD 页 `02-open-design-mcp.html` 无折叠态（`grep -c 折叠` = 0，三个 `<h2>` 是「插件列表里的一行
/ 包详情页 + 配置节 / 字段几何标注」），实现也已无折叠态（`settings-card.tsx:2-14` 自述三段卡：参数 → 验证 → 状态）。锚点形态与判面均不存在，关闭。

## 2 折叠态「空态」与「连接中」的操作按钮（MANUAL_VERIFY_REQUIRED）

- **`card-states.html:42-44`（空态操作区）、`:110-112`（连接中操作区）**
  - 标准值：`tasks.md:165`：折叠态含「测试与展开按钮」——展开入口恒在；无中止能力时不给「取消」
  - 现状：空态稿只画「粘贴配置」一枚按钮（实现另有展开 chevron）；连接中稿只画「取消」（实现只有展开 chevron；无中止路由与能力）
  - 影响：两屏的展开入口只有一侧有；连接中若照稿删掉唯一按钮该屏将零按钮，与「折叠态恒有展开入口」冲突
  - 建议：两屏各补展开 chevron，并删连接中的「取消」；若后续补中止接口再议恢复

**结论（2026-12-08）：关闭。** 锚点 `card-states.html:42-44`、`:110-112`（空态 / 连接中的折叠屏）同上属已移出仓的旧批稿子；当日 `02-open-design-mcp.html` 只画三块、无折叠屏，实现侧折叠态与「展开 chevron」都不存在（卡为固定三段，无折叠入口）。无承载面，关闭。

## 3 折叠态「连接中 / 已连接」的一行摘要（MANUAL_VERIFY_REQUIRED）

- **`card-states.html:108,129`、`card-collapsed.html:75`**
  - 标准值：稿与字典 `statusConnectingHint`（`正在建立连接 · 端点 {endpoint}`）、`statusConnectedHint`（`已注册 · mcp__open-design__* · 端点 {endpoint}`）、窄屏 `statusConnectedSummary`（`{count} 个工具 · mcp__open-design__*`）
    都要求摘要行给端点数/注册前缀
  - 现状：`StatusView`（`packages/dsh-open-design-mcp/src/shared/server.ts`）只有 `command?`，没有 `endpoint`；实现只能以 `command` 顶替（`summaryOf`），三个字典键成死键
  - 影响：已连接/连接中 的摘要与稿不一致，端点信息在折叠态不可见；三键无法消费
  - 建议：另开契约票给 `StatusView` 增 `endpoint?`，实现按稿取词（窄宽度取 `statusConnectedSummary`）后这三键即可接上

**结论（2026-12-08）：转 C-06。** 字典已去掉端点依赖：`i18n/index.ts:193` `statusConnectingHint` =「正在建立连接 · 稍等片刻，无响应时点「测试」重试」、`:195` `statusConnectedHint` =「可在会话里调用 mcp__open-design__* 的工具」、`:196`
`statusConnectedSummary` 在 `src` 面零渲染；而稿 `02-open-design-mcp.html:186,217,223` 仍画「端点 …」（`grep -n 端点` 三处）。方向反转为**稿落后于字典**（`20261206-补漏清单.md` §1.3 已改判），按 `R-CONFIG-COPY-DICTIONARY` 归 C-06 承接
`StatusView` 不需要加
`endpoint`，本台账不另立契约票。

## 4 结果区三屏的操作行与 `card-expanded.html` 不一致（MANUAL_VERIFY_REQUIRED）

- **`card-testing.html:45-53,75-79,116-120`**
  - 标准值：与 `card-expanded.html:86-95,113-115,116-118` 同一套操作行（保存并注册 / 测试 / 启用开关 / 清除配置）
  - 现状：三屏都缺启用开关与「清除配置」那一行；「测试进行中」屏的「保存并注册」未画禁用态，而实现 busy 时保存/自动填充/开关/清除全程禁用
  - 影响：三屏只示范结果区差异，但读者会以为面板会随结果态增减控件
  - 建议：三屏补齐开关、清除配置与禁用态，或在页内说明「本屏只画结果区差异」

**结论（2026-12-08）：关闭。** 锚点 `card-testing.html:45-53,75-79,116-120` 属已移出仓的旧批稿子；当前 `02` 页没有「结果区三屏」，实现侧结果区是验证段里单独一行、只在点过测试后出现（`R-CONFIG-SECTION-ORDER` 的「测试按钮与状态展示分两行」「结果只在点过之后出现」）
不存在「面板随结果态增减控件」的三屏形态。锚点失效、判面无对象，关闭。

## 5 手机屏的窄屏结构：行序 / 解析预览七项 / 清除配置（MANUAL_VERIFY_REQUIRED）

- **`card-mobile.html:64-108`（整个 `.card-panel`）**
  - 标准值：手机稿与 `card-expanded.html` 是同一套面板内容按窄屏重排
  - 现状：三处结构性缺口：①**行序**——稿把操作拆成三段（自动填充+保存 / 结果区 / 测试+开关）并调换顺序，实现用同一 DOM 顺序 + `.row{flex-wrap}` 自然换行，无窄屏重排；②**缺解析预览七项**——稿没有 `.kv` 键值块，实现 390 宽仍渲染七项（无宽度分支）；③**缺「清除配置」**——稿没有清除按钮那一行，实现照常渲染
  - 影响：390 宽下稿与实现的面板内容与行序都不同，稿无法作为窄屏验收依据；窄屏是否保留七项预览也没有任何定稿
  - 建议：按实现的单列结构重画手机稿（补七项预览与清除配置，行序按自然换行），或另开窄屏布局票给实现补媒体查询重排；属布局面（1.4 / 后续票），本票不改实现

**结论（2026-12-08）：关闭。** 锚点 `card-mobile.html:64-108` 属已移出仓的旧批稿子；当前 `02` 页无手机屏（`grep -c mobile` = 0），实现无宽度分支（同一 DOM + `.row{flex-wrap}` 自然换行），台账原列的三处结构性缺口（行序重排 / 七项解析预览 / 清除配置）随旧稿废止而失去比对对象。窄屏布局票未立，
也不再需要按旧稿立，关闭。

## 6 手机屏的粘贴提示文案（MANUAL_VERIFY_REQUIRED）

- **`card-mobile.html:67` 的 `.hint` vs 实现 `settings-card.tsx` 的 `translate(KEY.hintPaste)`**
  - 标准值：字典里窄屏短版 `hintPasteShort` 与长版 `hintPaste` 并存，取哪一支须稿与实现一致
  - 现状：稿用短版「整段粘贴 Open Design 的 MCP 配置。」；实现没有宽度分支，390 宽仍渲染长版 `hintPaste`
  - 影响：窄屏文案比稿长（两行 vs 一行），`hintPasteShort` 无人消费（此前被错挂在第 5 条的行序归因里）
  - 建议：二选一：①改稿用 `hintPaste`（与实现一致，短版键同批删除）；②另开窄屏文案票给实现补宽度分支（CSS 双 span 或宽度探测）再接上 `hintPasteShort`

**结论（2026-12-08）：关闭。** 字典键 `hintPasteShort` 已删：`grep -rn 'hintPasteShort' packages scripts` = 0（仅本台账与补漏清单两处文档留字）；卡只取 `hintPaste`（单键、无宽度分支），「短版 / 长版二选一」的两支已塌成一支。关闭。

## 7 展开态的就地提示位（本票新增的 `.notice` 改稿，MANUAL_VERIFY_REQUIRED）

- **`card-expanded.html:88`（`.kv` 之后、保存行之前）与 `card-mobile.html:90`（「自动填充 / 保存并注册」行之后）新增 `<p class="notice" role="alert">`；`components.css` 新增 `.notice` 规则**
  - 标准值：`design.md:578` 要求解析失败时「就地展示字段级错误」；`tasks.md:206` 要求稿的结构缺陷标 `MANUAL_VERIFY_REQUIRED` 并登记
  - 现状：稿原本**没有**展开态错误提示位（`card-expanded.html` 原 `.card-panel` 里没有 `role="alert"` 或错误文案位），3.5 的 8 句就地提示（`parseError*` 四类、`detectFailed*` 四支）在稿上无处可放；4.2 按字典补了这一行（PC 屏画字段级校验 `parseErrorInvalidField`、
    手机屏画自动填充失败 `detectFailedEndpointMissing`）
  - 影响：稿的结构与样式被 4.2 改动（新增元素 + 新 CSS 类），越出「只改文案」的授权范围；若不保留，实现将无处显示这 8 句提示
  - 建议：保留本次改稿（控制器已裁定保留），由后续改稿票把 `.notice` 的语义、位置与八支文案的对应关系写进稿的说明；无需改实现

**结论（2026-12-08）：关闭。** 锚点 `card-expanded.html:88`、`card-mobile.html:90` 的 `.notice` 属已移出仓的旧稿；当前 `02` 页 `notice` 与 `role="alert"` 各 0 命中（`grep -c` 各 0），且实现侧 `parseError*` 四键已删（`i18n/index.ts:154-157`
注记），只剩 `detectFailed*` 四支由字段行就地提示（`SettingsFieldRow` 的 `invalid` / `hint`）承载。「把 `.notice` 语义写进稿说明」的后续改稿票因旧稿废止、新稿无该节点而不再需要，关闭。

**结账口径（2026-12-08）**：7 条结论为——**关闭 6、转 C-06 1、改期 0、仍待办 0**；每条都落到「关闭 / 转出」，`MANUAL_VERIFY_REQUIRED` 的未结存量 = 0。条目标题里的标记作历史刻度保留，不再作未结项计数。
