RC=0 ｜ 失败清单=无 ｜ 原始日志：`task-back/validate-full.log`（首行 RC + 末行退出码）｜ 冒烟日志：`task-back/smoke.log`（RC=0）

# 特性级校验报告 · 20270101-prompt-hub-simplify

- 被校验实现：1.1、2、3、4、5.1–5.3、6.1–6.2、7.1–7.2；代码提交 `90ae2c2`（功能实现）与 `0bb8c09`（高度重算修复）；总基线 `3043759..0bb8c09`。
- 证据采集：2027-01-02，worktree `auto-fd667077`；修复后全量门禁由提交 `0bb8c09` 的钩子基于最终代码/测试/文档运行并 15/15 通过；`pnpm smoke` 基于同一构建产物执行 RC=0；真实宿主修复后复验于 11:35–11:38 +08:00 在独立实例 50920 用 `0bb8c09` 同一构建产物完成。
- 结论：**`GO`**。自动化套件、运行时冒烟、实现/测试/文档三处契约一致性与设计对齐均通过；需求 1.3/1.4 的高度重算缺陷已修复并经真实宿主复验通过，需求 3.4 已补验闭环。原生桌面 4.1–4.4 未单独实测的事实保留在 §1.3 与限制中；用户明确浏览器层面通过即可设定为通过，故按浏览器层面验收判为 `GO`，交付本次特性。
- 未满足需求 ID（按特性级校验口径）：**无**（原生桌面 4.1–4.4 按用户裁决以浏览器层面验收，不冒充原生桌面实测）。
- 需求满足统计：37 条验收标准中，**37 条满足**（其中 4.1–4.4 以用户接受的浏览器层面证据验收，原生桌面未单独实测）、**0 条未通过**、**0 条部分满足**、0 条自动化失败。

## 1. 全量证据（同一份证据只跑一次）

### 1.1 全量套件与仓库门禁

| # | 命令 | RC | 关键读数 |
| --- | --- | --- | --- |
| 1 | `pnpm check:all` | 0 | 15/15 项通过：lint、fmt:check、check:repo、check:pkg、check:code、check:docs、check:test、check:host、check:client、check:config、check:gov、check:rule-cases、typecheck、test、build |
| 2 | 全量 `test`（包含在 #1 内） | 0 | 9 个包、304 个测试文件、6247 个用例全部通过；prompt-hub 30 文件 / 720 例；dsh-plugin-shared 22 文件 / 331 例 |

原始输出：`task-back/validate-full.log`（852 行，首行 `RC=0 ｜ 失败清单=无`，末行 `退出码：0`）。各包读数：dsh-plugin-shared 22/331、dsh-cost-panel 90/2142、dsh-figma-mcp 21/494、dsh-git-worktree 44/917、dsh-open-design-mcp 24/303、dsh-open-in-editor 40/777、dsh-prompt-hub 30/720、dsh-session-notification 24/457、dsh-ui-plus 9/106（文件数/用例数）。

### 1.2 运行时冒烟

| 命令 | RC | 关键读数 |
| --- | --- | --- |
| `PATH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin:$PATH" pnpm smoke` | 0 | dsh 0.4.0-rc.2；临时 DSH_HOME 与仓内 profile 隔离；产物齐全 8 个 bundle 包；8 个条目均在 roster；服务启动 `http://127.0.0.1:53272`；**零未激活条目**；根路径 HTTP 303 |

原始输出：`task-back/smoke.log`（13 行，首行 `RC=0 ｜ 失败清单=无`，末行 `退出码：0`）。说明：默认 PATH 无 dsh CLI 时失败是环境前置；将宿主自带 CLI 加入 PATH 后取得上表 RC=0。

### 1.3 真实宿主验证结论与缺口

来源：`task-back/host-verification-result.md`（首轮 6.1/6.2 回执与独立评审 `review-6.1.md`/`review-6.2.md` 均 APPROVED；2027-01-02 10:54–11:04 修复前补验见该文件「2027-01-02 修复前补验（独立实例 51709，确认高度重算缺陷）」；修复后复验见「2027-01-02 修复后复验（独立实例 50920）」；修复提交 `0bb8c09`）。修复后复验环境：独立临时 `DSH_HOME`（由 `~/.dsh-plugins-workspace` 克隆）、profile `web`、端口 50920；8 个 worktree 插件经 `link:` 协议安装；DSH 0.4.0-rc.2；HeadlessChrome 159，初始视口 1200×813。

- 首轮已实测通过（真实网页端/隔离 profile）：浮层同宽锚定、内容区滚动、三档视口高度与窗口缩放、与 slash 菜单共存、关闭/Esc/外点/回焦/重开保留筛选；网页端单节点、跨节点、代码块、表格、跨来源不出现、动作位于引用胶囊及与引用动作并存可点、滚动隐藏与清选区/Esc/外点清理、成功/失败收尾、开关实时挂摘、禁用 `message-quotes` 时静默缺席、无自绘浮标/网页右键入口；桌面分支模拟（在真实 Web 宿主注入 `window.dshDesktop`）的出现/保存/失败保留/空选区与跨来源不出现/无胶囊动作。
- 需求 3.4 已补验闭环：
  1. **8100 码点长选区真实手势**：构造 8100 个「长」字符（`scrollHeight=4625,clientHeight=737`）；真实点击首字符、滚轮滚到底（`scrollTop=3888`）、Shift 点击末字符右缘后 `selection.toString().length=8100`（anchor=0, focus=8100），胶囊与动作 `visibility=visible`。真实点击动作后提示「已存为提示词 / 已截断为前 8000 字符」（`role=status`）、选区清空、胶囊与动作移除、浮层未打开、草稿未变，条目 29→30；新条目 title 为 40 个「长」、body 为 8000 个「长」、`source` 仅 `capturedAt`。
  2. **与其它次级动作共存**：隔离 profile 临时装入测试专用提供者 `@rv-test/dsh-selection-coexist-probe`（order 150，id `rv-other-selection-action`）；真实选区下胶囊按 order 为「引用文本 / 其它动作探针 / 存为提示词」。真实点击探针后 `{clicks:1,textLength:80,hasClearSelection:true,hasDismiss:true}` 且选区仍 44 字符、本包动作仍可见；随后点击本包动作保存成功（条目 30→31）。测试提供者是测试夹具，不等同生产第三方插件，但已是宿主 `conversation.chat.selection-actions` 的真实第二提供者。
- **需求 1.3 / 1.4 修复与真实宿主复验（`0bb8c09`）**：
  - 修复前已确认失败：Greeting 紧凑卡片 `h=116, top=398.5` 打开面板 `maxHeight=378.5px, top=12, bottom=390.5, gap=8`，保持打开输入 6 行草稿后卡片 `h=212`，面板 `bottom=342.5` 但 `maxHeight` 未重算（仍 `378.5px`），`top=-36` 越出视口。根因：宿主 `useAnchoredMaxHeight` 的 `useLayoutEffect` 依赖 `[ref,cap,signal,margin]`，不观察卡片尺寸；本包只传 `snapshot.open` 布尔值，输入态变化不改变 `signal`。
  - 修复：`PromptHubOverlay` 改为订阅完整宿主输入快照（`useInput` 返回 `InputState` 本身）并作为 `heightSignal` 交给 `PromptHubPanel`；面板在打开时以该快照（缺省 `true`）、关闭时以 `false` 作为宿主人 hook 的 `signal`（`const recomputeSignal = snapshot.open ? (heightSignal ?? true) : false`）。宿主 hook 因此在草稿/附件/提交态等输入快照换引用时重新收口；未新增探针、`ResizeObserver`、window 监听或 portal（需求 1.6 保持）。新增 overlay 行为测试先失败（输入快照变化前后信号均为 `true`），修复后通过；源码守卫同步。
  - 修复后 Greeting 复验：保持面板打开输入 6 行草稿，card `h=212, top=350.5`，panel `top=12, bottom=342.5, maxHeight=330.5px, gap=8, withinViewport=true`；8 行草稿 card `h=260, top=326.5`，panel `top=12, bottom=318.5, maxHeight=306.5px, gap=8`；收起为短草稿后 card 回 `h=116`，panel 回 `top=12, bottom=390.5, maxHeight=378.5px, gap=8`；展开态关闭后重开仍 `maxHeight=306.5px, top=12, gap=8`，焦点回搜索框。
  - 修复后窗口缩放（8 行草稿、card `h=260`）：1000×800 下 card `top=320,h=260`，panel `top=12, bottom=312, maxHeight=300px, gap=8`，withinViewport、无横向溢出，content `clientHeight=252,scrollWidth=clientWidth=705`；1200×450 下 card `top=145,h=260`，panel `top=12, bottom=137, maxHeight=125px, gap=8`，withinViewport、无横向溢出，content `clientHeight=77`。
  - 修复后消息会话：card `h=100` 时面板 `maxHeight=663px, top=12, bottom=675, gap=8`；保持打开输入 8 行后 card `h=260, top=523`，panel `top=12, bottom=515, maxHeight=503px, gap=8, withinViewport=true`；构造会话可滚动后真实滚轮滚动 `scrollTop 0→38`，card `top 523→501`，panel `bottom 515→493, top=12, maxHeight 503→481px, gap=8`，仍在视口内且面板内容 `scrollTop=0`。
  - 说明：真实宿主本轮未单独操作附件上传；组件测试已用完整输入快照换引用覆盖草稿变化与 `attachmentIds` 变化。高度重算依赖宿主 `InputState` 覆盖所有导致卡片高度变化的状态；若宿主新增不经 `InputState` 发布且不触发 resize/scroll 的卡片高度变化，仍可能滞后（登记为限制，不冒充已验证）。
- **原生桌面未单独实测（用户接受浏览器层面验收）**：需求 4.1–4.4 的原生桌面 Electron 右键出现/保存/成功清理/失败保留/空选区与跨来源不出现、不注册 capsule action/无独立浮标/双端互斥/桌面端开关实时挂摘，本轮未在原生桌面 Electron 中操作（只启动 Web 页面）。已有真实 Web 宿主桌面分支模拟与 jsdom 单测通过，但不等同原生桌面实测；用户明确「浏览器层面通过的话，你就可以直接设定为这个，通过了够了好吧」，故按浏览器层面通过验收，不再将原生桌面未单独实测作为交付阻塞项，限制仍如实保留。
- 判定：修复后确认失败项已清零，需求 1.3/1.4 与 3.4 均有真实宿主正面证据；4.1–4.4 的浏览器层面证据（桌面分支模拟 + 单测）按用户裁决接受；本报告判定为 `GO`。

## 2. 需求覆盖矩阵（逐条需求 ID）

> 测试位列到文件与关键用例组；完整结果见 `task-back/validate-full.log`。实现位路径相对 `packages/dsh-prompt-hub/`（共享包条目另注）。

| 需求 | 状态 | 实现位 | 测试位 / 证据位 |
| --- | --- | --- | --- |
| 1.1 | 满足 | `src/client/components/panels/prompt-hub-overlay.tsx`、`prompt-hub-panel.tsx`、`prompt-hub-panel.module.css`、`register.ts` | `tests/client/components/panels/prompt-hub-panel.spec.tsx`（就地渲染/根节点行内 maxHeight）、`prompt-hub-overlay-source.spec.ts`（CSS 底边贴卡片 8px）、`register.spec.ts`（overlay 槽元数据）；真实宿主 6.1「同宽锚定」通过 |
| 1.2 | 满足 | `prompt-hub-panel.tsx`（仅按 `snapshot.open` 渲染）、`prompt-hub-overlay.tsx`（去探针） | `prompt-hub-panel.spec.tsx`「关闭态不渲染…开启后出现」「没有几何对象时照常渲染」、`prompt-hub-overlay-source.spec.ts`「删除旧锚点测量与无几何不渲染分支」、`prompt-hub-overlay.spec.tsx`「无探针」 |
| 1.3 | 满足（修复后复验） | `prompt-hub-overlay.tsx` 订阅完整输入快照并作为 `heightSignal` 传给面板；`prompt-hub-panel.tsx` 以打开时的输入快照/关闭时 `false` 作 `useAnchoredMaxHeight` 的 `signal`，`style={{ maxHeight }}`，`.content { overflow-y:auto }` | `prompt-hub-panel.spec.tsx` 高度收口 5 例、`prompt-hub-overlay-source.spec.ts` 高度上限与输入快照信号守卫、`prompt-hub-overlay.spec.tsx` 草稿/附件变化换信号回归；修复后真实宿主：打开期间卡片 `h=116→212→260` 时面板 `maxHeight 378.5→330.5→306.5px`，收起回 `378.5px`，均 `top=12,gap=8` 在视口内（§1.3） |
| 1.4 | 满足（修复后复验） | `prompt-hub-overlay.tsx` 高度信号来自宿主 `useInput` 完整快照；`prompt-hub-panel.tsx` 宿主 hook `signal`、`prompt-hub-panel.module.css` 槽内 absolute | `prompt-hub-panel.spec.tsx`「高度跟随 hook 值变化」、`prompt-hub-overlay.spec.tsx` 输入快照换信号回归；修复后真实宿主：6/8 行展开、收起、展开态重开、1000×800 与 1200×450 视口缩放、消息会话卡片 `h=100→260` 与会话滚动 `scrollTop 0→38` 全部随动，无越界/横向溢出（§1.3） |
| 1.5 | 满足 | `prompt-hub-panel.module.css`（absolute、`z-index:90` 低于宿主菜单 100）、`register.ts` overlay order 12 | `prompt-hub-overlay-source.spec.ts`「层级低于宿主同槽 slash 菜单（100）」；真实宿主 6.1「与 slash 菜单同槽共存」「不被输入卡片裁切」通过 |
| 1.6 | 满足 | 删除 `src/client/behaviors/panel-anchor.ts`、`prompt-hub-overlay.module.css`；`prompt-hub-overlay.tsx` / `prompt-hub-panel.tsx` 去探针/portal/几何分支 | `prompt-hub-overlay-source.spec.ts`「没有探针 div/锚点实例」「不再有探针样式表与 portal 出口」「没有 portal 出口」；`prompt-hub-panel.spec.tsx`「不经 portal」「无 data-panel-placement / data-prompt-hub-surface」；`pnpm check:all` 与文件删除 |
| 1.7 | 满足 | `prompt-hub-panel.tsx`（Esc/外点/焦点循环/回焦）、`behaviors/panel-state.ts`（关闭清 form、保留筛选） | `prompt-hub-panel.spec.tsx`（焦点与关闭语义 6 例、重开保留筛选初值、插入/覆盖提示复位）、`panel-state.spec.ts`、`register.spec.ts`（回焦优先公开输入面、回退触发按钮）；真实宿主 6.1「关闭/Esc/外点/回焦/重开语义」通过 |
| 2.1 | 满足 | `src/client/components/panels/clip-selection-action.ts`、`prompt-hub-clip-action.tsx`（selection 变体）、`prompt-hub-clip-action.module.css`（`.pillAction`）、`register.ts` | `tests/client/components/panels/clip-selection-action.spec.ts`（槽元数据/props 透传）、`prompt-hub-clip-action.spec.tsx`（selection 变体 testid/样式/流程）、`tests/index.spec.ts`「网页端只注册引用胶囊动作」；真实宿主 6.2「单节点选区出现动作」「动作位置/顺序、与引用动作并存可点」通过 |
| 2.2 | 满足 | `clip-selection-action.ts`（仅经 `slots.inject`/`register`，无 DOM 探测）、`behaviors/shares.ts` | `clip-selection-action.spec.ts`（槽未挂载不注册不抛错、disposer 幂等、不读运行时判定与宿主 DOM）、`index.spec.ts` 网页端无自持监听/无自绘节点；真实宿主 6.2「禁用 message-quotes 时静默缺席无报错」通过 |
| 2.3 | 满足 | `clip-action-capture.ts`（`buildClipDraft`/`buildClipCapture`/`createClipCapture`）、`prompt-hub-clip-action.tsx`、`client/index.ts` | `tests/client/components/panels/clip-action.spec.tsx`（标题/截断/成功提示/刷新/不改草稿）、`prompt-hub-clip-action.spec.tsx`（读取/保存/收尾）、`index.spec.ts`「网页端点击动作…成功提示并刷新」；真实宿主 6.2「常规选区保存结果」通过；2027-01-02 补验：8100 码点长选区真实手势保存/截断提示/清理通过（§1.3） |
| 2.4 | 满足 | `clip-action-capture.ts`（`buildClipCapture` 角色 null 不写 role 键，写 `capturedAt`） | `clip-action.spec.tsx`「角色判不出时 source 里没有 role 键」「source.capturedAt 取时钟」；`index.spec.ts` 两端共同 `saveClipText`；真实宿主 6.2 多次记录 `source.capturedAt` 通过 |
| 2.5 | 满足 | `prompt-hub-clip-action.tsx`（成功仅 true 时 clearSelection/dismiss、失败保持）、`clip-action-capture.ts`（失败通知） | `prompt-hub-clip-action.spec.tsx` 点击流程（成功各一次、失败不调用、readText 空 dismiss、busy 防重、拒绝按失败）、`index.spec.ts`「网页端点击动作失败：保留胶囊与选区…」；真实宿主 6.2 成功/失败保留通过 |
| 2.6 | 满足 | `src/client/index.ts`（`attachGatedSlot` 按 `clipButtonEnabled` 挂摘）；`settings/fields.ts` | `tests/index.spec.ts`「剪藏开关实时摘挂（网页端）…不影响提示词按钮」「（桌面端）」、`switches.spec.ts` 保存后实时读取；真实宿主 6.2「开关实时挂摘且不影响提示词按钮」通过 |
| 2.7 | 满足 | `src/client/index.ts`（`isDesktopRuntime()` 单一分支，网页端不调桌面入口）、`clip-selection-action.ts` | `tests/index.spec.ts`「网页端只注册引用胶囊动作：无桌面交互、无自绘浮标、无自持选区/滚动监听」「桌面端只注册右键交互与 keyed surface…」；真实宿主 6.2「网页端无自绘浮标、无右键入口」通过 |
| 3.1 | 满足 | `prompt-hub-clip-action.tsx`（只经 `readText()`）、`clip-selection-action.ts`、`prompt-hub-clip-action.module.css` | `prompt-hub-clip-action.spec.tsx`（readText 守卫/onClip 入参）、`clip-selection-action.spec.ts`（owner props 透传）、`index.spec.ts` 网页端点击建档；真实宿主 6.2「跨多个文本节点」「代码块」「表格」保存正文与宿主文本一致通过 |
| 3.2 | 满足 | `clip-selection-action.ts`（只依赖宿主槽/道具，不探查）、`prompt-hub-clip-action.tsx` | `clip-selection-action.spec.ts` fail-open、`index.spec.ts` 网页端无自持监听；真实宿主 6.2「跨来源选区不出现」「禁用 message-quotes」通过 |
| 3.3 | 满足 | 宿主胶囊生命周期 + `prompt-hub-clip-action.tsx`（不持 document 监听）、`clip-selection-action.ts` disposer | `prompt-hub-clip-action.spec.tsx`「组件不注册 document 级关闭监听」、`clip-selection-action.spec.ts` disposer 幂等、`index.spec.ts` 无自持监听；真实宿主 6.2「滚动/取消选区/Esc/外点关闭与清理」通过 |
| 3.4 | 满足（2027-01-02 补验闭环） | `clip-selection-action.ts`、`prompt-hub-clip-action.tsx`、`clip-action-capture.ts`；验证记录 `task-back/host-verification-result.md` | 真实宿主 6.2 已覆盖单节点/跨节点/代码块/表格/跨来源/引用动作并存/滚动/关闭清理/保存；补验：临时测试提供者在 `conversation.chat.selection-actions` 与本包同槽按 order 共存且两者真实可点（探针点击后保留选区与本包动作，随后本包保存成功）；8100 码点长选区真实手势全选后保存为 8000 码点正文 + 40 码点标题并显示截断提示并清理；`clip-action.spec.tsx` 8000 码点截断单测与真实补验一致 |
| 3.5 | 满足 | `task-back/host-verification-result.md`（逐项通过/未验证及修复前后复验）、`docs/limits/prompt-hub.md`、`impl-6.1.md`/`impl-6.2.md` | 已修复并记录高度重算缺陷的前后证据与残留边界；原生桌面 4.1–4.4 未单独实测已如实登记并按用户裁决以浏览器层面验收，limits 与回执同步；不冒充原生桌面实测 |
| 4.1 | 满足（用户裁决：浏览器层面验收） | `clip-interaction.ts`（桌面右键注册与 keyed surface，边界内保持）、`prompt-hub-clip-action.tsx` desktop 变体、`client/index.ts` 桌面分支 | `tests/client/components/panels/clip-interaction.spec.ts`（注册/右键守卫/fail-open）、`prompt-hub-clip-action.spec.tsx` 桌面变体与点击流程、`index.spec.ts`「桌面端只注册右键交互与 keyed surface…成功清选区关 surface」；真实宿主「桌面分支模拟」通过；原生桌面回归未单独实测，按用户裁决以浏览器层面验收（§1.3） |
| 4.2 | 满足（用户裁决：浏览器层面验收） | `clip-interaction.ts`（仅 `readText()` 非空时打开）、`client/index.ts` 桌面分流 | `clip-interaction.spec.ts` 触发与选区守卫、`prompt-hub-clip-action.spec.tsx` readText 空/空白、`index.spec.ts` 桌面分支；真实宿主桌面分支模拟「Esc/空选区/跨来源不出现」通过；原生桌面未单独实测，按用户裁决以浏览器层面验收（§1.3） |
| 4.3 | 满足（用户裁决：浏览器层面验收） | `src/client/index.ts`（桌面端不调用 `mountSelectionClipAction`；无自绘入口）；`clip-interaction.ts` | `tests/index.spec.ts`「网页端只注册引用胶囊动作」「桌面端只注册右键交互与 keyed surface…」，含无 `[data-prompt-hub-surface]`/无 selection-actions 断言；真实宿主桌面分支模拟「不注册胶囊动作、不显示独立浮标」通过；原生桌面未单独实测，按用户裁决以浏览器层面验收（§1.3） |
| 4.4 | 满足（用户裁决：浏览器层面验收） | `src/client/index.ts`（`isDesktopRuntime()` 单一环境分支 + `clipButtonEnabled` 门控；不新增桌面专用开关） | `tests/index.spec.ts` 双端分支用例（jsdom 验证网页/桌面互斥与桌面端开关挂摘）、`settings/fields.spec.ts` 两项字段、`switches.spec.ts` 读取；真实宿主验证网页端开关实时挂摘（6.2）；原生桌面端开关挂摘与互斥由桌面分支模拟与 jsdom 双端分支测试覆盖、未单独实测，按用户裁决以浏览器层面验收（§1.3） |
| 5.1 | 满足 | `src/host/behaviors/config.ts`、`src/shared/config.ts`、`src/shared/types/config.ts`、`src/client/components/settings/fields.ts` | `tests/host/behaviors/config.spec.ts`（两键默认值/volatile 键集/旧键不是 schema 字段/删除方向文件）、`fields.spec.ts`（两布尔顺序固定、无下拉/锚点方向） |
| 5.2 | 满足 | `settings/fields.ts`、`settings/settings-card.tsx`、`settings/switches.ts`、`components/settings/register.ts`、`i18n/index.ts` | `settings/settings-card.spec.tsx`（两开关两行、常驻恢复默认、无覆盖徽章、草稿/单项复位/禁用）、`settings/fields.spec.ts`、`settings/switches.spec.ts`、`settings/register-render.spec.ts`、`i18n/locales.spec.ts`（两项配置文案） |
| 5.3 | 满足 | `src/client/index.ts`（`attachGatedSlot` + scope 订阅同步）、`settings/switches.ts` | `tests/index.spec.ts`（开关实时挂摘 9 例含提示词按钮、剪藏双端、同值不重挂、设置卡仍可重开）、`switches.spec.ts`「保存后再次读取立即反映新值」；真实宿主 6.2 剪藏开关实时挂摘通过 |
| 5.4 | 满足 | `config.ts`（schemastery 非 strict 保留旧键但不声明）、`switches.ts`（仅读两布尔、非法回落）、`client/index.ts` | `tests/host/behaviors/config.spec.ts`「旧 clipAnchorDirection 键不是 schema 字段」，`switches.spec.ts`「旧锚点方向键忽略」「不可读回落默认」，`tests/index.spec.ts`「旧配置残留：clipAnchorDirection 被忽略，两个非法布尔回落默认，装配照常」 |
| 5.5 | 满足 | 删除 `src/shared/clip-anchor.ts`、`src/shared/types/clip-anchor.ts` 与 `types/index.ts` 出口；删除 fields/switches/i18n 旧键与测试夹具 | `tests/host/behaviors/config.spec.ts`「仅服务锚点方向的取值全集与守卫文件已删除」，`settings/fields.spec.ts`「无下拉/锚点方向」，`i18n/locales.spec.ts`「已删除的锚点方向字典键…不再残留」「设置页总说明不再提锚点方向」；`pnpm check:docs`、README/limits 旧口径检索零命中（`review-7.1.md`） |
| 6.1 | 满足 | `prompt-hub-launcher.tsx`、`prompt-hub-panel.tsx`、`entry-form.tsx`、`delete-confirm-modal.tsx`、`filter.ts`、`behaviors/panel-state.ts`（边界内既有行为保留） | `tests/index.spec.ts`（草稿读面/覆盖确认/追加/删除接线/会话隔离/共享库）、`prompt-hub-panel.spec.tsx`（筛选、空态、降级、插入/覆盖、删除确认与 Modal、标签、表单）、`filter.spec.ts`、`entry-form.spec.tsx`、`delete-confirm-modal.spec.tsx`、`panel-state.spec.ts`；真实宿主 6.1 关闭/重开筛选保留通过 |
| 6.2 | 满足 | `clip-action-capture.ts`（标题/截断/来源/通知/刷新/在飞去重）、host `prompt-service.ts`/`store.ts`/routes（边界内不变）；`client/index.ts` 双端共用 | `clip-action.spec.tsx`（建档打包/来源/保存反馈/提示/不碰面板草稿/在飞去重）、`tests/host/routes/prompts.spec.ts`、`tests/host/behaviors/prompt-service.spec.ts`、`store.spec.ts`、`tests/shared/prompt-entry.spec.ts`、`tests/index.spec.ts` 双端共用 `saveClipText`；真实宿主 6.2 保存结果与刷新通过 |
| 6.3 | 满足 | `src/client/index.ts`（`inject` 仅 locale/slots/configForms，无 `inputTriggers`/`commandUi` 注册）；`package.json` 未增触发贡献 | 源码检索 `src/client/index.ts` 零 `inputTriggers`/`commandUi`；`tests/index.spec.ts` 注册面只用输入左槽/浮层槽/selection-actions/keyed 文本交互且每项声明断言；`pnpm check:all` |
| 6.4 | 满足 | `docs/limits/prompt-hub.md`、`docs/projects/internal-contracts/prompt-hub.md`、`docs/projects/配置页整包配置槽契约.md`、`packages/dsh-prompt-hub/README.md` / `README.en.md` | `review-7.1.md`（APPROVED，旧口径检索与中英文一致性复核）、`pnpm check:docs`；限制与 6.1/6.2 回执一致 |
| 6.5 | 满足 | `src/client/i18n/index.ts`（zh/en 删除锚点键、两项配置说明、剪藏提示更新） | `tests/client/i18n/locales.spec.ts`（zh/en 双向键集、KEY 对齐、真翻译、占位符、两项配置文案、无锚点键、剪藏入口说明）；`pnpm check:all` |
| 6.6 | 满足 | 测试增删改：删除 `panel-anchor*.spec.ts`、`clip-action.spec.ts`、`clip-action-source.spec.ts`；新增 `clip-selection-action.spec.ts`；改写 `prompt-hub-panel.spec.tsx`、`prompt-hub-overlay*.spec.ts`、`prompt-hub-clip-action.spec.tsx`、`tests/index.spec.ts`、设置/配置/i18n/共享契约测试、`tests/stubs/ui-primitives.ts` | 上述测试均在 `task-back/validate-full.log` 全量通过（prompt-hub 30/720，shared 22/331）；`prompt-hub-overlay-source.spec.ts` 与 `config.spec.ts` 断言旧夹具/旧文件不再作为主路径 |
| 7.1 | 满足 | `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts` 新增常量；`packages/dsh-plugin-shared/src/client/index.ts` 导出；`clip-selection-action.ts` / `register.ts` 只引共享常量 | `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`（新槽钉值/13 条唯一）、`client-entry.spec.ts`（公开导出）、`clip-selection-action.spec.ts`「注册元数据取共享常量、源码不含槽名字面量」 |
| 7.2 | 满足 | `packages/dsh-plugin-shared/README.md` / `README.en.md`、`docs/projects/internal-contracts/plugin-shared.md`、`docs/limits/plugin-shared.md` 更新为 13 条并含新常量使用方 | `review-7.2.md`（APPROVED，三份文档 13 计数与消费文件清单 grep 一致）、`pnpm check:pkg`（25 项通过）、`pnpm check:docs`（12 项通过） |
| 7.3 | 满足 | `slot-names.ts` 既有 12 条常量与客户端导出保持不变（只增不改） | `slot-names.spec.ts` 逐条钉值（13 条，含既有 text-interaction/input-overlay）、`client-entry.spec.ts` 导出清单仅 13 条槽名；全量 shared 测试 22/331 通过，无其它消费包源码改动（边界审计 §5） |

## 3. 跨任务一致性核对

| 契约 | 实现 | 测试 | 文档 | 结论 |
| --- | --- | --- | --- | --- |
| 配置仅两项 | `host/behaviors/config.ts`、`shared/config.ts`、`settings/fields.ts`、`switches.ts` 仅两键；`clipAnchorDirection` 无 schema/默认值/字段/读取 | `config.spec.ts`、`fields.spec.ts`、`switches.spec.ts`、`index.spec.ts` 旧键忽略 | prompt-hub README 中英、limits、内部契约、配置页契约均为两项；`review-7.1.md` 核对 | 一致 |
| 浮层定位与高度重算 | `prompt-hub-overlay.tsx` 直接槽内渲染并订阅完整输入快照作 `heightSignal`；`prompt-hub-panel.tsx` 用宿主 `useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, recomputeSignal)`；CSS absolute 底部贴卡片、z-index 90、内容区滚动；旧探针/观察器/portal 文件已删 | `prompt-hub-overlay-source.spec.ts`、`prompt-hub-panel.spec.tsx`、`prompt-hub-overlay.spec.tsx`；真实宿主 6.1 geometry 行与修复后复验 | README、limits、内部契约一致（内部契约明确输入快照作重算信号） | 一致 |
| 网页剪藏入口 | `clip-selection-action.ts` 注册共享槽常量/id/order 200；`PromptHubClipAction` selection 变体只消费 owner props；组合根按环境二分且共用 capture | `clip-selection-action.spec.ts`、`prompt-hub-clip-action.spec.tsx`、`index.spec.ts` 双端互斥/开关 | README、limits、内部契约、plugin-shared README/契约一致；docs 计数 13 | 一致 |
| 建档口径共享 | `createClipCapture` 只在 `client/index.ts` 创建一次；`saveClipText` 供两端；动作组件负责成功收尾，引擎不清理；标题 40/正文 8000/来源 capturedAt/role null 不写 role | `clip-action.spec.tsx`、`prompt-hub-clip-action.spec.tsx`、`index.spec.ts` 双端 | 内部契约 §4 剪藏与 README/limits 来源口径一致 | 一致 |
| 槽名与使用方 | 共享 `slot-names.ts` 唯一字面量；`clip-selection-action.ts`/`register.ts` 导入；无本地别名 | shared `slot-names.spec.ts`、`client-entry.spec.ts`；clip-selection-action source 断言 | shared README 中英、plugin-shared 内部契约、limits 均 13 条并含使用方 | 一致 |
| 真实 GUI 验证与限制 | 6.1/6.2 首轮 + 2027-01-02 修复前（51709）与修复后（50920）真实宿主读数 | `review-6.1.md`、`review-6.2.md`、`review-9.md`、`review-10.md`、`review-11.md` | `docs/limits/prompt-hub.md` 与 `host-verification-result.md` 同步记录修复前后证据、残留边界、原生桌面未单独实测及用户接受浏览器层面验收的裁决 | 一致；1.3/1.4 修复后通过，3.4 已闭环，4.1–4.4 按用户裁决以浏览器层面验收并判 `GO` |

## 4. 设计端到端对齐

| 设计组件 / 契约 | 代码落点 | 核对 |
| --- | --- | --- |
| PromptHubOverlayEntry（去探针/锚点、直接渲染） | `src/client/components/panels/prompt-hub-overlay.tsx`；`register.ts` overlay 槽注册 | 符合：无 probe/anchor props；`useInput`/`inputActions` 透传；无 `prompt-hub-overlay.module.css` |
| PromptHubPanel（槽内 CSS + 宿主 hook + 既有交互） | `prompt-hub-panel.tsx`、`prompt-hub-panel.module.css` | 符合：`ref`/`style={{ maxHeight }}`、仅 `snapshot.open` 渲染、无 portal/几何状态；保留 dialog/焦点/Esc/外点/回焦与表单单据 |
| SelectionClipActionRegistration | `src/client/components/panels/clip-selection-action.ts` | 符合：`mountSelectionClipAction`、共享槽常量、id `prompt-hub-clip`、order 200、locale NS、fail-open、幂等 disposer |
| PromptHubClipAction（双变体） | `prompt-hub-clip-action.tsx`、`prompt-hub-clip-action.module.css` | 符合：`surface` 默认 contextmenu、selection 使用 `.pillAction` 与 selection testid、共用 busy/readText/success 收尾/失败保持 |
| ClipCaptureEngine | `clip-action-capture.ts` | 符合：只导出 `createClipCapture` 保存入口（去 mount 接口），标题/截断/来源/通知/在飞去重/刷新保留，不承担选中清理 |
| CompositionRoot | `src/client/index.ts` | 符合：两键读取、设置卡独立、按钮+浮层同门控、剪藏双端互斥共用 capture、提示普通 div、无触发源/命令注册 |
| DesktopClipInteraction | `clip-interaction.ts`（边界内未改动） | 符合：固定 id/key、右键守卫、keyed surface；desktop 分支模拟与单测通过 |
| SettingsFields / Switches / ConfigSurface | `settings/fields.ts`、`settings/switches.ts`、`config.ts`、`shared/config.ts`、`shared/types/config.ts` | 符合：两项布尔、旧键忽略、无方向常量/类型/默认值；设置卡/注册仅注释性改三项→两项 |
| SlotNames | shared `slot-names.ts`、shared `src/client/index.ts` | 符合：13 条常量、唯一导出、零 import 零运行期逻辑 |

设计文件计划核对：新增 `clip-selection-action.ts` 与其 spec 均存在；删除的 5 个源码文件与 4 个测试文件均已删除（git 边界审计）；测试新增/改写与设计 Testing Strategy 对应；无新依赖、无新视觉取值（`.pillAction` 沿用宿主 token）。文件计划之外仅两个注释更新（`settings/register.ts`、`settings/settings-card.tsx` 三项→两项），无语义偏离。

真实宿主补验曾发现设计假设「调用宿主 `useAnchoredMaxHeight` 即自动随输入卡片高度变化而上限收口」在宿主 0.4.0-rc.2 中不成立（hook 的 `useLayoutEffect` 依赖 `[ref,cap,signal,margin]`，不观察卡片尺寸）；修复提交 `0bb8c09` 按宿主 hook 的 `signal` 语义把完整输入快照作为重算信号，未新增自建测量或监听。修复后需求 1.3/1.4 已由真实宿主复验通过，组件落点与设计一致；原生桌面 4.1–4.4 未单独实测作为限制保留，用户裁决以浏览器层面验收，特性结论为 `GO`。

## 5. 边界审计

- 基线 `3043759..0bb8c09` 变更文件仅位于 `packages/dsh-prompt-hub/**`、`packages/dsh-plugin-shared/**`、`docs/limits/**`、`docs/projects/internal-contracts/**`、`docs/projects/配置页整包配置槽契约.md` 与本规格 `.kiro/specs/20270101-prompt-hub-simplify/**`；修复提交 `0bb8c09` 仅改 `packages/dsh-prompt-hub` 的高度信号实现/测试与 `docs/limits/prompt-hub.md`、内部契约。
- 其它包源码零改动：`git diff --name-only 3043759..0bb8c09 -- packages ':!packages/dsh-prompt-hub' ':!packages/dsh-plugin-shared'` 为空。
- 旧规格 `20261229-prompt-hub-clip-entry` 与 `20261216-prompt-hub-overlay` 的产物文件零改动；本规格仅记录取代关系（`git diff --name-only` 上述目录为空）。
- 未修改宿主 DSH/`message-quotes` 源码、未新增 `/` 触发源、`/prompt` 命令、`#` 入口，未改 CRUD/存储协议/旧规格文件。
- `packages/dsh-prompt-hub/tests/host/behaviors/config.spec.ts` 的格式化改动已在 7.1 回执披露（无语义变化）。

## 6. 新鲜度与复用

- 修复提交 `0bb8c09` 的 pre-commit 钩子在生成提交对象前基于最终代码/测试/文档运行 `pnpm check:all` 并 15/15 通过（日志 852 行；其中 `check:gov` 记录的 `HEAD` 为提交前基线 `b39036b`，随后生成修复提交 `0bb8c09`，提交时间 2027-01-02 11:40:43 +08:00）；`pnpm smoke` 基于同一构建产物执行 RC=0。修复后真实宿主复验在 `0bb8c09` 同一构建产物、独立实例 50920 于 11:35–11:38 +08:00 完成。之后仅更新规格证据、完成断言、限制文档、spec 元数据与复核记录，不改生产代码/测试，不影响退出码。
- V1（`kiro-validate-impl`，本文件）、V2（`complete-assertion.md`）与独立复核（`review-8.md`、`review-9.md`、修复收口 `review-10.md` 及按用户裁决改判 `review-11.md`）读同一份 `task-back/validate-full.log` 与 `task-back/smoke.log`，不各跑一次。
- 复跑命令：`pnpm check:all`（RC=0，15 项）；冒烟命令为「将宿主自带 CLI 目录加入 PATH 后 `pnpm smoke`」（RC=0）。`final_closeout` 指向本文件。

退出码：0
