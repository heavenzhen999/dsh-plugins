---
STATUS: DONE
TASK: 4.4
RC: 0
EVIDENCE: task-back/impl-4.4.log
---

## 变更摘要

- 组合根 `src/client/index.ts` 以 `ctx.get('contextMenus')` 可选读取并结构化判空；服务存在时注册图标槽 effect、工作区贡献 effect、分叉贡献 effect（各按开关先摘除再注册、注销幂等、卸载清理），未写入客户端 `inject`；缺失/残缺时跳过菜单贡献，字典、服务出口、设置卡、徽章、hero 武装与管理弹窗照常。
- 删除 `legacy/workspace-menu-adapter.ts`、`workspace-menu-adapter.module.css`、`menu/fork-entry-menu.ts`、`fork-entry-menu.module.css`，移除会话头 utilities 探针槽注册、模块级会话 id 探针、legacy 菜单接线、holder Toast 状态与渲染、打开管理弹窗的 Escape 派发；管理弹窗仅由工作区贡献动作打开。
- `panels/manager-modal-holder.tsx` 仅保留 `openFor` 常驻 Modal；`fork-entry-actions.ts` 注释改指分叉贡献。
- 包清单 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu`，未新增依赖版本条目。
- 删除旧注入测试与夹具 `legacy-menu.spec.tsx`、`legacy-menu-fakes.ts`、`menu/fork-entry-menu.spec.tsx`；更新 `client-index.spec.ts` 覆盖服务存在/缺失、开关生命周期、分叉动作经贡献执行与失败通知、无探针/Toast 断言，并保留 `// degrade: git-worktree-ui-workspace` 标记。
- `packages/dsh-plugin-shared/README.md` 仅将 `borrowCellClasses` 使用方清单行改为「无 / —」，使 `check-repo shared` 保持 RC=0（新常量行留给 5.1）。

## 证据明细

- RED：`pnpm -C packages/dsh-git-worktree test` RC=1，失败 20 条 / 通过 871 条（1 文件失败 / 43 通过）。
- 终验 typecheck：RC=0，0 条失败。
- 终验 test：RC=0，0 条失败（44 文件 / 891 条通过）。
- `node scripts/check-repo.mjs slots`：RC=0，0 条失败。
- `node scripts/check-repo.mjs shared`：RC=0，0 条失败。
- changed files `oxfmt --check` / `oxlint`：RC=0，0 条失败。
- 旧接线残留检索：仅 `README.md:102`（6.2 文档收口承接）与测试中探针槽未注册的负向断言 `client-index.spec.ts:1117`；无旧注入/探针/Toast/legacy 生产接线残留。
- 完整命令与输出：`task-back/impl-4.4.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
