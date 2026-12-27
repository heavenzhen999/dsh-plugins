---
STATUS: READY_FOR_REVIEW
TASK: 6.2
RC: 0
EVIDENCE: task-back/impl-6.2.log（四条验收命令全绿）、task-back/impl-6.2-red.log（RED）、task-back/impl-6.2-mutation.log（三次变异各转红并还原）
---

# 6.2 浮层外壳、几何与面板状态 — 实施回执

## 变更摘要

- 新增 `src/client/components/panels/prompt-hub-panel.tsx` + `prompt-hub-panel.module.css`：portal 到 `document.body` 的浮层外壳，`role="dialog"` + `aria-modal="false"` + `aria-label` 取 `KEY.panelTitle`，内容区留空壳（滚动容器已就位）。
- 新增 `src/client/behaviors/panel-state.ts`：开合 + 筛选（搜索词、选中标签集）的极小订阅，不存条目、不算派生数据、不做缓存。
- 新增 `tests/client/components/panels/prompt-hub-panel.spec.tsx`（10 例）与 `tests/client/behaviors/panel-state.spec.ts`（13 例）。
- 几何计算集中在组件内的 `panelPlacement()`：实测态「底边 = `top` − 8px」；降级态与 `null` 一律退到「贴视口底 + `max-width`」，不拿锚点的视口底沿哨兵反推位置。
- 未引新依赖（沿用本包手写 `react-dom/client` + `act` 的测试形态），未加动画，未建通用定位组件，未提前实现 6.3/6.4/6.5/6.6/6.7 的行为。

## 证据明细

### RED（断言级，非模块缺失）

先落签名骨架（`createPanelState()` 全空实现、`PromptHubPanel` 返回 `null`），再跑：

```
$ pnpm -C packages/dsh-prompt-hub exec vitest run tests/client/behaviors/panel-state.spec.ts tests/client/components/panels/prompt-hub-panel.spec.tsx --maxWorkers=1
 ❯ tests/client/components/panels/prompt-hub-panel.spec.tsx (10 tests | 10 failed)
 ❯ tests/client/behaviors/panel-state.spec.ts (13 tests | 10 failed)
⎯⎯⎯⎯⎯⎯ Failed Tests 20 ⎯⎯⎯⎯⎯⎯⎯
AssertionError: expected null not to be null                     ← 浮层根本没渲染
AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times  ← 写入不通知
AssertionError: expected [] to deeply equal [ 'writing' ]        ← 标签不切换
AssertionError: expected { open: false, …(1) } to be { open: false, …(1) }  ← 同值写入换了快照引用
RC=1
```

20 条全是 `AssertionError`，无一条 `Failed to resolve import` / `Cannot find module`。三条先绿的用例（初始空态、同值不通知、空筛选不通知）在骨架下本就成立，是实现后仍须成立的守门断言。

### 三次变异（各自转红 → 还原 → `RESTORED_OK`）

日志全文 `task-back/impl-6.2-mutation.log`，每次都是「改 → 跑 → `RC=1` → 还原 → 跑 → `RC=0` → `RESTORED_OK_N`」：

| 变异 | 失效断言（原文） | RC |
|---|---|---|
| ① `PANEL_GAP` 8 → 0 | `× 下边缘贴在卡片上边缘上方 8px…` → `expected 300 to be 292`；`× 高度上限收在视口内…` → `expected 292 to be 284`；`× 锚点推来新矩形后宽度与位置跟随…` → `expected 420 to be 412` | 1 |
| ② `createPortal` 目标 `document.body` → `body.firstElementChild` | `× portal 到 body…` → `expected <div>…</div> to be <body>…</body>` | 1 |
| ③ `panel-state` 的 `commit` 去掉通知循环 | `× setOpen(true) 换快照并通知订阅者一次` 等 5 条 → `expected "vi.fn()" to be called 1 times, but got 0 times`；`× 关闭态不渲染浮层…` → `expected null not to be null` | 1 |

三处还原后 `RC=0` + 独立的 `RESTORED_OK_1/2/3`。

### 几何怎么算（断言怎么成立的）

锚点值（用例里的固定矩形）：`left=120`、`width=640`、`top=300`；jsdom 视口 `1024×768`。

- **间距**：行内只写 `bottom`（面板底边到视口底的距离），`bottom = clamp(768 − (300 − 8), 8, 760) = 476`；断言时换算回视口坐标 `768 − 476 = 292 = top − 8`，即间距恰为 8px。故意不写 `top`：卡片上边缘会随高度变化，写死 `top` 会让面板忽远忽近（用例另断言 `style.top === ''`）。
- **宽度误差 ≤2px**：`width = min(rect.width, 1024 − 16) = 640`，断言 `|640 − 640| ≤ 2`；同一条用例还断言 `style.width === '640px'`（真取锚定值，不是 CSS 回落值）。宽度只有越出可用宽度时才收，收敛后仍不产生横向溢出。
- **水平对齐**：`left = clamp(120, 8, 1024 − 640 − 8 = 376) = 120`，断言 `left === 120`，与卡片左边缘逐像素相同。
- **不遮挡输入框 / 不越出视口**：`maxHeight = 768 − 476 − 8 = 284 = top − 8 − 8`；断言 `maxHeight === 284`（上边留 8px 视口边距），并断言 `maxHeight + bottom + 8 ≤ 768` 且 `bottomEdge − maxHeight > 0`。内容超高时在这一高度上限内由内容区 `overflow-y: auto` 内部滚动（样式表 `.content` 自身不滚、外壳 `.panel` 不滚），输入框与视口都不被侵入。
- **跟随**：锚点推来 `{ left: 40, width: 512, top: 420 }` 后 `width=512`、`left=40`、`bottomEdge=412`，同时断言卸载后订阅数归零。
- **首帧**：`useState` 的惰性初值直接调 `anchor.measure()`，第一次绘制就落在卡片上方；effect 里再订阅并复读一次（锚点实例被换掉时也靠这次复读收敛），因此不会出现「先在视口底部闪一帧再跳上去」。

### 降级态与 `null` 的处置判据

- **降级态（`rect.top >= viewport.height`）**：锚点降级链把 `top` 写成视口底沿哨兵（等于视口高），它**不是**卡片上边缘。判据是「哨兵即视口底沿」，因此这一态完全不碰 `top`：`bottom = 8px`（贴视口底固定）、宽度仍取锚点算出的宽度、`max-width: calc(100vw - 32px)`、`max-height: calc(100vh - 16px)`，水平居中（`left: 50%` + `translateX(-50%)`）。用例断言 `data-panel-placement="viewport"`、`bottom === 8`、`maxWidth`/`maxHeight` 为视口单位（若误走实测公式，高度上限会是像素值 284、且缺 `max-width`，直接转红）。
- **`null`（锚点连降级宽度都读不到）**：按 design 对 `null` 的措辞走视口兜底——与降级态同一形态，但**不编造宽度**（`style.width === ''`），横向交给 `max-width: calc(100vw - 32px)` 与水平居中，纵向贴视口底。判据：能读到的宽度来源一个都没有时，任何数值宽度都是编的；`max-width` 是唯一诚实的约束。用例断言不崩（对话框照常渲染在 body 下）、有可读名、无宽度、`bottom === 8`。
- 两种形态都带 `data-panel-placement` 标记（`anchor` / `viewport`），既是排查缝也是「形态不被当成数值巧合」的断言面。

### `panel-state` 的形状

- 快照：`{ open: boolean, filter: { query: string, tags: readonly string[] } }`，两项互不覆盖。
- 对外面：`getSnapshot()` / `subscribe(listener)` / `setOpen(open)` / `setQuery(query)` / `toggleTag(tag)` / `clearFilter()`——没有 `setTags`、没有条目、没有过滤结果、没有派生量。
- 通知规则：写入即换快照引用并通知一次；同值写入不通知、不换引用（`useSyncExternalStore` 因此不自激）；空筛选复用同一个 `EMPTY_FILTER` 引用，`clearFilter()` 对空筛选静默。
- 消费：浮层用 `useSyncExternalStore(state.subscribe, state.getSnapshot)` 取开合，关闭态整块不渲染；筛选状态本票只写不读（列表渲染归 6.4），筛选跨开关保留。

### 验收命令（完整回显与退出码在 `task-back/impl-6.2.log`）

- `pnpm -C packages/dsh-prompt-hub test` → `Test Files 15 passed (15) / Tests 497 passed (497)`，`RC=0`
- `pnpm exec oxfmt --check packages scripts` → `RC=0`
- `pnpm exec tsc -b packages/dsh-prompt-hub` → `RC=0`
- `node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-prompt-hub` → `Found 0 warnings and 0 errors.`，`RC=0`

日志时间 10:34:17 晚于末次源改动 10:33:55。未改 `tasks.md` / `design.md` / `requirements.md`，未建提交。
