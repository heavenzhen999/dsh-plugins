---
STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: 0
EVIDENCE: .kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-1.2.log
---

> 配置/设置卡任务，跳过 Feature Flag Protocol；按 TDD 先写测试并留下 RED 失败输出；未改 `tasks.md`；未创建提交。

## 变更摘要

- `src/shared/types/config.ts`：新增 `ClipAnchorDirection = 'up' | 'down' | 'left' | 'right'`，`ConfigValues` / `Config` 扩为 `promptButtonEnabled`、`clipButtonEnabled` 与 `clipAnchorDirection`（`Volatile` 类型）；`src/shared/types/index.ts` 转出该方向类型。
- `src/shared/config.ts`：新增 `CLIP_ANCHOR_DIRECTIONS`、`isClipAnchorDirection` 守卫，`CONFIG_DEFAULTS` 补 `clipButtonEnabled: true` 与 `clipAnchorDirection: 'down'`；默认值唯一声明处保持在此。
- `src/host/behaviors/config.ts`：schema 新增 `clipButtonEnabled` 布尔与 `clipAnchorDirection` 四向枚举（`z.union([z.const(...), ...])`），均引用 `CONFIG_DEFAULTS` 且保持 `.volatile()`。
- `src/client/components/settings/fields.ts`：`FIELDS` 扩为三项（boolean、boolean、select）；方向下拉选项顺序取自 `CLIP_ANCHOR_DIRECTIONS`，四向文案键取本包字典，默认值引用 `CONFIG_DEFAULTS`。
- `src/client/components/settings/settings-card.tsx`：不再使用 `createBooleanOnlySettingsCard`，改为遍历字段表调用共享 `SettingsFieldRow` 与 `booleanOnlyFieldRowLabels`；boolean 编辑转 `next === 'true'`，select 编辑传字符串，`onReset` 调 `actions.reset(field)`；保留根标记、每行常驻「恢复默认」与禁用态；不修改共享包源码。
- `src/client/i18n/index.ts`：新增 `settingsClipButtonRow/Hint`、`settingsClipAnchorRow/Hint`、`settingsClipAnchorUp/Down/Left/Right` 的 zh/en 文案，键前缀属既有 `settings` 分区。
- 测试同步：`tests/host/behaviors/config.spec.ts`、`tests/client/components/settings/fields.spec.ts`、`tests/client/components/settings/settings-card.spec.tsx`、`tests/client/components/settings/register-render.spec.ts`、`tests/client/i18n/locales.spec.ts`、`tests/client/behaviors/smoke.spec.ts`（配置夹具补齐三项）。未触碰 `switches.ts`、`client/index.ts`、`client/behavior` 与剪藏模块。

## 需求与设计核对

- Requirements：1.1（三项配置、默认 true/true/down）、1.2（每项标签/说明/常驻恢复默认、无「已覆盖」）、1.3（单字段复位不改它项）、1.5（默认值单一来源）、5.1（三项设置卡均渲染可编辑，不按环境隐藏）、5.4（未为桌面入口另设开关）、6.3（新增 zh/en 文案、不硬编码）。
- Design：Boundary Commitments（配置值面/host schema/设置卡字段表 i18n、不改共享源码）；`PromptHubConfig`（类型、常量、守卫与 schema 声明）；`SettingsCard 与 FIELDS`（字段顺序、共享行标签、编辑值转换、复位、禁用态）；File Structure Plan 与 Testing Strategy 对应用例。
- 共享使用方清单登记按任务边界留待 3.2 收口；未跑全仓 `check:all`。

## 证据明细

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| RED | `pnpm -C packages/dsh-prompt-hub test` | `RC=1`，5 个文件失败 / 23 个用例失败（647 用例中 624 通过）；关键失败：`expected ['promptButtonEnabled'] to deeply equal ['clipAnchorDirection', …(2)]`、`expected undefined to deeply equal ['up', 'down', 'left', 'right']`、`expected FIELDS… to have a length of 3 but got 1`、`expected [ … ] to have a length of 3 but got 1`、`CLIP_ANCHOR_DIRECTIONS is not iterable` |
| FINAL typecheck | `pnpm -C packages/dsh-prompt-hub typecheck` | `RC=0`（`tsc --noEmit` 无报错） |
| FINAL test | `pnpm -C packages/dsh-prompt-hub test` | `RC=0`，`Test Files 29 passed (29)`、`Tests 679 passed (679)` |
| 原始输出 | `.kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-1.2.log` | 含 RED 段与 FINAL typecheck/test 全文及各自退出码 |

## 备注

- `impl-1.2.log` 不提交；`tasks.md` 未改；未创建提交。
- 本任务范围外仍需后续任务承接收口：配置读取面（1.3）、共享使用方清单与文档（3.2）。
