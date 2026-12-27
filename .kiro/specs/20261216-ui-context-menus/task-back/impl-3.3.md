---
STATUS: DONE
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log
---

## 变更摘要

- 组合根 `src/client/index.ts`：删除工作区菜单旧注入导入、`SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 再导出与伪槽探针；保留自建菜单槽、设置卡、服务出口与配置读取不变；在 `scope` 就绪后以 `ctx.get('contextMenus')` 可选读取并结构化判空（不写入 `inject`）。
- 新增图标槽 effect（`registerContextMenuIcons` 单次 `slots.inject(CONTEXT_MENU_ICON_SLOT, …)`）与工作区菜单 effect（按双开关先注销旧贡献再注册、注销幂等、清理停止订阅并注销）；服务缺失或残缺时跳过菜单贡献，其它注册照常。
- 删除 `src/client/components/workspace-menu/` 整目录（dom/mount/row/css）与旧注入测试及夹具（`tests/client/components/menu/workspace-menu.spec.tsx`、`tests/client/components/workspace-menu/*`）。
- 更新组合根测试 `tests/client/client-index.spec.ts` 为上下文菜单服务接线断言（存在/缺失/残缺、双开关重挂、清理幂等、图标槽回收），并清理 `service.spec.ts`、`service-face.spec.tsx` 的旧伪槽/旧行引用。
- `package.json` 的 `dsh.client.inject` 增加 `@deepseek-ai/dsh-client-ui-context-menu`，不新增依赖版本条目；同步更新共享包 README 导出使用方清单三行以消除 `shared` 门禁残留（未改共享导出面与 `menu-cell`/伪槽常量文件）。
- 未改 `tasks.md`、未创建提交。

## 证据明细

- `pnpm -C packages/dsh-open-in-editor typecheck`：RC=0，失败 0 条。
- `pnpm -C packages/dsh-open-in-editor test`：RED RC=1，失败 7 条 / 通过 580 条；最终 RC=0，失败 0 条（34 文件 / 587 通过）。
- `node scripts/check-repo.mjs shared`：RC=0，失败 0 条；`node scripts/check-repo.mjs slots`：RC=0，失败 0 条。
- 改动文件 oxfmt / oxfmt --check / oxlint：RC=0，失败 0 条；旧注入残留检索：0 命中。
- 完整命令与输出见 `task-back/impl-3.3.log`。

model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供
