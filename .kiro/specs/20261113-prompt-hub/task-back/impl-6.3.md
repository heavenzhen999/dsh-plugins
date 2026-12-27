---
STATUS: READY_FOR_REVIEW
TASK: 6.3
RC: 0
EVIDENCE: task-back/impl-6.3.log（四条验收命令全绿，每条带命令回显与 `RC=0`）、task-back/impl-6.3.red.log（首轮 RED 5 例）、task-back/impl-6.3-red-2.log（整改轮 RED 2 例，全为断言级）、task-back/impl-6.3-mutation.log（重做后三次变异各 `RC=1` 并各自 `RESTORED_OK`，含 `FINAL_RESTORE_OK`）、task-back/impl-6.3-required-prop.log（漏传必填 prop 的 `tsc -b` 负向验收）
---

# 6.3 焦点与关闭语义 — 实施回执（整改第 1 轮后）

## 变更摘要

- 外壳接入搜索框：`data-testid="prompt-hub-search"`，占位与可读名都取 `KEY.panelSearchPlaceholder`；打开时由 effect 跟随开合把焦点交给它（本票不接过滤、不接取数）。
- 回焦入口按裁决收成**必填** prop `onReturnFocus: () => void`：漏传在 `tsc -b` 期报错，不再有「可选参数静默不回焦」这一档；原 `inputActions: { focus?, setDraft? }` 窄面与 `setDraft` 一并删除（后者归 6.5）。
- 循环 Tab：`FOCUSABLE_SELECTOR` + `focusableIn()`；正向在末项、反向在首项时 `preventDefault()` 并显式把焦点送到另一端，焦点不在浮层内也拉回——真循环。
- `focusableIn()` 增可见性判据 `isRendered()`：`hidden` 属性、`display:none`、`visibility:hidden`（含落在容器上的）都不进循环集合。
- 外点判定改用 `event.composedPath()`（不再 `target + contains`）：「点一下就把自己卸载」的控件仍算浮层内点击。
- 关闭唯一出口是 `close()` → `panel-state` 的 `setOpen(false)`；Esc 额外调用 `onReturnFocus()`。组件内没有第二份开关状态，也不持有草稿写入通道。
- 样式只加 `.searchBar` / `.search`（色值走 `--dsw-*` token）；无动画、无新依赖、无通用焦点工具。
- 用例 17 例（原 10 + 本票 7）：打开即焦点、循环 Tab、Esc、外点、二次点击、隐藏控件跳过、点击即卸载不算外点。
- 未动 `tasks.md` / `design.md` / `requirements.md`（裁决改动由控制器落），未建提交；6.2 遗留三处几何缺口原样保留。

## 证据明细

### RED（断言级，非模块缺失）

首轮只写 5 条用例、不动实现（`task-back/impl-6.3.red.log`）：

```
$ pnpm -C packages/dsh-prompt-hub test
 FAIL  tests/client/components/panels/prompt-hub-panel.spec.tsx > 焦点与关闭语义 > 打开后焦点落在搜索框，占位文案取字典
AssertionError: expected null not to be null                              ← 搜索框尚不存在
 FAIL  tests/client/components/panels/prompt-hub-panel.spec.tsx > 焦点与关闭语义 > Tab 从最后一个可聚焦元素回到第一个，Shift+Tab 反向循环
AssertionError: expected null not to be null
 FAIL  tests/client/components/panels/prompt-hub-panel.spec.tsx > 焦点与关闭语义 > Esc 关闭浮层并把键盘还给输入框，草稿快照前后一致
AssertionError: expected null not to be null
 FAIL  tests/client/components/panels/prompt-hub-panel.spec.tsx > 焦点与关闭语义 > 浮层外点击关闭，草稿快照前后一致
AssertionError: expected <div class="_panel_2189db" …(6)>…(1)</div> to be null   ← 外点没关掉
 FAIL  tests/client/components/panels/prompt-hub-panel.spec.tsx > 焦点与关闭语义 > 再次点击触发按钮关闭，草稿快照前后一致
AssertionError: expected <div class="_panel_2189db" …(6)>…(1)</div> to be null
      Tests  5 failed | 497 passed (502)
RC=1
```

「二次点击」用例初版把开合翻转写进了测试夹具的按钮 handler，该例在实现前就绿（按钮自己关了门，面板没出力）；改成「按钮只记点击次数、关闭由浮层保证」后才转红，`triggerClicks === 1` 同时证明点击确实落在按钮上。

整改轮的两条 Suggestion 用例同样先跑红（`task-back/impl-6.3-red-2.log`）：

```
 FAIL  … > 隐藏控件不进循环：hidden、display:none、visibility:hidden 都被跳过
AssertionError: expected <button type="button" …(1)></button> to be <button type="button"></button> // Object.is equality
 FAIL  … > 浮层内点击即卸载的控件不算外点：路径判定不靠残留的 target
AssertionError: expected null not to be null
      Tests  2 failed | 502 passed (504)
RC=1
```

两轮全部是 `AssertionError`，无 `Failed to resolve import` / `Cannot find module`。

### 必填 prop 的负向验收（`task-back/impl-6.3-required-prop.log`）

把渲染夹具里任一处 `onReturnFocus={() => {}}` 去掉后跑 `tsc -b`：

```
$ pnpm exec tsc -b packages/dsh-prompt-hub   # 负向验收：夹具漏传必填 onReturnFocus
packages/dsh-prompt-hub/tests/client/components/panels/prompt-hub-panel.spec.tsx(109,10): error TS2741: Property 'onReturnFocus' is missing in type '{ anchor: PanelAnchorApi; state: PanelStateApi; }' but required in type 'PromptHubPanelProps'.
RC=1
RESTORED_OK 必填 prop 负向验收
$ pnpm exec tsc -b packages/dsh-prompt-hub   # 还原后复跑
RC=0
```

实况修正：这条命令的实际退出码是 **`RC=1`**（`tsc -b` 报告诊断时的退出码），不是评审预期的 `RC=2`；报错本身是 `error TS2741`，证明「漏传即编译失败」成立。

### 三次变异（重做后按最终代码复跑，改 → `RC=1` → 还原 → `RESTORED_OK`）

日志全文 `task-back/impl-6.3-mutation.log`：

| 变异 | 改动 | 转红用例 | 结果 |
|---|---|---|---|
| ① 去掉 Tab 循环的边界拦截 | 正向/反向两个边界判断都改成恒假 | Tab 循环 + 隐藏控件跳过（2 例） | `Tests 2 failed \| 502 passed`，`RC=1`，`RESTORED_OK ①` |
| ② Esc 关闭后不回焦 | `close(true)` → `close(false)` | Esc（1 例） | `Tests 1 failed \| 503 passed`，`RC=1`，`RESTORED_OK ②` |
| ③ 外点判定反了 | `composedPath().includes(dialog)` 取反 | 外点 + 二次点击 + 点击即卸载（3 例） | `Tests 3 failed \| 501 passed`，`RC=1`，`RESTORED_OK ③` |

三次还原后 `cmp` 与原文件一致，`FINAL_RESTORE_OK` 这次确实写在变异日志里（首轮那句只落在 stdout、没进 log，回执措辞已改）；随后重跑四条验收命令全绿。

### 四条行为各自怎么断言

1. **打开即焦点**：`document.activeElement === mustSearch()`；并断言 `tagName === 'INPUT'`、`placeholder` 等于 `KEY.panelSearchPlaceholder`。
2. **循环**：向内容区补第 2 个可聚焦节点（模拟后续票的占用者）。焦点停在末项按 `Tab` → 回到搜索框；焦点在首项按 `Shift+Tab` → 回到末项。两次 `dispatchEvent` 均返回 `false`，即 `preventDefault()` 真的拦掉了浏览器默认跳出。
3. **Esc**：`dialogEl()` 变 `null`、`state.open === false`、`focusCalls === 1`、草稿快照逐字一致。
4. **外点 / 二次点击**：点草稿节点与点触发按钮各一例，均断言浮层消失、`open === false`、草稿快照一致、`focusCalls === 0`（只有 Esc 抢回焦）；二次点击那例还断言 `triggerClicks === 1`。
5. **隐藏控件**：内容区放「可见控件 + `hidden` 按钮 + `display:none` 容器里的按钮 + `visibility:hidden` 按钮」，DOM 末位是隐藏项；`Shift+Tab` 必须落到最后一个可见控件。
6. **点击即卸载**：内容区放一个点击时 `remove()` 自己的按钮，点它之后断言按钮已脱出文档、浮层仍在。

三条关闭路径都额外断言 `state.getSnapshot().filter` 引用不变——关闭只翻开合、不清筛选。

### 草稿快照的取法与比对方式

夹具里一片 `textarea`（初始值「写了一半的草稿」）就是草稿来源；快照即 `draft.value`，每条关闭路径闭合前后各取一次逐字比对，并断言 `state.filter` 引用不变。本票不持有草稿写入通道（`setDraft` 归 6.5），面板因此没有第二条改字的路径——这也是删除 `inputActions` 窄面后不变量仍然成立的原因。

### 回焦入口（更正）

回焦入口是**必填** `onReturnFocus: () => void`，绑定落在 7.1：7.1 的启动按钮把宿主输入面的 `SessionInput.focus()`（经 `ctx.conversation.input.for(actx)`）接进该 prop。本票只调用、不 `document.querySelector` 找输入框、也不持有输入框引用；漏传在 `tsc -b` 期报错（见上面负向验收）。
