---
STATUS: DONE
TASK: 3.4
RC: 0
EVIDENCE: task-back/impl-3.4.log
---

## 变更摘要

- 全包回归四项均 RC=0：`test`（634 passed / 0 failed）、`typecheck`、`build`、`node scripts/check-repo.mjs`（25 段全过）；另跑共享包 `test`（326 passed）作为槽名 11 条与共享版本的运行期证据。
- 静态核查清零：`src/` 无 `[data-composer-card]`／`--dsh-composer-card-max-width`／`--dsh-chat-content-width` 的浮层定位引用（包内仅剩 `clip-action.ts:16` 的剪藏排除常量与根级 `--dsw-*` 主题 token）；无自绘遮罩与手写 dialog ARIA——删除确认唯一渲染位在 `prompt-hub-panel.tsx:614`，经 `delete-confirm-modal.tsx:31` 的宿主 `Modal` 承载；`src/**/*.tsx` 无任何槽注册调用（注册只出现在 `src/client/components/panels/register.ts:139/173` 的助手函数体内）。
- 共享包口径：`slot-names.ts` 11 条常量（含 `CONVERSATION_INPUT_OVERLAY_SLOT = 'conversation.input.overlay'`）且经 `client/index.ts:52` 导出；`slot-names.spec.ts` 钉新值 + 断言 11 条两两不同 + 只导出这 11 条；README 使用方清单登记 `dsh-prompt-hub` 的 `register.ts`／`register.spec.ts`；`docs/limits/plugin-shared.md` 十一条口径。四处版本点位（package.json／tests/version.spec.ts／README.md／docs/limits/plugin-shared.md）均 `0.17.0`，`src/version.ts` 无版本字面量，`check-repo` 无 `R-2-CM-SHARE-4`。
- 本包五处版本 lockstep 仍为 `0.17.0`（`package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`、`docs/limits/prompt-hub.md`），无 `0.16.0`／`0.18.0` 残留。
- 新增 `task-back/host-verification-checklist.md`：12 项机械已验证证据表 + HV-1–HV-9 宿主侧条目（同宽贴合、缩放/滚动跟随、高度受限内部滚动、Esc 两段顺序、遮罩取消、焦点回退、开关挂摘、会话隔离、剪藏排除），逐条给可执行步骤与可观察判据，状态均记「待人工验证」。
- 未启动真实宿主（避免污染当前 profile 与既有会话）；未改源码／测试／文档；未改 `tasks.md`；未创建提交。

## 证据明细

- `pnpm -C packages/dsh-prompt-hub test` → `RC_TEST=0`（`Tests 634 passed (634)`，失败 0）
- `pnpm -C packages/dsh-prompt-hub typecheck` → `RC_TYPECHECK=0`
- `pnpm -C packages/dsh-prompt-hub build` → `RC_BUILD=0`（仅既有 tsdown `external`/`noExternal` 弃用告警与根 `package.json` 无 `type` 的模块类型告警）
- `node scripts/check-repo.mjs` → `RC_CHECKREPO=0`（`check:repo通过（扫描 25 段 / 9 包…）`），全日志无 `R-2-CM-SHARE-4`
- `pnpm -C packages/dsh-plugin-shared test` → `RC_SHARED_TEST=0`（`Tests 326 passed (326)`，失败 0）
- 静态扫描：包内 `data-composer-card` 命中 1 处（`clip-action.ts:16` 剪藏排除常量，按任务口径属正当独立依赖）；`--dsh-*` 变量命中 0；`src` 内 `slots.register` 命中 2 处（均在 `register.ts` 助手函数体内），`.tsx` 命中 0；`role="dialog"` 仅浮层自身 `prompt-hub-panel.tsx:419`（需求 1.5 保留），删除弹窗侧 0。
- 全量日志：`task-back/impl-3.4.log`（342 行，五段命令原文与退出码）
- 宿主验证清单：`task-back/host-verification-checklist.md`

model: deepseek-v4.1-flash
reasoning_effort: high
