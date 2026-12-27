---
STATUS: DONE
TASK: 2.5
RC: 1
EVIDENCE: task-back/impl-2.5.log
---

## 变更摘要

- 新建 `prompt-hub-overlay.tsx`：槽条目渲染宽度铺满、零高、`pointer-events: none` 的探针 div，并以该节点建 `createPanelAnchor` 锚点实例；探针独立于面板，面板自行 portal 到 body。
- 会话状态、触发引用、`saveEntry`/`deleteEntry`、`onReturnFocus` 原样接到 `PromptHubPanel`；`entries`/`degraded` 不抄传，面板继续读会话状态里的共享库快照。
- 草稿面：宿主 `useInput` 每帧无条件取 `draft`（模块级选择器常量），缺省时同一位置以空串兜底；`inputActions` 与缺省动词（插入被拒 + 整段写入空操作）合并成完整 `PromptDraftActions` 再交给面板。
- 文案：`t ?? identityTranslate`，宿主合成文案优先，缺省回退既有键。
- 新增 `prompt-hub-overlay.module.css`：`.probe` 铺满宽度、零高、不接收指针，且不 `display: none`、不 `visibility: hidden`。
- 新增 `prompt-hub-overlay.spec.tsx`（9 例）与 `prompt-hub-overlay-source.spec.ts`（2 例）：探针挂槽容器且未被隐藏、未打开不渲染面板、打开后 portal 到 body 并以探针矩形为锚点、打开聚焦搜索框、实时草稿换行追加、空串兜底、保存/删除面接线、宿主文案优先与键回退、探针样式声明。
- 未改 launcher、锚点模块、面板、register、client/index、其它模块与 `tasks.md`；未创建提交。

## 证据明细

- RED：RC=1；实现前浮层用例无一执行（`Failed to resolve import .../prompt-hub-overlay.tsx`，`Test Files 1 failed | Tests no tests`）；随后对探针 `height: 0` 与实时草稿读数做变异复核，2 条断言按预期变红、恢复后全绿。
- typecheck：RC=2；13 条错误全为既有中间态文件（`register.ts` 8 条、`client/index.ts` 5 条，3.1/3.2 承接），本任务 4 个文件 0 条。
- test（全包）：RC=1；610 例 608 通过，2 条失败为既有 `tests/client/index.spec.ts` 装配面「草稿读面」用例（与 2.4 同两条，3.1/3.2 承接）；本任务 11 例全绿。
- 格式/门禁：`oxfmt --check` RC=0、`oxlint` 0 warnings / 0 errors、`node scripts/check-repo.mjs faces styles tests coordinates slots halves` RC=0、`barrel imports packages` RC=0。
- 全文日志：`task-back/impl-2.5.log`。

model: deepseek-v4.1-flash；reasoning_effort: high
