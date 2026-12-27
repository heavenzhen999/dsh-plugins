---
STATUS: READY_FOR_REVIEW
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.log（package test 474 passed / oxfmt / tsc / oxlint 四项 RC=0）、task-back/impl-6.1-red.log（4 条断言级红，RC=1）、task-back/impl-6.1-mutation.log（两条变异各 RC=1、各自还原后 RC=0 + RESTORED_OK）
---

## 变更摘要

- 新增 `packages/dsh-prompt-hub/src/client/behaviors/panel-anchor.ts`：纯行为模块，只读 DOM，不引 React、不读配置、不发请求。
- 导出面：`PanelAnchorRect`（只有 `left` / `width` / `top`）、`PanelAnchorListener`、`PanelAnchorApi`（`measure()` / `subscribe()`）、`createPanelAnchor()`。
- 宽度唯一来源是 `[data-composer-card]` 的 `getBoundingClientRect()`；降级链严格按序：① 读 `--dsh-composer-card-max-width` 与「视口宽 − 32px」取小 → ② 退到 `--dsh-chat-content-width`（同样取小）→ ③ `null`，每一级读不到值都不抛错。
- 订阅触发源三个：`ResizeObserver`（不存在时跳过，只靠窗口事件）、`resize`、捕获阶段 `scroll`；同一帧内多次触发由 `requestAnimationFrame` 合并成一次回调。
- 退订一次收三件事：`observer.disconnect()`、`removeEventListener('resize')` / `removeEventListener('scroll', true)`、`cancelAnimationFrame`；退订后三类触发都不再回调。
- 降级路径的位置基准：卡片缺失时没有可量对象，`left` 取水平居中、`top` 取视口底沿（面板底边据此上移 8px），注释已写明这是降级基准、非实测值。
- 新增 `packages/dsh-prompt-hub/tests/client/behaviors/panel-anchor.spec.ts`（4 例）：实测 + 同帧合并、降级链、退订、无 `ResizeObserver` 退化。
- jsdom 桩全在测试内：`getBoundingClientRect` 用原型级 spy、`ResizeObserver` / `requestAnimationFrame` / `cancelAnimationFrame` 用 `vi.stubGlobal`、`getComputedStyle` 用 spy 回答两个 CSS 变量；生产代码里没有测试专用分支。
- 未碰 `index.ts` / `i18n/` / `settings/`；未改 `tasks.md` / `design.md` / `requirements.md`；不建提交。

## 证据明细

### 1. RED（断言级，不是模块缺失）

`impl-6.1-red.log`：测试先写、实现为「只导出类型 + 空 `measure`/`subscribe`」（空实现只为让导入成立），`RC=1`、`Tests 4 failed (4)`，四条失败原因全是断言不成立：

```
     × 有 composer 卡片时返回该节点的实测矩形，同帧内多次触发只回调一次
     × 卡片缺失时按 CSS 变量逐级降级，全取不到返回 null 且不抛错
     × 退订后断开观察器、摘掉窗口监听并取消挂起的帧回调
     × ResizeObserver 缺失时不抛错，退化为窗口 resize 重测
AssertionError: expected null to deeply equal { left: 120, width: 640, top: 300 }
AssertionError: expected null to deeply equal { left: 16, width: 992, top: 768 }
AssertionError: expected [] to have a length of 1 but got +0
AssertionError: expected "vi.fn()" to be called once with arguments: [ { left: 10, width: 500, top: 200 } ]
```

### 2. 两次变异（`impl-6.1-mutation.log`，各自还原后独立确认）

| 变异 | 改法 | 结果 |
|------|------|------|
| ① 去掉 rAF 合并 | `schedule()` 改成 `listener(measure())` 直接回调 | `RC=1`，2 例转红：`expected "vi.fn()" to not be called at all, but actually been called 3 times`（同帧三连触发各回调一次）、`expected +0 to be 1`（退订用例的挂起帧消失）；还原后 `RC=0` `RESTORED_OK_1` |
| ② 退订不 `disconnect` | 删掉退订体里的 `observer?.disconnect()` | `RC=1`，1 例转红：`expected false to be true`（即 `observer.disconnected`）；其余 3 例仍绿，说明该断言专钉观察器断开；还原后 `RC=0` `RESTORED_OK_2` |

两次还原后 `diff` 与绿色版本逐字一致（回显 `SOURCE_IS_GREEN`），末次门禁日志晚于全部源改动。

### 3. 降级链三级各自怎么验

- 一级（卡片最大宽被视口截断）：卡片缺失 + `--dsh-composer-card-max-width: 1200px` → 期望 `{ left: 16, width: 992, top: 768 }`。992 = `min(1200, 1024 − 32)`，`left` = `(1024 − 992) / 2`，`top` = `window.innerHeight`（jsdom 768）。
- 一级（取小公式的另一侧）：同变量改 `640px`（小于视口上限）→ 期望 `{ left: 192, width: 640 }`。两侧都断言，「取小」的两支才算都验到，不是只验一个方向。
- 二级（退到聊天内容区宽度）：卡片最大宽置成 `auto`（非法值）+ `--dsh-chat-content-width: 748px` → 期望 `{ left: 138, width: 748 }`。这一步同时钉住「非法值等同于读不到」。
- 全失败：两个变量都清空 → `expect(() => anchor.measure()).not.toThrow()` + `toBeNull()`，钉住「节点缺失不抛错、全败返回 `null`」。同一个用例里还订阅了一次：事件触发 → flush → 回调恰好一次、收到 `null`，证明降级不是 subscribe 的例外路径。

### 4. rAF 合并与退订的断言方式

- **合并**：替身 `requestAnimationFrame` 把回调塞进 `Map<handle, callback>`，`frames.size` 就是当前挂起帧数。同一帧内 `resize` + `scroll` + `ResizeObserver.emit()` 三连触发后，先断言 `listener` 一次都没被调（证明不是同步回调），再断言 `frames.size === 1`（证明三次触发只排了一个帧）。`flushFrames()` 后断言恰好一次且带当时实测值；改 `box` 再触发，断言跟随到新值。
- **退订**：先排一个挂起帧（`frames.size === 1`）再退订 → 断言 `observer.disconnected === true`、`frames.size === 0`（挂起帧被取消）；随后 `observer.emit()` + `resize` + `scroll` 三连、再 `flushFrames()`，断言 `listener` 零调用。假 observe 器的 `emit()` 在 `disconnected` 后不投递（与浏览器一致），所以变异②的「漏 disconnect」必然现形。
- **无 `ResizeObserver`**：`vi.stubGlobal('ResizeObserver', undefined)` 下构造不抛错、替身实例数为 0；改 `box` 后 `resize` → flush 一次拿到新实测值，证明退化到窗口事件重测。

### 5. 其它口径

- 只出设计规定的三个字段：用例用 `toEqual` 整体比较，实现多出任何字段都会红，故「不自加字段」在断言层面被钉死。
- 生产实现无环境变量开关、无通用锚定工具、无浮层与焦点逻辑（6.2 / 6.3 的活）；`ResizeObserver` 缺失时的 `typeof` 判断与预渲染环境的 `typeof window` / `typeof document` 守卫都是运行时降级，不是测试专用分支。
- 全包 `pnpm -C packages/dsh-prompt-hub test`：13 files / 474 passed，`RC=0`；`oxfmt --check`、`tsc -b`、`oxlint` 三条 `RC=0`。
