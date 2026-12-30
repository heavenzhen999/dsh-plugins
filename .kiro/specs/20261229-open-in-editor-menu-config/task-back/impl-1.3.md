---
STATUS: READY_FOR_REVIEW
TASK: 1.3
RC: typecheck=0 test=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.3.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.3-red.log
---

## 变更摘要

- `packages/dsh-open-in-editor/src/shared/editor-preferences.ts`（新增）：共享纯解析 `resolveEditorPreferences(installedIds, preferences)` 与结果类型 `ResolvedEditorPreference`。实现只用名册成员集合（`EDITOR_ORDER`）+ 已安装集合：偏好条目按输入顺序遍历，只接受「已安装且属于名册」且未出现过的 id，`visible` 取该 id 首次出现的值；随后按 `EDITOR_ORDER` 顺序把偏好未列出的已安装 id 追加在末尾并置 `visible: true`。无 IO、无 React、无配置库依赖；只读输入数组，不写回、不排序输入本身。
- `packages/dsh-open-in-editor/tests/shared/editor-preferences.spec.ts`（新增）：11 条契约用例 —— 空已安装、无偏好按名册顺序全显（与已安装输入顺序无关）、偏好顺序优先、隐藏项保留且 `visible: false`、未列项按名册顺序追加且默认显示、重复 id 以首次出现的顺序与显示值为准、偏好中名册外 id 忽略、已安装输入中名册外 id 忽略、偏好中未安装 id 忽略且不占顺序位、结果唯一且 id 均属名册与已安装交集、输入数组不被修改（冻结数组 + 快照比对）。
- 复用面：函数落在 `src/shared/`（host 与 client 两半区同一真源），菜单贡献与设置卡表格按设计契约直接 import 本函数即可复用同一解析结果；实际接线在其下游票（菜单动作构造器、已安装软件表格），本票未改动任何菜单或设置卡代码。
- 边界：未改 `.kiro/specs/**` 下 tasks.md，未创建提交，未改共享包，未引入 feature flag，未改 `src/shared/editor-catalog.ts` / `config.ts` / 类型面；改动仅落在 `_Boundary: EditorPreferenceResolver_` 及其实测文件。

## 证据明细

- TDD RED 原始输出：`.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.3-red.log`；先只落测试、实现文件缺席，`vitest run tests/shared/editor-preferences.spec.ts --maxWorkers=1` 得 RC=1，`Cannot find module '../../src/shared/editor-preferences.ts'`，`Test Files 1 failed (1)` / `Tests no tests`。日志内宿主路径按仓规范改写为 `~/...`，其余逐字保留。
- TDD GREEN：补上实现后同一命令 RC=0，`Test Files 1 passed (1)` / `Tests 11 passed (11)`。
- `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`：RC=1；36/37 测试文件、661/664 用例通过。唯一红点仍是 `tests/client/components/settings/open-in-editor-fields.spec.ts` 的 3 条下游字段面断言（字段数/字段名/默认值表要对齐四键），票面已声明属 2.1 / 3.3 承接；本票未越界修改。以上三段输出同落 `task-back/impl-1.3.log`（含各自 RC 标记）。
- 附带门禁自查：`pnpm check:repo` RC=0（6 项扫描通过）；对两个新增文件跑 `oxlint --config .oxlintrc.json --format=unix --deny-warnings` RC=0。
- 可观察完成：解析测试全部通过；解析函数位于共享面、单一签名供菜单与设置卡直接复用。
