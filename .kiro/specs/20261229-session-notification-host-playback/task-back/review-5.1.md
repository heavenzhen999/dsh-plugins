---
STATUS: APPROVED
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log
---

## 变更摘要（裁决）

5.1 在 `_Boundary: SettingsCard_`（外带本任务验收点所要求的字典与测试）内把 `CONFIG_FIELDS` 由 4 项扩到 9 项、按 design 顺序渲染；五项新字段规格全部由共享表 `CONFIG_FIELD_TABLE` 投影，新增 10 个 zh/en 文案键；并按 design「权限请求时机」（design.md:595）在设置卡侧实现 `Notification.requestPermission` 触发，桥只读权限状态。上一轮的阻断项（`quietHours` 空草稿回退吞掉「恢复默认 / 清空」）已按整改要求修好并补了两条用例，本轮三项验证与格式全绿，接受。

## 机械检查（本轮实测，晚于工作区最后一次改动 00:10）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | RC=0；23 files / 405 tests 全绿 |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0 |
| 客户端纯度门禁 | `node scripts/check/r-client/index.mjs` | RC=0（8 项） |
| 格式 | `npx oxfmt --check <三文件>` | RC=0 |
| 占位标记 | grep `TBD/TODO/FIXME/HACK/XXX` | 三文件 0 命中 |
| 密钥 | grep `api_key/secret/token/password/Bearer` | 0 处真实凭据（仅既有 `KEY.secret*` 文案键） |
| 边界 | `git status --porcelain` / `git diff --stat` | 3 文件：`src/client/components/settings/settings-card.tsx`、`src/client/i18n/index.ts`、`tests/client/components/settings/settings.spec.tsx`（+146/+31/+341）；WITHIN |
| RED | `task-back/impl-5.1-red.log` | VERIFIED：整改前 `Tests 2 failed | 403 passed (405)`，两条失败断言 `expected '23:00-08:00' to be ''`，与上轮阻断项同因 |

## 上轮阻断项的整改核对

- `settings-card.tsx:300` 回退条件改为 `draft.text === '' && spec.defaultValue !== ''`：只对默认文本非空的布尔 / 下拉回退（保留默认值成页 `DefaultValuesPage` 的空白草稿行为），`multiline`（静音时段）空草稿即空态、直接用 `draft.text`；`FieldRowSpec` 同步约束为带 `defaultValue` 的规格，类型面自洽。
- 新增用例 `settings.spec.tsx:946`：快照 `quietHours='23:00-08:00'` 且 `user` 层同值时点行内「恢复默认」→ 控件 `''`、复位转禁用、保存写 `[{op:'unset', path:['quietHours']}]`、快照回落空。
- 新增用例 `settings.spec.tsx:965`：手动清空 → 控件保持空、复位转禁用、保存写 clear 而非写回旧值。
- 与首轮 diff 逐行比对：本轮只新增这两例，未删改任何既有断言，无范围扩大。

## 逐条核对

- 九字段顺序：`CONFIG_FIELDS`、`CONFIG_FIELD_TABLE` 与 DOM 一致；断言在 `settings.spec.tsx`「九个字段按…排列」。
- 默认值：三开关为开、重复间隔默认 10、静音空（`shared/config.ts:15-25` 唯一真源，卡内回落同源）。
- 重复间隔：登记 `number`（存储形状）、呈现 `select`（五选项），测试证明落地为数值 `5` 且快照同步；对共享 `SettingsFieldRow` 的 select 字符串写回与 host 数值 union 的冲突是必要规避，非静默替换。
- 文案：10 个新键 zh/en 齐备并有字典契约用例。
- 试听 / 上传未回归：三行事件各带试听与上传、新增行无操作位，全包 405 例。
- 权限时机：只跟随已保存值 `false → true`；`Notification` 缺失或权限非 `default` 直接返回；拒绝被吞不阻断保存。六例覆盖（默认不申请、保存开启申请一次、granted/denied 不申请、不支持静默、拒绝不阻断、关闭保存不申请）。
- 边界：未改宿主半区、未改共享包、未改 `tasks.md`；`quiet-hours-editor.tsx` 属 5.2 未提前创建。

## 发现

1. **[Resolved]** 上轮 Important：`quietHours` 的「恢复默认 / 清空」在已保存非默认值时被旧值回填（显示与草稿不一致、复位钮仍可用）。本轮修法与用例均正确，RED 日志独立佐证了旧实现的失败形态。
2. **[Suggestion]** 首轮全量 RED 输出已被首次 GREEN 运行覆盖，报告只留抄录；本轮整改 RED 已按约定落 `.log`，后续任务注意先落盘再跑 GREEN。
3. **[FYI]** 权限申请跟随已保存值跳变，宿主别处把该值改 true 也会申请一次；实现者已在 CONCERNS 声明，`permission !== 'default'` 已限流，可接受。
