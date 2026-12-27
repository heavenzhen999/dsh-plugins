---
STATUS: DONE
TASK: 7.1
RC: 0
EVIDENCE: task-back/impl-7.1.log
---

## 变更摘要

1. **[Critical] 回焦不再调未证明的宿主方法**：`SessionInput`（`0.1.1-rc.2`）无 `focus`，改按能力探测——`typeof x.focus === 'function'` 才用在 `ctx.conversation.input.for(actx)` 的返回值上；否则在 `[data-composer-card]`（selector 从 `panel-anchor.ts` 导出，与面板定位同一真源）内取 `textarea` / `[contenteditable]` 做 DOM `focus()`；卡片或元素缺失静默跳过。自造 `PromptHubFocusTarget` 已删，`for()` 返回 `unknown`。
2. **[Important] 回焦可观察**：假宿主记录每次 `focus` 调用；用例断言「挂载 0 → 打开 0 → Esc 恰 1 → 再开再 Esc 2 → 触发按钮自关不增」。自检实验（临时删掉 `panel.tsx:389` 的调用）令 6 例变红，已还原，见证据明细。
3. **[Important] 降级用例钉真实失败面**：假宿主**默认**就是 `0.1.1-rc.2` 的形状（`for()` 只返回 `setDraft`/`submit`，无 `focus`），另覆盖缺 `sessions`、缺 `conversation`、缺卡片、卡片内无输入元素四条面。
4. **[Important] 接回会话标准 props**：槽位组件签名改收 `PromptHubButtonProps`（locale `t` + `inputActions`）；平台 `t` 与 `inputActions.setDraft` 优先，装配面只补插入路径动词（缺省时插入落空、回落整段写入）。不消费 `sessionId`（回焦动词已在 `inject(sessionId)` 绑定）与 `useInput`（本票不订阅输入机状态），理由写进 `registerPromptHubButton` 注释。
5. **[Important] RED 证据落盘**：`task-back/impl-7.1-red.log` 是「新用例 + 首版实现」的真实失败输出（6 例红、RC=1），含 `TypeError: ...focus is not a function`。
6. 顺带：`panel-anchor.ts` 只把卡片 selector 改成导出常量（2 处引用随之改名）；`prompt-hub-panel.tsx` 只更新回焦的失真注释（原文写 `SessionInput.focus()`），`close()` 逻辑不变——回焦降级已在解析层消化，面板不再包 try/catch。

## 证据明细

### RED（首版实现上的失败，`task-back/impl-7.1-red.log`）
```
pnpm -C packages/dsh-prompt-hub test > impl-7.1-red.log 2>&1; echo RC=$?
RC=1   Tests  6 failed | 597 passed (603)
```
失败六例（均为首版实现的真实缺陷面）：
- 框架喂的 locale t 优先于装配面兜底 → `expected '提示词' to be 'seat:panel.launcherLabel'`
- 宿主面没有 focus 时回落到 composer 输入元素，不抛错 → `TypeError: ctx.conversation?.input?.for(...)?.focus is not a function`
- composer 卡片或输入元素缺失时静默跳过（同一 TypeError 抛出）
- 缺会话作用域或输入面时退到 DOM 回焦 → 焦点仍在 `<body>`
- 宿主 setDraft 是草稿写入口 → `expected [] to deeply equal [ '被写入的正文' ]`
- 装配面没给插入动词时回落整段写入 → `TypeError: inputActions.captureInsertion is not a function`

说明：RED 落盘后，GREEN 阶段把「缺会话作用域或输入面」一条拆成两条（两个假宿主同在一页会各挂一张 `[data-composer-card]`，`document.querySelector` 只能取到第一张，属用例自身串扰）。因此 RED 日志里的这条标题与现行用例标题不完全一致，RED 输出本身未改写。

### GREEN（`task-back/impl-7.1.log` / `impl-7.1.log.typecheck.log`）
```
pnpm -C packages/dsh-prompt-hub test        → RC=0   Test Files 19 passed / Tests 604 passed
pnpm -C packages/dsh-prompt-hub typecheck   → RC=0   tsc --noEmit 无输出
```
`prompt-hub-launcher.spec.tsx` 13 例全绿；launcher 之外的面板/设置/i18n 用例未受影响（604 = 原 603 + 用例新增与拆分净增 1）。

### 自检实验：删掉回焦调用必须变红（已还原，代码中无残留）
```
临时把 prompt-hub-panel.tsx close() 里的 `if (returnFocus) onReturnFocus()` 替换为注释
→ SELFTEST_RC=1，6 例红：
   输入框左侧的提示词按钮 › 关闭浮层时把焦点还给宿主输入面，且只由关窗动作发起
   输入框左侧的提示词按钮 › 宿主面没有 focus 时回落到 composer 输入元素，不抛错
   焦点与关闭语义 › Esc 关闭浮层并把键盘还给输入框，草稿快照前后一致
   条目插入与覆盖 › 追加/覆盖 ×3（关窗回焦路径）
还原后重跑：RC=0（本回执的日志即还原后的运行）
```

### 改动面
- `src/client/components/panels/prompt-hub-launcher.tsx`：回焦 A 案、会话标准 props 接线、自造回焦接口类型删除
- `src/client/components/panels/prompt-hub-panel.tsx`：仅 `onReturnFocus` 与 `close()` 的注释（`close()` 逻辑未变）
- `src/client/behaviors/panel-anchor.ts`：`CARD_SELECTOR` → 导出 `COMPOSER_CARD_SELECTOR`（回焦与定位共用真源）
- `tests/client/components/panels/prompt-hub-launcher.spec.tsx`：13 例，含记录型 fake、真实契约形状、四条降级面、框架 props 优先级
- `task-back/impl-7.1-red.log`、`task-back/impl-7.1.log`、`task-back/impl-7.1.log.typecheck.log`（日志不提交）

### 红线自查
- 计划坐标：launcher 与其 spec 上 `[A-Z]{1,2}-[0-9]+-[A-Z]{2,}` / `design:<n>` / `R-1-` 零命中
- `src/client/**` 除 `i18n/` 外无中文字符串字面量（注释为中文文档，按本仓惯例）
- 未新增第三方依赖；未改 `tasks.md` / `design.md` / `task-back/decisions.md`
