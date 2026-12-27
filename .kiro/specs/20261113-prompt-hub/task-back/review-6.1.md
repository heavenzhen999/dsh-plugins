---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/review-6.1.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 6.1 (P) composer 实测宽度与定位订阅
- MECHANICAL_RESULTS:
  - Tests: PASS（定向 `vitest run tests/client/behaviors/panel-anchor.spec.ts --maxWorkers=1` → RC=0 / 4 passed；全量证据取 `impl-6.1.log`：13 files / 474 passed / RC=0，mtime 10:18:18 晚于末次源改动 10:18:14）
  - TBD/TODO grep: CLEAN（两个新文件 0 命中）
  - Secrets grep: CLEAN（`api_key|secret|Bearer|sk-` 0 命中）
  - Static checks: PASS（oxfmt --check RC=0、oxlint 0 warning 0 error，均为本轮独立复跑）
  - Boundary: WITHIN（仅新增 `src/client/behaviors/panel-anchor.ts` 与 `tests/client/behaviors/panel-anchor.spec.ts`）
  - Boundary audit: CLEAN（模块无任何 `import`，不引 React / 配置 / api；未提前写浮层几何、portal、焦点、panel-state 等 6.2/6.3 内容）
  - RED phase: VERIFIED（`impl-6.1-red.log` Tests 4 failed / RC=1，四条均为断言级：`expected null to deeply equal { left: 120, width: 640, top: 300 }`、`expected null to deeply equal { left: 16, width: 992, top: 768 }`、`expected [] to have a length of 1 but got +0`、`expected "vi.fn()" to be called once with arguments: [ { left: 10, width: 500, top: 200 } ]`；变异日志两条各 RC=1 且 `RESTORED_OK_1/2` + 4 passed）
- FINDINGS:

  1. 【点 1 · 唯一宽度来源】PASS。`measure()` 在卡片存在时直接返回 `{ left: box.left, width: box.width, top: box.top }`（`panel-anchor.ts:106-109`），实例化该 `getBoundingClientRect()` 结果，未与 CSS 变量、内容区宽度做任何加权/混合；字段集合恰为 `left`/`width`/`top`，`top` 取 `box.top` 即卡片**上边缘**（`PanelAnchorRect.top` 注释与 design:447-451 逐字一致）。

  2. 【点 2 · 降级链顺序与边界】PASS。`degrade()`（`:96-101`）顺序为 `readWidthVariable(--dsh-composer-card-max-width) ?? readWidthVariable(--dsh-chat-content-width)`，读不到才落到下一级；`Math.min(candidate, viewportWidth - 32)` 只在 `candidate !== null` 之后执行（短路在前，取小在后），与 design:460 的 `min(var, viewportWidth - 32)` 一致。非法值判定在 `readWidthVariable`（`:82-87`）：`Number.parseFloat` + `Number.isFinite && value > 0`，空串/`auto`/非正数一律视为读不到——测试 `:199` 用 `auto` 证明。全败返回 `null`：`measure()` 被 `expect(...).not.toThrow()` 包住（`:209`）后断言 `toBeNull()`（`:210`）；`subscribe()` 在节点缺失下同样被执行且后续正常投递 `null`（`:213-218`），若抛错该例会直接红。

  3. 【点 3 · 订阅语义】PASS。三种触发源齐挂：`window.addEventListener('resize', schedule)`（`:125`）、捕获阶段 `scroll`（`:126`）、`new ResizeObserver(schedule).observe(card)`（`:130-133`）。同帧合并由 `frame !== null` 早退实现（`:117-123`），用例证明「3 次触发（resize + scroll + RO 投递）→ `frames.size === 1` → 恰好 1 次回调」（`:156-164`），并验证合并期零回调。`top` 变化也走通：`:167-171` 把 box 改成 `top: 280`，断言回调与 `measure()` 同步跟到新 `top`。

  4. 【点 4 · 退订彻底性】PASS。退订函数三件齐备：`observer?.disconnect()`、`removeEventListener('resize')`、`removeEventListener('scroll', true)`、`cancelAnimationFrame(frame)` + 句柄置空（`:135-143`）。用例断言 `observer.disconnected === true`、挂起帧被清空（`frames.size === 0`），退订后三种触发源均零回调（`:232-243`），正好覆盖「挂起 rAF 未取消会多回调一次」的变异（变异日志第 2 条 `expected false to be true` 即该项）。

  5. 【点 5 · 测试是否够狠】PASS。4 例均为真实断言而非装配级：实测例与降级例用 `toEqual` 比对完整三字段数值；退订例比对 observer 目标、断连状态与帧表；RO 缺失例断言 `instances` 长度为 0 并证明退化后仍能拿到新值。`getBoundingClientRect` 原型级 spy、`ResizeObserver` 替身、`rAF`/`cancelAnimationFrame` stub、`getComputedStyle` spy 全在测试侧（`:106-135`），生产代码只有「运行时环境缺失」守卫（`typeof window/document/ResizeObserver`），**无测试专用分支**。

  6. 【点 6 · 边界与门禁】PASS。改动面仅两个新文件；未提前实现浮层/焦点/panel-state。`grep '§'` 对两个新文件 0 命中（注释与 `describe`/`it` 标题无裸 `§数字`）；`requirements.md` / `design.md` / `tasks.md` 均在 `git status` 中无改动（tasks.md 6.1 仍为 `- [ ]`，交由控制器勾选）。

  7. 【Suggestion】`ResizeObserver` 只在 `subscribe()` 时刻卡片已存在时才挂（`:129-133`）。若面板先于宿主卡片挂载、或会话切换替换了卡片节点，该实例不会补挂/换绑，此时仅靠 `resize` + 捕获 `scroll` 兜底（`measure()` 每次仍重新 `querySelector`，取值本身不会错）。建议 6.2 集成时确认「订阅先于卡片挂载」不可达，否则补一次「帧回调中发现卡片换绑则重新 observe」。

  8. 【Suggestion】降级路径的 `left` 取水平居中、`top` 取视口底沿（`:100`）是 design 未规定的取舍（已在 `:25-26` 明示「降级基准，非实测」）。请 6.2 按此接收：降级时面板底边 = 视口高 − 8，而不是某个卡片的实测上沿。

  9. 【FYI】design:460 的括号把「按聊天内容区宽度渲染并附 `max-width`」写在 `null` 分支上，本实现按票面「两级降级」把 `--dsh-chat-content-width` 做成**有值的第二级**、仅两变量都读不到才 `null`。二者都能自洽，票面（tasks.md:166）更具体，按票面执行；`max-width` 兜底随之为 6.2 的职责，需在 6.2 验收时显式覆盖。

  10. 【FYI】`.kiro/specs/.../task-back/decisions.md` 在 `git status` 中为 modified（+12 行），内容全部是 4.4 润色超时与两条未采纳裁决，与本票无任何关系，mtime 落在 10:18。不构成 6.1 的越界，但请控制提交时确认这是 4.4 的遗留、不是 6.1 的夹带。

- REMEDIATION: 无（APPROVED）。
- SUMMARY: 宽度唯一来源、降级链短路、三触发源订阅与 rAF 合并、退订三件齐收，均有断言级测试与变异证据支撑，改动严格落在 `client/behaviors/panel-anchor` 边界内。

## 证据明细

- 源码：`packages/dsh-prompt-hub/src/client/behaviors/panel-anchor.ts`（147 行，零 import）
- 测试：`packages/dsh-prompt-hub/tests/client/behaviors/panel-anchor.spec.ts`（263 行，4 例）
- 回执与日志：`task-back/impl-6.1.md`、`impl-6.1.log`（13 files / 474 passed / RC=0；oxfmt、tsc、oxlint 各 RC=0）、`impl-6.1-red.log`（4 failed / RC=1）、`impl-6.1-mutation.log`（2 failed | 2 passed → RESTORED_OK_1；1 failed | 3 passed → RESTORED_OK_2）
- 本轮定向复跑：`vitest run tests/client/behaviors/panel-anchor.spec.ts --maxWorkers=1` → RC=0 / 4 passed（落在 `/tmp/rev61-test.log`）；oxfmt、oxlint 对两个新文件独立复跑均 RC=0
- 规格对照：`requirements.md:21-22`（1.2 宽度跟随 / 1.3 内部滚动可用空间）、`design.md:438-466`（PanelAnchor 接口、降级链、`ResizeObserver` 退化、`scroll` capture）
