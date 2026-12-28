---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.md
---

## 变更摘要

- `packages/dsh-open-in-editor/tests/client-index.spec.ts`：
  - 扩展 fake `contextMenus` 记录全部 target（session/sessionHeader/workspace）的 `target:id` 注册、活动键与 disposer，同时保留既有 `workspaceRegistrations`/`activeWorkspaceIds` 断言面。
  - 新增可变会话列表测试桩（`getSnapshot` 返回 `byId` + `subscribe`）并接入 `makeCtx`，在 locale 测试桩补 `getSnapshot` 以便断言 locale 观察源包装。
  - 新增测试：默认注册两个会话目标（`dsh-open-in-editor.openWith`，order 500，session 与 sessionHeader）与工作区贡献、图标槽注入、旧自建会话头槽位未注入/未注册（`slots.inject` 穷尽相等断言仅含设置卡与图标槽，并断言 `registerCalls` 为空；不引用旧槽名字面量或共享常量 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT`）；会话贡献 `observe` 暴露 locale 与会话列表源、cwd 晚到后首次解析为空且不探测编辑器、更新后按最新 cwd 解析并打开；会话开关独立摘挂双目标（工作区不动）、重开恢复、双关时设置卡仍注册并可开、无关设置变化不重挂；会话 effect 清理幂等、旧动作失效不触发打开/通知、全量卸载后后续设置变化不重挂。
  - 强化降级用例：`contextMenus` 缺失或残缺（非对象/缺 `register`/缺 `notify`）时断言 `session menu`/`workspace menu`/`context menu icons` 三个 effect 均未注册。
- `packages/dsh-open-in-editor/tests/client/components/menu/menu-service-integration.spec.tsx`：
  - `mountPlugin` 接入带 `getSnapshot`/`subscribe` 的会话列表源与可变 cwd；fake `contextMenus` 改为按 target 统计活动贡献、disposer 使用 spy；新增 `resolveSession` 与 `activeFor` 辅助。
  - 三处菜单共享测试新增会话行/会话头贡献断言：父动作标题/图标/无 `run`、子项顺序与本地化应用名、默认态变体、内联图标与回落线稿、复制子项文案/图标/`failureLabel`/分隔符，以及 `sessionHeader` 顶层父动作的 `separatorBefore`；默认项更新与失败提示测试补会话贡献分支（失败经 `notify` 报本地化文案、默认项不跨菜单变更、打开请求计数同步）。
  - 配置门控新增会话开关独立用例：关闭摘除两个会话目标且不重挂工作区、重开恢复可解析、无关设置不重挂、工作区开关不影响会话。
  - 新增会话入口集成用例：observe 暴露会话列表源、cwd 晚到后按新 cwd 发起打开；模拟官方风格贡献（同 order 500、id `ui-open-in-app.openWith`）与本包贡献同时注册于 session/sessionHeader，验证两者均被接受、各自可解析互不覆盖，本包开关只摘挂本包贡献；卸载后旧会话动作失效且不重挂，同一编辑器并发重复点击只发起一次打开请求。
- 新建 `packages/dsh-open-in-editor/tests/cordis-patch.spec.ts`：静态断言 `cordis.patch.yml` 不含 `ui-open-in-app`、`disabled:`/`enabled:`、disable/remove 操作，唯一插件行为本包自身 `insert` 条目。
- 任务 4.1 阻塞的二次最小整改（仅 `packages/dsh-open-in-editor/tests/client-index.spec.ts`）：移除对共享常量 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 的值导入、槽名字面量负向断言及文件头 `// oxlint-disable dsh/R-CLIENT-SLOT-CONSTANTS` 豁免注释；保留 `slots` 穷尽相等断言（仅设置卡与图标槽）证明旧槽未注入，并补 `expect(registerCalls.map((call) => call.spec.name)).toEqual([])` 证明未发生槽注册，不点名槽名字面量、不导入共享常量、无逐文件静态规则豁免。
- 未修改生产源码、配置、locale、`package.json`、`cordis.patch.yml`、文档、`tasks.md` 或版本号；未创建提交（工作区中任务 4.1 的文档改动保持原样）。

## 证据明细

- 说明：本任务为纯测试补齐任务（生产行为已在 2.1–3.1 实现，无 Feature Flag）；新增断言针对既有真实行为编写，原 TDD 的「先写测试让实现失败」RED 阶段不适用，首次失败仅来自新增测试自身实现问题并已修正。
- 最终验证（完整输出见 `task-back/impl-3.2.log`）：
  - `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → RC=0；`Test Files 36 passed (36)`，`Tests 646 passed (646)`。
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
  - `pnpm exec oxfmt --check <3 个改动测试文件>` → RC=0（All matched files use the correct format）。
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <3 个改动测试文件>` → RC=0。
- 关键断言落点：
  - `tests/client-index.spec.ts`：`describe('· 会话菜单贡献接线（默认注册、双开关、cwd 与生命周期）')` 4 条用例；`服务缺失`/`服务残缺` 两条降级用例。
  - `tests/client/components/menu/menu-service-integration.spec.tsx`：`describe('会话入口集成：cwd 晚到、官方风格共存与卸载生命周期')` 3 条用例；配置门控 describe 新增 1 条会话开关独立性用例；三处共享默认项/失败用例中会话贡献断言。
  - `tests/cordis-patch.spec.ts`：2 条补丁清单静态回归用例。
- 改动文件清单（`git status --short`）：`M packages/dsh-open-in-editor/tests/client-index.spec.ts`、`M packages/dsh-open-in-editor/tests/client/components/menu/menu-service-integration.spec.tsx`、`?? packages/dsh-open-in-editor/tests/cordis-patch.spec.ts`。
- 任务 4.1 阻塞二次最小整改后验证（完整输出追加在 `task-back/impl-3.2.log` 末尾）：
  - `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` → RC=0；`Test Files 36 passed (36)`，`Tests 646 passed (646)`。
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
  - `node scripts/check/r-pkg/index.mjs` → RC=0；`check:pkg通过（扫描 25 项）`（`CONVERSATION_SESSION_HEADER_UTILITIES_SLOT` 使用方清单不再含本包）。
  - `pnpm exec oxfmt --check packages/dsh-open-in-editor/tests/client-index.spec.ts` → RC=0（All matched files use the correct format；显式路径未被忽略）。
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-open-in-editor/tests/client-index.spec.ts` → RC=0。
  - 静态核对：`grep -n "conversation.session.header.utilities\|CONVERSATION_SESSION_HEADER_UTILITIES_SLOT\|oxlint-disable" packages/dsh-open-in-editor/tests/client-index.spec.ts` → RC=1（无匹配，无字面量、无共享常量、无 lint 豁免）。
  - 本次整改只改 `packages/dsh-open-in-editor/tests/client-index.spec.ts` 与回执/日志；未修改生产源码、配置、文档（4.1 文档改动未触碰）或 `tasks.md`。
