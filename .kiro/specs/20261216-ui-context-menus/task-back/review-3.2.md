---
STATUS: APPROVED
TASK: 3.2
RC: 0
EVIDENCE: task-back/review-3.2.log
---

## 变更摘要
- 核实 3.2 改动：新增 `menu/workspace-menu-contribution.ts`（id `dsh-open-in-editor.workspace`、target `workspace`、order 400；resolve 按可见编辑器名册顺序/同组去重生成 `editor:<id>` 行并末尾追加 `copy-path`；默认项用 `editor.default.<id>` 图标 key；observe 返回 locale 可观察源）与 `menu/editor-failure.ts`；新增 22 条贡献测试；`open-in-app-menu.tsx` 仅按设计抽出复用 editor-failure，行为不变。
- 实现核对：编辑器 `run` 打开成功后写记忆、失败经 `contextMenus.notify` 呈现映射文案并正常结束；复制 `run` 写 `target.path`、false/抛错以拒绝触发 `failureLabel`；探测失败/空表仍产出复制行；等待后 `signal.throwIfAborted()` 阻止过期结果；`run` 检查取消/注销与在飞去重；动作 id 唯一、顺序稳定。
- 独立复跑：typecheck RC=0；test RC=0（36 files / 668 tests）；`check-repo shared` RC=0；`check-repo slots` RC=1 仅 1 条 `context-menu-register.ts:66` 3.3 承接汇合告警；改动文件 oxfmt/oxlint RC=0。
- 边界：改动落在 `OpenEditorWorkspaceContribution` 与设计 File Structure Plan 指定的 editor-failure 复用；未改 `openInEditorMenu` 服务、tasks.md，未提交；`roadmap.md` 等为既有未提交改动。
- RED 证据在 `task-back/impl-3.2.log` 可核实（初始导入失败 RC=1；OFF flag 22 failed RC=1）；无占位标记与密钥。
- model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供。

## 证据明细
- `packages/dsh-open-in-editor/src/client/components/menu/workspace-menu-contribution.ts` 96 行：贡献常量、`registerWorkspaceMenuContribution(deps)`、动作构建与幂等 disposer；导入面仅共享窄契约类型、本包 i18n/data 模块与 `writeClipboard`，不依赖宿主菜单文案/DOM 形态（1.1–1.7、5.1–5.3、6.4）。
- `packages/dsh-open-in-editor/tests/client/components/menu/workspace-menu-contribution.spec.ts` 500 行 22 条：注册 id/target/order、可见行顺序与去重、默认态回落与图标 key、文案 zh/en、探测失败/空表、取消与新解析、locale 重解析、打开成功写记忆/失败 notify/在飞快照/注销保护、复制成功与两种失败路径。
- `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0。
- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1`：RC=0，36 files / 668 tests passed。
- `node scripts/check-repo.mjs shared`：RC=0；`node scripts/check-repo.mjs slots`：RC=1，仅 1 条 `packages/dsh-open-in-editor/src/client/components/menu/context-menu-register.ts:66: R-1-CL-SLOT-2`（3.3 承接）。
- `oxfmt --check` / `oxlint --deny-warnings` 四个改动文件：RC=0；`TBD|TODO|FIXME|HACK|XXX` 与密钥模式扫描零命中。
- `git diff` 仅含 `open-in-app-menu.tsx` 的 7 行删除/1 行导入替换（提取 `openEditorFailureText`），与旧 `workspace-menu-row.tsx` 的映射逻辑逐字一致。
- 原始命令输出见 `task-back/review-3.2.log`。
