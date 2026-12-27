---
STATUS: READY_FOR_REVIEW
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log
---

## 变更摘要

- `src/shared/config.ts` 音量字段表行改为 `slider` 形态：`min: 0` / `max: 100` / `defaultValue: 80` / `unit: '%'`，移除 `hintKey`；`NumberFieldEntry` 收窄为 `SliderFieldEntry`，`configFieldOf('volume')` 返回滑块字段行，值面与默认值派生不变，host 侧 `src/behaviors/config.ts` 与 `src/client/index.ts` 消费的 `min` / `max` / `defaultValue` 保持兼容。
- `notifications-section.tsx` 音量字段改用共享滑块规格（`kind: 'slider'`、`unit: '%'`、不传 `hintKey`），删除音量区独立「试听」动作行与包装节点；事件行「试听」「上传」「已上传」「清除」与行内 `role="status"` 错误逻辑保持，事件行试听仍按草稿音量 `previewKindSound(kind, { volume })` 发声。
- `notifications-section.module.css` 删除不再使用的 `.volumeActions` / `.actionLabel` / `.actionButton` 样式；`i18n/index.ts` 从 `KEY` / `zh` / `en` 同步删除 `hintVolume`（`0 – 100。` / `0 – 100.`），保留事件行在用文案。
- 测试先行更新：`settings.spec.tsx` 覆盖滑块形态 / 读数 / 无说明句 / 无独立试听行 / 拖动只改草稿 / 复位 / 三事件行动作与无说明 / 只读禁用 / 字典清理与 zh-en 锁步；`config.spec.ts` 覆盖字段表滑块规格。
- 未改共享包、试听 / 上传行为实现、其它包与 `tasks.md`；未创建提交。

## 证据明细

- RED（实现前失败输出）：`task-back/impl-3.3-red.log`，`pnpm -C packages/dsh-session-notification test --maxWorkers=1` RC=1，2 files / 8 tests failed（258 passed，266 total）；失败点含音量仍是 `kind: 'number'` / `inputMode=numeric`、旧说明句与独立试听行仍渲染、`hintVolume` 未删除。
- 最终验证（完整输出见 `task-back/impl-3.3.log`）：
  - `pnpm -C packages/dsh-session-notification typecheck` RC=0
  - `pnpm -C packages/dsh-session-notification test --maxWorkers=1` RC=0（18 files / 266 tests passed，失败 0）
- 改动文件：
  - `packages/dsh-session-notification/src/shared/config.ts`
  - `packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx`
  - `packages/dsh-session-notification/src/client/components/settings/notifications-section.module.css`
  - `packages/dsh-session-notification/src/client/i18n/index.ts`
  - `packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx`
  - `packages/dsh-session-notification/tests/behaviors/config.spec.ts`
- 依据：`requirements.md` 4.1、4.2、4.3、4.4、4.5、5.2；`design.md` Boundary Commitments、Architecture、File Structure Plan、Components and Interfaces → Notifications Client：音量滑块、Testing Strategy；`ui-design.md` SC-3；`docs/standards/2-client-配置页形态.md` R-2-CL-CFG-12′ / -14′ / -15 / -24′（仅核对，未改规则面）。
- 补充检查：改动文件 `oxfmt --check` RC=0（已对测试文件格式化）、`oxlint --deny-warnings packages/dsh-session-notification` RC=0。
