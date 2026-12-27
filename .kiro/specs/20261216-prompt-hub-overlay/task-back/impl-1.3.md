---
STATUS: DONE
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.log
---

## 变更摘要

- `packages/dsh-prompt-hub/src/client/components/panels/clip-action.ts` 删掉 `import { COMPOSER_CARD_SELECTOR } from '../behaviors/panel-anchor.ts'`，自持 `COMPOSER_CARD_EXCLUSION_SELECTOR = '[data-composer-card]'`，既有 `COMPOSER_SEAT_SELECTOR` 留在原位；排除集合改为「座位 + 卡片 + 插件面标记」三个自持常量。
- 行为语义未动：选区判根（`[data-conversation-scroll]`）、排除、8000 码点截断、无选区不出浮标与提示流程一行未改。
- `tests/client/components/panels/clip-action.spec.ts`：新增「排除选择器自持」用例钉住两个常量取值；卡片排除用例标题去掉「面板定位的同一真源」（解耦后不再成立），断言不变。
- 新增 `tests/client/components/panels/clip-action-source.spec.ts`（node 环境）：源码不得再从锚点模块导入选择器、两个常量须在模块内就地声明；源码断言放 node 环境，避免 `import.meta.url` 在 jsdom 下不是 file 协议。
- 未改锚点模块、未改 tasks.md、未提交；改动面只有剪藏模块与其两个测试文件。

## 证据明细

- RED：`.log` 的 `=== RED: typecheck` 段，RC=2（`TS2305: clip-action.ts 无导出成员 COMPOSER_CARD_EXCLUSION_SELECTOR`）；`=== RED: test` 段，RC=1（Test Files 1 failed / Tests 548 passed）。
- RED（守卫用例可失败性）：`.log` 的 `=== RED(guard)` 段，临时还原旧导入后 1 failed / 1 passed，RC=1；撤回复原后 `=== GREEN(guard)` 段 2 passed，RC=0。
- GREEN：`.log` 的 `=== GREEN: 最终验证` 段，`typecheck` RC=0、`test` RC=0（Test Files 24 passed / Tests 568 passed）。
- 格式与门禁：同段 `oxfmt` RC=0、`oxfmt --check` RC=0、`oxlint` RC=0（0 warnings / 0 errors）、`check-repo imports slots faces coordinates tests` RC=0。
- 全文日志：`task-back/impl-1.3.log`。

---

model: deepseek-v4.1-flash；reasoning_effort: high
