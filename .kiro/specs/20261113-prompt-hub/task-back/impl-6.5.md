---
STATUS: READY_FOR_REVIEW
TASK: 6.5
RC: 0
EVIDENCE: .kiro/specs/20261113-prompt-hub/task-back/impl-6.5.log
---

# impl-6.5 · 条目插入与覆盖（承接：列表项渲染 / 两种空态、降级显式标记）

## 变更摘要

- `src/client/behaviors/panel-anchor.ts`：`PanelAnchorRect` 增必填 `source: PanelAnchorSource`（`'measured' | 'css-var'`），实测路径自报 `measured`、降级链自报 `css-var`；`null` 仍表示连降级宽度都没有。旧的「`top` 精确等于视口高」隐式哨兵随之作废。
- `src/client/components/panels/prompt-hub-panel.tsx`：新 props `entries` / `inputActions` / `readDraft`；内容区接上 `resolveListState` 的列表与两种空态；插入走 `captureInsertion()` + `insertText()`（失败重取一次 span，仍失败回落 `setDraft` 并提示）；覆盖走 `setDraft()` 且草稿非空先就地二次确认；降级分支改按 `source` 判定。
- `prompt-hub-panel.module.css`：新增列表行、动作按钮、空态、回落提示与行内确认的静态样式（色值与间距沿用 `--dsw-*` token）。
- 写入面是 `InputActions` 的最小可用子集（只有 `captureInsertion` / `insertText` / `setDraft`），**没有 `submit`**，「插入并发送」在类型面就写不出来。
- 未引新依赖；未接取数、未做条目编辑表单、未加动画；未改 `tasks.md` / `design.md` / `requirements.md`；未建提交。

## 证据明细

### RED（先看着失败）

日志 `task-back/impl-6.5-red.log`，`RC=1`，`Tests 14 failed | 526 passed (540)`，14 条全为 `AssertionError`（断言级，无一条是导入/语法错误）。关键行：

```
× 有 composer 卡片时返回该节点的实测矩形，同帧内多次触发只回调一次
  AssertionError: expected { left: 120, width: 640, top: 300 } to deeply equal { …(2) }
× 降级链给出的是显式来源标记，调用方不必用 top 数值反推形态
  AssertionError: expected undefined to be 'css-var'
× 追加：条目正文以换行接在草稿末尾，光标落末尾、浮层关闭并回焦输入框，不发送消息
  AssertionError: expected [] to have a length of 1 but got +0
× 覆盖：草稿非空先二次确认，确认后才整段替换
  AssertionError: expected 0 to be greater than 0
× 有条目但筛后零命中：空态 + 清除筛选，点它后筛选清空且列表恢复
  AssertionError: expected null not to be null
```

首轮 GREEN 后又发现两处夹具问题（不是实现问题）：降级标记用例复用了前一用例置空的模块级 `card`；空态容器 `textContent` 含按钮文案。修的是测试，红/绿过程见 `impl-6.5-green1.log`（`RC=1`，2 failed）与 `impl-6.5-green2.log`（`RC=0`，540 passed）。

### 四条插入 / 覆盖路径，各自可观测

| 路径 | 断言要点 | 用例 |
| --- | --- | --- |
| ① 追加成功 | `drafts()` 为空（走插入面而非整段重填）、`insertText` 一次、草稿 = `已有的一句话\n请用中文回答`、`caret === draft.length`、浮层关闭、回焦 1 次、`submits()===0` | 追加：条目正文以换行接在草稿末尾… |
| ② 守卫拒掉后重取成功 | `captures()===2`、两次 `insertText` 的 `span.draftRev` 不同、`drafts()` 为空、草稿正确、光标在末尾 | 插入被修订守卫拒掉时重取一次 span 再试 |
| ③ 重取仍失败回落 | `captures()===2`、`drafts()` = `['草稿\n正文']`、`notice` 文本为 `panel.insertFallback`、光标在末尾、`submits()===0` | 重取仍失败时回落整段写入并给出提示 |
| ④ 覆盖确认里取消 | `drafts()` 与 `inserts()` 均为空、草稿与光标逐字不变、确认条收起、浮层仍开、`focusCalls===0` | 覆盖确认里取消 |

覆盖另有两条：草稿为空直接 `setDraft` 并关浮层回焦；草稿非空先展开确认（确认前 `drafts()` 为空），点确认后才 `setDraft`。

替身 `makeComposer()` 镜像宿主语义：`insertText` 带 `draftRev` 修订守卫，`setDraft` 整段重填并把光标放在文末。光标断言因此有约束力——实现若绕开这两个动词，光标断言就会响。

**「不调 submit」的断言方式**：替身的写入面是 `PromptDraftActions & { submit(): void }`（宿主 `InputActions` 上有这个位），面板 props 的类型只要 `PromptDraftActions`，`submit` 不构成合法调用面；每条插入/覆盖用例末尾再断言 `composer.submits() === 0`（5 条插入/覆盖用例各一次）。

### 两种空态（互斥，各一条用例）

- 有条目 + `query='definitely-no-match'`：渲染 `prompt-hub-empty-no-match`（文案取 `empty.noMatch`），不渲染引导态；点「清除筛选」→ `filter.query===''`、`filter.tags===[]`、列表恢复 1 行、空态消失、浮层不关（点击判定走 `composedPath`，自卸载控件不算外点）。
- 零条：渲染 `prompt-hub-empty-no-entries`（文案取 `empty.noEntries`），不渲染空态、也没有「清除筛选」按钮。

### 降级显式标记

- 形状：`PanelAnchorRect.source: 'measured' | 'css-var'`（`panel-anchor.ts:58/69`；实测 `:120`，降级 `:112`）。
- 面板侧分支：`if (rect === null || rect.source === 'css-var')`（`prompt-hub-panel.tsx:242`）走贴视口底兜底；不再出现 `rect.top === viewport.height` 之类的数值比较。
- 双向证明（`task-back/impl-6.5-mut4.log`）：把该判据改回隐式数值后两条用例同时转红——`source:'css-var'` 且 `top` 不等于视口高时被误判成锚定；`source:'measured'` 且 `top` 恰好等于视口高时被误判成降级。恢复后 `RESTORED_RC=0`。

### 变异自检（三次必需 + 一次降级标记，均 `RC=1` 且恢复后 `RESTORED_RC=0`）

| # | 变异 | 日志 | 转红用例 |
| --- | --- | --- | --- |
| 1 | 删掉重取 span 的分支 | `impl-6.5-mut1.log` | 重取后成功 / 重取仍失败回落 |
| 2 | 覆盖不二次确认，直接 `setDraft` | `impl-6.5-mut2.log` | 覆盖二次确认 / 覆盖取消 |
| 3 | 两种空态判反 | `impl-6.5-mut3.log` | 空态 + 清除筛选 / 引导态互斥 |
| 4 | 降级分支改回 `top === viewport.height` | `impl-6.5-mut4.log` | 降级形态两条 |

每次变异的日志都带命令回显、`RC=1` 与恢复后的 `$ pnpm -C packages/dsh-prompt-hub test -- --maxWorkers=1` + `RESTORED_RC=0`。

### 最终验证（`impl-6.5.log`，时间 11:51:56，晚于末次源改动）

`pnpm -C packages/dsh-prompt-hub test -- --maxWorkers=1` → `RC=0`（16 files / 540 tests passed）；`oxfmt --check packages scripts` → `RC=0`；`tsc -b packages/dsh-prompt-hub` → `RC=0`；`oxlint` → `RC=0`（0 warnings / 0 errors）；中文裸串扫描 `RC=0`（命中项仅为源码注释，与既有文件同风格，无新增用户可见文案绕开 i18n）。

### 一处裁决记录

追加回落（路径③）**不关闭浮层**：提示要看得见才叫提示，而本票没有面板外的通知通道；落空后整段重填已经挪了光标，留在面板里让用户当场看到说明更诚实。成功路径（①）与覆盖（确认后）仍按票面关闭并回焦。
