# impl-3.3 回执 · 声音提醒：音量试听与事件行动作

- 任务：3.3（行为类：UI 与交互变化；按 RED → GREEN 走 TDD）
- 特性：20261214-config-page-design-alignment
- 状态：READY_FOR_REVIEW
- 工作目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-da2e0d15`
- 边界遵守：只改 `packages/dsh-session-notification`；未改共享层、其它包、`tasks.md`；未建提交。

## 改动

- `notifications-section.tsx`
  - 音量字段区加独立「试听」动作行（label `试听` + 按钮 `试听`，文案取 `KEY.preview`）；点击调用 `previewKindSound('completed', { volume })`（素材复用完成音）。
  - 新增 `draftVolumeOf(volumeDraft.text, value.volume)`：试听音量取当次输入框草稿（合法数字直接用，空/非法草稿才回落已保存值）；音量行与三条事件行试听都读该草稿音量，不读已保存 `value.volume`。
  - 事件行的「试听 / 上传 / 已上传 / 清除」合并进同一行容器（`.subactions`），行内错误 `role="status"` 另起一行常驻。
  - 模块头注释就地改写为当前形态。
- `notifications-section.module.css`
  - 新增 `.volumeActions` / `.actionLabel`（音量试听动作行，label 在左、按钮在右）。
  - 删除 `.rowControls` / `.uploadRow` 两段靠右对齐布局，新增 `.subactions`（`justify-content: flex-start`，单行左起）与 `.subaction`（无边框、无内衬、无底色、12px 说明档文字按钮，hover/焦点/禁用态齐备）。
- `tests/client/components/settings/settings.spec.tsx`
  - 新增 5 个断言点：音量行试听按草稿音量发声且不写配置；三条事件行试听按草稿音量发声；事件行动作同父同行且试听在前、上传紧随；动作组左对齐且为文字按钮（CSS 源断言）；只读态音量试听按钮禁用。

## TDD 过程

### RED

先加测试、生产代码未改时执行 `pnpm -C packages/dsh-session-notification test`：
`RC=1`，`Tests 5 failed | 262 passed (267)`。失败均为功能缺失：音量行无「试听」按钮、事件行试听仍传已保存音量 30（期望 45）、试听/上传分属两个靠右行容器、module 无 `.subactions` 规则。全文：`task-back/red-3.3.log`。

### GREEN

实现后执行同一命令：`RC=0`，`Test Files 18 passed (18)`，`Tests 267 passed (267)`。全文：`task-back/test-3.3.log`。

## 验证命令

| 命令 | RC | 摘要 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-session-notification test` | 0 | `Test Files 18 passed (18)` / `Tests 267 passed (267)` | `task-back/test-3.3.log` |
| `pnpm -C packages/dsh-session-notification typecheck` | 0 | `tsc --noEmit` 通过 | `task-back/typecheck-3.3.log` |
| `pnpm exec oxfmt --check packages scripts` | 0 | `All matched files use the correct format.`（730 文件） | `task-back/oxfmt-check-3.3.log` |
| `node scripts/check-repo.mjs` | 0 | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` | `task-back/gate-3.3.log` |

## 需求与设计核对

- 需求 7.1：音量行渲染「试听」动作行（按钮可点，只读/保存中禁用），未保存草稿时点击按当前输入框音量播放一次完成音。
- 需求 7.2：音量行与三条事件行试听统一走 `draftVolumeOf(volumeDraft.text, …)`，改草稿后均按新音量发声，不读已保存值。
- 需求 7.3：每个事件行的试听/已上传/清除/上传同处 `.subactions` 单行、行首左起，使用无边框无内衬的文字按钮外观，不再各占一行靠右。
- 设计 `Components and Interfaces → 包内 → 声音提醒配置段`、`File Structure Plan` 的 `notifications-section.tsx` 行、`Requirements Traceability` 7.1–7.3。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 3.3
- TASK_BRIEF: 声音提醒音量行新增按草稿音量播放的「试听」，事件行「试听 / 上传」改为同行行首文字按钮组。
- FILES_CHANGED: packages/dsh-session-notification/src/client/components/settings/notifications-section.module.css, packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx, packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx
- REQUIREMENTS_CHECKED: 7.1, 7.2, 7.3
- DESIGN_CHECKED: Components and Interfaces（声音提醒配置段）, File Structure Plan（notifications-section.tsx）, Requirements Traceability 7.1–7.3
- RED_PHASE_OUTPUT: pnpm -C packages/dsh-session-notification test → RC=1，Tests 5 failed | 262 passed（音量行无试听、事件试听仍取已保存音量、两动作分属两行、缺 .subactions 规则）
- TESTS_RUN: pnpm -C packages/dsh-session-notification test → RC=0，18 files / 267 tests passed；typecheck RC=0；oxfmt --check RC=0；check-repo RC=0
- CONCERNS:
- BLOCKER:
- BLOCKER_REMEDIATION:
- MISSING:
- EVIDENCE: .kiro/specs/20261214-config-page-design-alignment/task-back/impl-3.3.md, red-3.3.log, test-3.3.log, typecheck-3.3.log, oxfmt-check-3.3.log, gate-3.3.log
