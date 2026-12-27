---
STATUS: DONE
TASK: 1.4
RC: 1
EVIDENCE: task-back/impl-1.4.log
---

## 变更摘要

- `src/client/behaviors/panel-anchor.ts` 重写为槽探针测量：`createPanelAnchor(target: PanelAnchorTarget)` 读 `target.current.getBoundingClientRect()`，按目标矩形给出 `{ left, width, top }`。
- `measure()` 在目标缺失、宽度 ≤0 或任一数值非有限时返回 `null`，不抛错；`subscribe()` 观察探针与其父容器（`ResizeObserver`）、窗口 `resize` 与捕获阶段 `scroll`，rAF 合帧，退订时断开观察器、摘监听并取消挂起帧。
- 删除 `COMPOSER_CARD_SELECTOR`、两个宿主 CSS 变量读取、`PanelAnchorSource` / `source` 降级来源标记与整条兜底链；模块内私有选择器与变量名零命中。
- 测试改为探针元素夹具（无私有属性）：透传矩形、缺失/零宽/负宽/非有限返回 `null`、两层观察与合帧单次回调、退订、`ResizeObserver` 缺失退化；新增 `panel-anchor-source.spec.ts` 钉住源码无私有选择器/CSS 变量/降级标记。
- 未改面板组件、按钮组件、剪藏模块、状态模块与 `tasks.md`，未创建提交；包内越界调用点的编译/运行落差见下方证据与 CONCERNS。

## 证据明细

- 锚点 spec：RC=0，`panel-anchor.spec.ts` 7 passed、`panel-anchor-source.spec.ts` 3 passed（共 10）。
- 包 test：RC=1，570 passed / 3 failed；3 条全在 `tests/client/components/panels/prompt-hub-launcher.spec.tsx` 的私有选择器 DOM 回焦用例（`resolveReturnFocus` 兜底回退，由 2.1/3.x 承接）。
- typecheck：RC=2，11 条错误，全部落在越界消费方：`prompt-hub-launcher.tsx`（`COMPOSER_CARD_SELECTOR` 导入 + 零参 `createPanelAnchor()`，2.1 承接）、`prompt-hub-panel.tsx` 与 `tests/client/components/panels/prompt-hub-panel.spec.tsx`（`rect.source`，2.3 承接）。
- 格式与门禁：`oxfmt` / `oxfmt --check` / `oxlint`（0 warnings / 0 errors）/ `node scripts/check-repo.mjs imports slots faces coordinates tests` 均 RC=0；锚点模块私有依赖检索零命中（RC=1）。
- 全文日志：`task-back/impl-1.4.log`（RED / GREEN / 包 test + typecheck / oxfmt / oxlint / 残留检索 / check-repo / FINAL 各段）。

---

model: deepseek-v4.1-flash；reasoning_effort: high
