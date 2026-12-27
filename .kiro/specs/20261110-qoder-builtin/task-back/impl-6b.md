---
STATUS: READY_FOR_REVIEW
TASK: 6b
RC: 0
EVIDENCE: .kiro/specs/20261110-qoder-builtin/task-back/impl-6b.log
---

# 任务 6b · 让管理弹窗也显示复制行（需求 6.1 字面成立）

## 变更摘要

- 核实结论：`showCopyPath` 在 `packages/dsh-git-worktree` 内**只为一处传 `false` 而存在**（`src` 内除本文件外零引用，`src`/`tests` 全仓 grep 无其它语义用途）→ 按最小改动整条删除，菜单走默认（`showCopyPath !== false` 即渲染复制行）。
- 点位 1 `src/client/components/base/worktree-manager-modal.tsx:50-64`：删 `showCopyPath?: boolean` 字段及其「固定 false」注释；接口头注释由「三项」改为「两项」并就地写明 `sessionId` 属会话场景、`showCopyPath` 恒不传（需求 6.1），新旧说法不并存。
- 点位 2 同文件 `:634-637`：调用点删 `showCopyPath={false}`，就地注释「不传 → 契约缺省渲染复制行（需求 6.1）」。
- 点位 3 `tests/client/components/panels/manager-modal.spec.tsx:194-196 / :493-509 / :1283-1297`：替身契约注释去掉 `showCopyPath`；「行内装配」与 `C1` 两例由「键集恰三项 + showCopyPath=false」改为「键集恰两项 + `not.toHaveProperty('showCopyPath')`」（不放宽为只数个数：显式钉「键不得出现」）。
- 点位 4 `packages/dsh-open-in-editor/tests/client/components/menu/service-face.spec.tsx:464-471 / :490-505`：6.1 对照组改为与新消费方**真实调用一致**（只传 `path` + `onError`），断言补全为「Qoder 行在 + vscode 行不在 + 末尾有复制行（`rows.at(-1)` 文案 = `menu.item.copyPath`）」。
- 未改 `packages/dsh-open-in-editor/src/**`（生产实现无缺口）、host、协议、名册、`requirements.md`、`tasks.md`；未创建提交。

## 证据明细

- **RED（先改断言、实现未动）**：`pnpm -C packages/dsh-git-worktree test` → `RC=1`，`Tests 2 failed | 937 passed (939)`：
  - `行内装配：…` → `AssertionError: expected [ 'onError', 'path', 'showCopyPath' ] to deeply equal [ 'onError', 'path' ]`
  - `C1：…` → 同上断言失败（`manager-modal.spec.tsx:1295`）
- **GREEN（删 prop 后）**：`pnpm -C packages/dsh-git-worktree test` → `RC=0`，`Test Files 40 passed`，`Tests 939 passed (939)`。
- **GREEN（消费方契约同形）**：`pnpm -C packages/dsh-open-in-editor test` → `RC=0`，`Test Files 28 passed`，`Tests 484 passed (484)`（`service-face.spec.tsx` 6.1 组三例全绿，含「末尾行确为复制行本体」）。
- **typecheck**：`pnpm -C packages/dsh-open-in-editor typecheck` → `RC=0`；`pnpm -C packages/dsh-git-worktree typecheck` → `RC=0`（`tsc --noEmit` 无输出）。
- **格式化**：`pnpm exec oxfmt packages/dsh-git-worktree/src packages/dsh-git-worktree/tests packages/dsh-open-in-editor/tests` → `RC=0`（137 文件，无改写残留）。
- **行为落点**：`packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.tsx:588-599` 的 `showCopyPath === false ? [] : [复制行]` 是唯一开关——消费方不再传该 prop，弹窗行菜单即渲染复制行；复制内容为该行 checkout 绝对路径（既有实现，未改）。
- 自审：改动面恰 3 个文件（上述点位 1-4 落在 3 个文件内），无 `TBD`/`TODO`/`FIXME` 残留；git-work-tree spec 仍以替身（不 import 他包实现）验证「容器层不抑制」，真实组件的复制行呈现由 open-in-editor 的 6.1 组验证。
- 完整原始输出（RED/GREEN/typecheck/format）见 `task-back/impl-6b.log`。
