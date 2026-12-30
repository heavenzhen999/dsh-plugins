---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: typecheck=0 target-test=0 full-test=1 fmt=0 lint=0
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-4.1.log, .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-4.1-red.log
---

## 变更摘要

- `packages/dsh-open-in-editor/src/client/index.ts`：组合根接线。①两个贡献的挂载门改为 OR——会话为 `readShowMenuItems(scope) || readShowCopyDirectory(scope)`、工作区为 `readWorkspaceMenuConfig(scope).enabled || readShowCopyDirectory(scope)`；门只决定挂/摘，`mountedEnabled` 记录的是 OR 结果，两者都关才注销，重开按当前状态重挂。②在 `mountContextMenuFeatures` 内新增 `readSessionSettings` / `readWorkspaceSettings`（分别读取 `showMenuItems` / `showWorkspaceMenu`、`showCopyDirectory`、`editorPreferences`），作为 `readSettings` 传给对应贡献——`resolve` 每次现取最新快照，不再依赖重挂。③复用 `settingsObservableSource(scope)` 生成一次设置源，作为两个贡献的 `settingsSource` 并入 `observe`（未另拷实现）。④`SettingsScopeOf<T>` 由恒等交叉 `SettingsScopeLike<T> & { subscribe(...) }` 收敛为 `SettingsScopeLike<T>`。⑤设置卡仍在早退前注册（`registerSettingsCard(ctx)`，其内部包装 scope 与草稿控制由 3.2 提供），`contextMenus` 缺席仍走 `contextMenusOf` 判空 + `ctx.inject(['contextMenus'])` fail-open，`openInEditorMenu` 服务出口与 `inject` 声明未动。
- `packages/dsh-open-in-editor/src/client/components/menu/session-menu-contribution.ts`：删除本地 `EMPTY_PREFERENCES` 与硬编码默认值，`DEFAULT_SETTINGS` 的三项改引 `CONFIG_DEFAULTS.showMenuItems` / `CONFIG_DEFAULTS.showCopyDirectory` / `CONFIG_DEFAULTS.editorPreferences`（与 host schema 单一真源同源）。接线面（`readSettings` / `settingsSource` 可选字段）未改。
- `packages/dsh-open-in-editor/tests/client-index.spec.ts`：旧形状/旧门控断言改写为新形态，未删除用例。挂载门相关 5 例改为 OR 语义（只关单个开关仍挂载；三键全关才注销；连续切换用例显式带 `showCopyDirectory` 以免 fail-open 默认掩盖门）；会话形状 1 例改为顶层 `openWith` + `copy-path`、编辑器行在 `openWith.children`、`observe` 三个源（locale / 会话列表 / 设置）；新增 1 例「设置变化只重解析不重挂」——切 `showCopyDirectory` 与 `showMenuItems` 时 `registrations` 长度不变、`resolve` 输出随之变化（`['openWith','copy-path'] → ['openWith'] → ['copy-path']`），三者皆关才注销。
- `packages/dsh-open-in-editor/tests/client/components/menu/menu-service-integration.spec.tsx`：7 例旧断言改写为新形态。工作区/会话贡献均改为顶层 `['openWith','copy-path']`、编辑器行在 `openWith.children`、复制行带 `failureLabel` 与 `separatorBefore`；配置门控组改为 OR 门（工作区关但复制行开 → 贡献仍在且 `resolve` 只出 `copy-path`；三键全关才 `activeFor('workspace') === []`），设置卡断言随 3.3 改为三开关（`aria-checked` 三个 `false`，点位 `showMenuItems`）；官方同 order 共存用例的关会话步骤补 `showCopyDirectory: false`，否则 OR 门不会摘挂。另修正一处与设计一致的期望：贡献子项顺序按 `resolveEditorPreferences`（未写偏好 = 名册顺序），跨插件复用面仍按服务端顺序，用例注释与断言已分别标注。

## 证据明细

- TDD RED（`impl-4.1-red.log`）：改动前跑 `vitest run tests/client-index.spec.ts tests/client/components/menu/menu-service-integration.spec.tsx` → RC=1，`Test Files 2 failed` / `Tests 8 failed | 22 passed (30)`，8 条全为旧形态断言（`expected ['openWith','copy-path'] to deeply equal ['openWith']`、`['editor:zed', …]`）。
- 实现后、测试改写前的中场：同一命令 → `13 failed | 17 passed (30)`，多出的 5 条是旧「单开关即摘挂」门控断言与新 OR 门冲突——这些也属本票要求改写的旧形状，已随测试改写一并转绿。
- TDD GREEN（`impl-4.1.log` 第 2 段）：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client-index.spec.ts tests/client/components/menu/menu-service-integration.spec.tsx --maxWorkers=1` → RC=0，`Test Files 2 passed (2)` / `Tests 31 passed (31)`（client-index 23 + 集成 8）。
- `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0（`tsc --noEmit` 无输出）。
- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`（全包）：RC=1，`Test Files 1 failed | 39 passed (40)` / `Tests 2 failed | 773 passed (775)`。仅剩 `tests/locale-meta.spec.ts` 2 条（中/英描述设计值字面量未同步），为 4.3 承接项；本票承诺消除的 client-index（1）与 menu-service-integration（7）8 条红点全部转绿。
- `pnpm exec oxfmt --check`（4 个改动文件）：RC=0（`All matched files use the correct format.`）；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings`（同 4 文件）：RC=0，0 诊断。
- 可观察完成对照：组合根测试覆盖 OR 门（两贡献各一条）、开关变化重挂/注销、设置变化重解析（不重挂）、`contextMenus` 缺席 fail-open（既有「服务缺失 / 服务残缺」用例仍绿）、`configForms` 缺席设置卡默认成页（既有「无 configForms」用例仍绿）、重复卸载幂等（既有「卸载清理幂等」与「插件卸载」用例仍绿）；三开关全关时设置卡注入仍在、可渲染三开关并点击重新开启（集成用例最后一段先关后开两贡献均恢复）。
- 边界：仅上述 4 个 tracked 文件（`git status --porcelain` 其余未跟踪项均为 `.kiro/specs/**` 规格产物）；未改 `tasks.md`、未创建提交、未改共享包 `packages/dsh-plugin-shared/**`、未改 3.x 的实现文件、未改 `tests/locale-meta.spec.ts` 与静态门禁、未引入 feature flag、未改官方插件或宿主源码。

## 承接与待办

- `tests/locale-meta.spec.ts` 2 条期望字面量按新 `meta.description` 同步（4.3 承接）。
- 跨插件复用面（`OpenInAppMenu`）仍按服务端顺序渲染、菜单贡献按 `editorPreferences` 生效顺序渲染；本次只在用例注释与断言里区分这两种来源，未改组件（超出 4.1 边界，若需统一顺序由后续票裁决）。
