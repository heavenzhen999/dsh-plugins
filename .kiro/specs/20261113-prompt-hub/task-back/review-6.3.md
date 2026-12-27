---
VERDICT: APPROVED
TASK: 6.3
REVIEWER: rev-6-3
ROUND: 2（整改后复评）
EVIDENCE: task-back/impl-6.3.md / impl-6.3.log / impl-6.3.red.log / impl-6.3-red-2.log / impl-6.3-required-prop.log / impl-6.3-mutation.log
---

# 6.3 焦点与关闭语义 — 评审记录（含第 2 轮复评）

## 结论

整改按 `REMEDIATION` 1、2 落地，第 3 条的非阻断建议也一并采纳；三个重点核实项全部成立，无新增问题。**APPROVED**。

## 第 2 轮核实（重点三件）

### 1. `onReturnFocus` 是编译期强制，且围栏没被削

- `prompt-hub-panel.tsx:98-102`：`readonly onReturnFocus: () => void` —— **required**，不是 `onReturnFocus?`；组件内 `const { … onReturnFocus } = props` 后直接 `onReturnFocus()` 调用（`close(true)` 分支），无缺省兜底、无 `?.`，因此「静默不回焦」这条降级路径在类型层与运行层都不存在。
- 负向验收正确：`impl-6.3-required-prop.log` 把夹具里的该参数摘掉后 `tsc -b` → `RC=1`，首行 `error TS2741: Property 'onReturnFocus' is missing … but required in type 'PromptHubPanelProps'`，随后 `RESTORED_OK 必填 prop 负向验收` + 还原复跑 `RC=0`。错误信息点名 `PromptHubPanelProps`，证明拦在装配点（7.1）而不是在测试里。
- 评审者独立复跑 `tsc -b packages/dsh-prompt-hub` → `RC=0`。
- 三处夹具补参（`mountPanel`、`portal` 的 `aria-label` 用例、`mountFocusable`）**只加参数、零断言删除**：`git diff` 对测试文件的删除行只有 4 行，全是文档头与该两处 `mount(...)` 调用的原样行；`grep -c '^-.*expect('` = **0**。几何与焦点既有断言一个都没动。
- `setDraft` 残留清零：`grep 'inputActions|setDraft|PromptHubPanelInputActions'` 在 `prompt-hub-panel.tsx` 与 spec **0 命中**，上一轮的窄面 `PromptHubPanelInputActions` 整块已删，草稿写入通道本票完全不持有（6.5 才需要，未被提前引入）。

### 2. `isRendered()` 与 `composedPath()` 的语义如自述

- `isRendered(element, root)`（`:131-148`）：从候选控件沿 `parentElement` 上溯直到浮层根（`current === root` 即停，不把浮层外祖先算进判据），逐层判 `current.hidden`、`getComputedStyle(current).display === 'none'`、`.visibility === 'hidden'`。**容器隐藏确实也算**——用例正是把按钮塞进 `style.display = 'none'` 的 `<div>` 再挂到内容区，走的是祖先分支。
- 新用例有判别力：`visible`（可见按钮）之后依次追加 `hidden` 属性控件、`display:none` 容器里的控件、`visibility:hidden` 控件；断言「焦点在首项时 `Shift+Tab` 落到 `visible`」。若去掉可见性过滤，末位会是 `visibility:hidden` 那个，断言必红——不是同义反复。
- `composedPath()`（`:240-243`）：判定改为 `event.composedPath().includes(dialog)`，路径在分发时固定，因此「点一下就把自己卸载」的控件仍算浮层内点击。新例 `浮层内点击即卸载的控件不算外点` 同时断言 `selfRemoving.isConnected === false`（确实被卸载）与 `dialogEl() !== null`（浮层没被误关）——两条一起才证明「不是因为它没被卸载才没关」。`dialog === null` 时提前 return（不关），该分支仅当 ref 未挂而 effect 已注册才可达，同一 commit 内不可达，记 FYI。
- 两条新用先红后绿成立：`impl-6.3-red-2.log` 的 2 个失败**正是这两条**（`× 隐藏控件不进循环…`、`× 浮层内点击即卸载的控件不算外点…`），`2 failed | 502 passed (504)`，2 处 `AssertionError`、0 处 `Failed to resolve import|Cannot find module` → 断言级 RED。

### 3. 范围与文档口径

- 代码面只有 `prompt-hub-panel.tsx`、`prompt-hub-panel.module.css`、`tests/client/components/panels/prompt-hub-panel.spec.tsx` 三份；另外两份 M 是控制器改的 `design.md` / `tasks.md`（本次不判该不该改，只核实现是否对齐）。
- 与文档新口径逐条对齐：`onReturnFocus` 必填 ↔ tasks.md 6.3 新增行；无缺省兜底 ↔ 「漏传必须在 `tsc -b` 期报错」；面板只调回调、不抓 DOM ↔ design Allowed Dependencies 新增的 `SessionInput.focus()`（经 `ctx.conversation.input.for(actx)`）与组件表 `输入面 focus（P0）`；绑定归 7.1 ↔ tasks.md 7.1 新增行。
- 6.2 的三处几何缺口未碰：`tsx` diff 无 `panelPlacement` / `clamp` 的 hunk，`module.css` diff **零删除行**（只新增 `.searchBar` / `.search`），几何与滚动样式原样。未提前实现 6.4（无过滤状态、搜索框无 `value`/`onChange`）或 6.5。
- 注释与 `describe`/`it` 标题无裸 `§数字`（两份文件各 0 命中）；改动面 `TODO|FIXME|HACK|XXX|TBD` 0 命中。

## 机械检查（第 2 轮）

| 项 | 结果 | 依据 |
|---|---|---|
| 回归安全 | PASS | `impl-6.3.log`：15 files / **504 passed**，四条命令 `RC=0`；评审者独跑目标用例集 17 passed `RC=0`（11:12:13） |
| 类型门 | PASS | 独跑 `tsc -b packages/dsh-prompt-hub` `RC=0`；负向 `TS2741` 已在 log 内 |
| 格式化 | PASS | 独跑 `oxfmt --check` 三份文件 `RC=0` |
| TBD/密钥 | CLEAN | 见上 |
| 边界 | WITHIN | 三份代码文件，均在票面落点内；未改 spec 文档（文档 M 归控制器） |
| RED | VERIFIED | 首轮 5 例断言级；第 2 轮 2 例断言级且为新增两条本身 |
| 变异 | VERIFIED | ① 2 红（Tab + 隐藏控件）② 1 红 ③ 3 红（外点 + 二次点击 + 点击即卸载），各 `RC=1`、`RESTORED_OK ①②③`，末行 `FINAL_RESTORE_OK` 本次确在 log 内（上轮发现 5 已闭环） |

## 遗留（非阻断，供 6.4 / 7.1 取用）

1. **FYI** — `onDocumentClick` 在 `dialog === null` 时提前 return（不关闭）。当前不可达（effect 只在 open 时注册，ref 已在同一 commit 挂好）；若 6.4 引入条件渲染导致浮层短暂无 ref，此处会表现为「点外不关」，届时按需改成 `state.setOpen(false)`。
2. **FYI** — 回焦绑定落 7.1：7.1 落地时把 `SessionInput.focus()` 传进 `onReturnFocus` 即可，面板侧无需再改。

## 总结

上一轮驳回的两条（可静默省略的回焦、无归属的规格缺口）已分别由必填 prop + `TS2741` 负向证据、以及 design/tasks 的定向修订闭环；`isRendered()` 与 `composedPath()` 两条判据语义与自述一致，各有一条能真正转红的用例；边界、几何缺口与门禁均无回退。
