---
STATUS: READY_FOR_REVIEW
TASK: 1.4
RC: typecheck=0 test=1
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.4.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.4-red.log
---

## 变更摘要

- `packages/dsh-open-in-editor/src/client/components/menu/register.ts`（修改）：新增 `readShowCopyDirectory` —— 缺 scope / 非 ready / 字段缺失或非布尔一律 `true`（fail-open 默认开启），仅显式 `false` 关闭。
- 同文件新增 `readEditorPreferences` —— 缺 scope / 非 ready / 字段缺失或非数组 → 空数组（共享冻结实例）；数组内只保留 `{ id: string, visible: boolean }` 条目，非对象 / 数组条目 / 非字符串 id / 非布尔 visible 一律过滤，重复 id 以首次出现的顺序与显示值为准；逐项重建结果对象，不改写、不返回输入数组本身。
- 同文件新增 `settingsObservableSource(scope)` —— 把设置 scope 适配为 `ContextMenuObservableSnapshot<unknown>`（`getSnapshot` 现读、`subscribe` 直通、disposer 原样透传），供菜单贡献并作 `observe` 的设置触发源；不缓存旧值，每次解析按最新快照。`SettingsScopeLike` 相应补上 `subscribe` 以对齐设计契约签名（真实 `configForms.get` 返回值即此形状），删除与它同形且无引用的冗余类型 `SettingsScopeRead`。
- 抽出 `readyValueOf(scope)` 统一 fail-open 取值口径（缺 scope 或 `status !== 'ready'` 视为无值，由各读取函数落默认值）；`readShowMenuItems` / `readWorkspaceMenuConfig` 语义不变、改为复用该口径。
- `packages/dsh-open-in-editor/tests/client/components/menu/register.spec.ts`（修改）：新增 14 条用例，分三组覆盖缺 scope、`loading` / `unavailable`、字段缺失、非法布尔（`'false'` / `0` / `1` / `null` / `{}` / `[]`）、值非数组、非法偏好条目、重复 id、冻结输入不被改写、每次现读不快照缓存，以及观察源的现读 / 订阅 / 退订与「设置变化 → 按最新快照重新解析开关与偏好」。
- 边界：仅改 `_Boundary: ConfigReaders_` 的实现与测试两文件；未接线菜单贡献（2.3 / 2.4）与客户端组合根（4.1），未改 locale / 会话列表观察链，未改 `tasks.md`，未创建提交，未改共享包，未引入 feature flag。

## 证据明细

- TDD RED：`.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.4-red.log`；先落测试（spec mtime 19:36:08）、实现未写，`vitest run tests/client/components/menu/register.spec.ts --maxWorkers=1` RC=1，`Test Files 1 failed (1)` / `Tests 14 failed | 9 passed (23)`（日志内 `Start at 19:36:19`，早于实现文件 mtime 19:36:38）；失败签名为 `TypeError: readShowCopyDirectory is not a function` / `readEditorPreferences is not a function` / `settingsObservableSource is not a function`，既有 9 条仍绿，证明新增用例非空转且未回归既有读面。
- TDD GREEN：补上实现后同命令 RC=0，`Test Files 1 passed (1)` / `Tests 23 passed (23)`（`Start at 19:36:44`）。
- `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`：RC=1；37 个测试文件 36 通过、678 条用例 675 通过。3 条红点全在 `tests/client/components/settings/open-in-editor-fields.spec.ts`（「字段数 = 配置项数 = 2」「字段名表」「默认值表对齐四键」），属 1.2 扩键遗留、由 3.2 / 3.3 的 `fields.ts` 接线承接，本票边界外且未越界修改。以上三段输出与各自 RC 标记同落 `.kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-1.4.log`。
- 静态自查：两个改动文件 `oxlint --config .oxlintrc.json --format=unix --deny-warnings` RC=0；`pnpm check:repo` RC=0（扫描 6 项通过）。两份日志内宿主绝对路径按仓规范改写为 `~/...`。
- 可观察完成：配置读取测试通过；观察源用例证明订阅者在设置变化时被触发、`resolve` 随后按最新快照读取到新的 `showCopyDirectory` 与 `editorPreferences`，观察源可被菜单贡献直接用于 `observe`。
