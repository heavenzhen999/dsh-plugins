---
STATUS: DONE
TASK: 4
RC: 0
EVIDENCE: task-back/impl-4.md
---

## 变更摘要

- `prompt-hub-overlay.tsx`：删除探针 `div`、`useRef/useState`、`createPanelAnchor` 与 `anchor` 传递，直接渲染 `PromptHubPanel`。源码不再引用 `panel-anchor`、探针标识与探针 CSS。
- `prompt-hub-panel.tsx`：根节点 `ref={panelRef}`，`useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, snapshot.open)` 的返回值写入行内 `style={{ maxHeight }}`；删除 `createPortal`、`PanelAnchorApi/Rect`、`PanelPlacement`、`panelPlacement`、`viewport`/`rect` 状态、`VIEWPORT_EDGE`/`PANEL_MIN_HEIGHT`、`data-panel-placement`、`data-prompt-hub-surface` 与 `placement === null` 分支；新增 `PANEL_MAX_HEIGHT = 10000`；落焦 effect 只依赖 `[snapshot.open]`。
- `prompt-hub-panel.module.css`：`.panel` 由 `position: fixed; z-index: 990` 改为 `position: absolute; bottom: calc(100% + 8px); left: 0; right: 0; z-index: 90`，其余视觉 token 不动。
- 删除 `src/client/behaviors/panel-anchor.ts`、`src/client/components/panels/prompt-hub-overlay.module.css`、`tests/client/behaviors/panel-anchor.spec.ts`、`tests/client/behaviors/panel-anchor-source.spec.ts`。
- `tests/stubs/ui-primitives.ts`：补 `useAnchoredMaxHeight` 同形替身 + `setAnchoredMaxHeight` / `resetAnchoredMaxHeight` / `anchoredMaxHeightCallsSnapshot` 控制口（jsdom 无布局，返回值由用例给定）。
- 测试：`prompt-hub-panel.spec.tsx` 的 portal/几何两段改为「槽内渲染 + 高度收口」（无 `data-panel-placement`/`data-prompt-hub-surface`、`maxHeight` 写入、hook 的 cap 与 `snapshot.open` 信号、零矩形仍渲染、不写行内 left/width/bottom）；`prompt-hub-overlay.spec.tsx` 去探针夹具改断言就地渲染；`prompt-hub-overlay-source.spec.ts` 改为源码守卫（无探针/portal/panel-anchor/表面标记 + CSS 槽内定位取值）。
- 未触碰：`tests/index.spec.ts`（任务 5.3）、`tasks.md`、`register.ts`、`client/index.ts`、`clip-action*`。

## 证据明细

### RED（先写测试，实现前运行）

`pnpm exec vitest run tests/client/components/panels/prompt-hub-panel.spec.tsx tests/client/components/panels/prompt-hub-overlay.spec.tsx tests/client/components/panels/prompt-hub-overlay-source.spec.ts --maxWorkers=1`

- `RC=1`，`Test Files 3 failed (3)` / `Tests 71 failed | 1 passed (72)`
- 代表失败：`TypeError: Cannot read properties of undefined (reading 'measure')` @ `prompt-hub-panel.tsx:197`（面板仍要求 `anchor` props）；
  源码守卫断言失败（`createPortal` 仍在、`useAnchoredMaxHeight` 与 `PANEL_MAX_HEIGHT` 尚不存在、`.panel` 仍是 `position: fixed; z-index: 990`）。

### GREEN（实现后）

`pnpm exec vitest run tests/client/components/panels/prompt-hub-panel.spec.tsx tests/client/components/panels/prompt-hub-overlay.spec.tsx tests/client/components/panels/prompt-hub-overlay-source.spec.ts --maxWorkers=1`

- `RC=0`，`Test Files 3 passed (3)` / `Tests 72 passed (72)`（面板 55 / 浮层 9 / 源码守卫 8）
- 日志：`task-back/impl-4.log`（尾部 40 行内，含退出码）。

### 相邻范围（非本任务文件）

`pnpm exec vitest run tests/client/components/panels tests/client/behaviors --maxWorkers=1`

- `RC=1`，`Test Files 1 failed | 17 passed (18)` / `Tests 2 failed | 287 passed (289)`
- 两条失败均在 `tests/client/components/panels/clip-action.spec.ts`（`浮标落点：翻转、夹取与高度估算`、`浮标渲染 · 实测尺寸与渲染调用兼容`），该 spec 与 `clip-action.ts` 本次零改动，且其导入面无本任务文件（仅 `clip-action.ts` / `clip-action-capture.ts` / `i18n` / 共享类型）。机制为任务 3 已移除 `CONFIG_DEFAULTS.clipAnchorDirection` 后 `clip-action.ts` 的回落到 `undefined`，属任务 5.1 删除该模块的承接范围。

### typecheck

`pnpm exec tsc --noEmit` → `RC=2`，8 条错误全部是旧 `clipAnchorDirection` 残留，无一来自本任务文件：

- `src/client/components/panels/clip-action-capture.ts(10,15)`、`clip-action.ts(8,15)`、`tests/client/components/panels/clip-action.spec.ts(5,15)`：`ClipAnchorDirection` 已不在 `shared/types/index.ts`
- `clip-action.ts(191,52)`、`clip-action.ts(268,50)`、`src/client/index.ts(280,40)`：`clipAnchorDirection` 不在配置键集
- `tests/index.spec.ts(1351,20)`、`(1355,20)`：夹具含旧键

（分别由任务 5.1 / 5.3 承接；本任务未越界修改。）

### 格式与静态检查

- `oxfmt --check`（7 个改动文件）：`All matched files use the correct format.`，`RC=0`
- `oxlint`（6 个 ts/tsx 改动文件）：`Found 0 warnings and 0 errors.`，`RC=0`

### 宿主 hook 可得性核对（设计风险项）

- 已安装 `@deepseek-ai/dsh-client-ui-primitives@0.4.0-rc.2` 的 `lib/types/client/index.d.ts:45` 导出 `useAnchoredMaxHeight`；运行期符号在 `lib/client.js`（2 处），`lib/index.js` 与 `Modal` 一样不含它——即与 `Modal` 完全同源的 client 导出面，导入 specifier 沿用根路径不需要改。

### 行为对照

- 需求 1.1 槽内呈现、卡片上方同宽：`.panel` 的 `bottom: calc(100% + 8px); left: 0; right: 0`（样式表，源码守卫断言）。
- 需求 1.2 始终渲染：`prompt-hub-panel.spec.tsx`「没有几何对象时照常渲染：所有元素矩形都是零值」。
- 需求 1.3/1.4 高度上限与随动：`useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, snapshot.open)` + 行内 `maxHeight`；hook 承担 resize/scroll 重算（宿主侧）。
- 需求 1.5 同槽共存：`z-index: 90` 低于宿主 slash 菜单的 100（源码守卫断言）。
- 需求 1.6 旧路径清零：`panel-anchor.ts`、探针 CSS 与两份锚点 spec 已删；源码守卫断言无 `panel-anchor`/`createPortal`/`data-panel-placement`/`data-prompt-hub-surface`。
- 需求 1.7 / 6.1 焦点与关闭语义不变：`焦点与关闭语义` 全部用例（打开落焦、Tab 循环、Esc 回焦、外点关闭、点击触发按钮排除、hidden 控件跳过）保持通过。
- 需求 6.6 测试更新：面板/浮层/源码守卫三份 spec 改口径，`panel-anchor*.spec.ts` 已删。

### 留待后续任务的旧引用（未越界）

- `src/client/components/panels/clip-action.ts:21` 仍定义字面量 `data-prompt-hub-surface`（任务 5.1 删除该文件）；`src/client/index.ts:141` 仍使用该常量。
- `tests/index.spec.ts` 仍用探针夹具（任务 5.3）。
