---
STATUS: READY_FOR_REVIEW
TASK: upload-state
RC: 0
EVIDENCE: task-back/impl-upload-state.log
---

## 变更摘要

- `notifications-section.tsx` 维护每事件行独立的 `uploading` 状态与 `uploadLocks` 防并发：校验（≤2MB / mp3）通过后才进入上传中态，成功 / 失败均在 `finally` 清除并恢复按钮。
- 上传中该行「试听」「上传」在既有 `!state.writable || state.saving` 基础上叠加禁用，上传按钮文案切 `t(KEY.uploading)`；其它行、开关与「恢复默认」不受影响；失败仍在行内 `role="status"` 显示且不吞异常。
- `i18n/index.ts` 新增 `KEY.uploading`：zh `上传中…`、en `Uploading…`。
- 测试先行：`settings.spec.tsx` 新增上传中 / 成功 / 失败 / 校验失败 / 字典键锁步用例（deferred `putCustomAudio`，无 timer 睡眠）；`copy-audit.spec.ts` 读数 20 → 21。
- 文档就地同步：`README.md` 行内上传、`docs/limits/session-notification.md` 提示音契约、差异登记状态与方案 A 落点 / 取舍 / 关闭条件。

## 证据明细

- RED：`task-back/impl-upload-state-red.log`，命令 `pnpm -C packages/dsh-session-notification test --maxWorkers=1`，RC=1，失败 5 / 通过 266（2 files failed / 16 passed）：4 条上传中态用例因实现尚未有上传中态 / 文案键而失败，`copy-audit` 因分母仍为 20 失败。
- 最终验证（原始输出见 `task-back/impl-upload-state.log`）：
  - `pnpm -C packages/dsh-session-notification typecheck` RC=0
  - `pnpm -C packages/dsh-session-notification test --maxWorkers=1` RC=0（18 files / 271 tests passed，失败 0）
  - 自查：`node scripts/check-repo.mjs docs limits spec` RC=0；4 个改动源 / 测试文件 `oxlint --deny-warnings` RC=0、`oxfmt --check` RC=0
- 改动文件：
  - `packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx`
  - `packages/dsh-session-notification/src/client/i18n/index.ts`
  - `packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx`
  - `packages/dsh-session-notification/tests/client/i18n/copy-audit.spec.ts`
  - `packages/dsh-session-notification/README.md`
  - `docs/limits/session-notification.md`
  - `docs/todo/20261216-配置页表单修订SC-3上传中态差异.md`
  - `.kiro/specs/20261215-config-page-form-revision/task-back/impl-upload-state.md` / `.log` / `-red.log`
- 依据：`requirements.md` 4.5、5.2；`design.md`「Notifications Client：音量滑块」；`ui-design.md` SC-3（状态覆盖、核对要点 5）；稿面 `03-session-notification.html:225-237` 上传中样张；差异登记第 4 节方案 A。
- 边界核对：未改共享包、其它包、`src/shared/config.ts`、`src/client/behaviors/**` 实现、`tasks.md`、`.kiro/specs/**` 规格产物；未创建提交。
