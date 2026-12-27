---
STATUS: DONE
TASK: 9.1
RC: 0
EVIDENCE: task-back/impl-9.1.log
---

## 变更摘要
- 新建 `src/client/components/menu/visible-editors.ts`：`visibleEditorIds` / `defaultEditorId` / `resolveVisibleEditors` + 记忆键读写，成为唯一计算点。
- `menu/open-in-app-menu.tsx`：删掉本地 `visibleEditorIds`/`defaultEditorId`/记忆读写，改调共用实现；服务面包装层 `createOpenInEditorMenuFace(locale, settings)` 读同一 `showWorkspaceEditorRows` 开关当帧重渲染（scope 缺席恒开）。
- `workspace-menu/rows.tsx`：`visibleWorkspaceItems` 改调 `resolveVisibleEditors`；`readRememberedEditor` 收敛为 `readRememberedApp` 别名。
- `src/client/index.ts`：服务 provide 把 scope 交给包装层（服务面形状不变）。
- `tests/client/components/menu/service-face.spec.tsx`：+7 用例（共用计算真源、工作区行 == 共用输出、头菜单与服务面行/默认态/图标面逐项相同、工作区行图标同源、分歧回归、开关关闭零编辑器行 + 开启对照）。

## 证据明细
- RED：`task-back/impl-9.1.log`（RED1 = 测试引用的共用模块不存在 `Failed to resolve import .../visible-editors.ts`；RED2 = 服务面未接 scope 时 `开关关闭` 用例失败，17 passed / 1 failed）。
- 测试：`RC=1`（唯一失败 = 已知红点 `tests/smoke.spec.ts`、`tests/behaviors/index.spec.ts`，均 0 test 加载失败），`Test Files 2 failed | 23 passed (25)`，`Tests 416 passed (416)`；`service-face.spec.tsx` 19/19 绿。
- typecheck：`RC=2`，6 条 `error TS` 全在上述两个已知红点文件（`src/commands/*` 已删、`customCommands` 键已删）；本票触及文件 0 错。
- lint `RC=0`；`fmt:check` `RC=0`；`check:repo` `RC=0`（新建文件落在 `src/client/components/menu/` 允许面）。

## 遗留与承接
- 机械核验方式：三处都调 `resolveVisibleEditors`（同一导出函数），测试直接对它断言，并断言 `visibleWorkspaceItems`、会话头菜单 DOM、服务面 DOM 的行集合/默认态/图标 `d` 序列三者相等——任一处另写一份计算即失败（分歧回归用例给出具体反例：`vscode`/`cursor` 都未装而 `qoder` 已装时旧两份实现的行序与默认项不同）。
- 需求 7.2 的开关取值借 `readWorkspaceMenuConfig(scope).editorRows`（与工作区行菜单同一读面），未新增配置键、未改 `service.ts` 的服务面形状。
- 服务面在开关关闭时只渲染复制行（主半区不渲染）；该形态未在 `tasks.md` 明文规定，如与预期不符由控制器裁决。
- 已知红点 `tests/smoke.spec.ts`、`tests/behaviors/index.spec.ts` 未触碰，归 10.1。
