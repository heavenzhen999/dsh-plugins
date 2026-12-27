# 遗留收口（5 项）

结论：5 项遗留全部修复；代码/元数据/测试修复提交 `d98533f7`，规则面举例更新单独提交 `ab7648be`；修复后 `pnpm check:all` 9/9 项通过（RC=0，全文 `task-back/followup-leftovers.log`，9 条 step 日志末行 `# exit: 0`，dsh-ui-plus 10 文件 / 105 用例全通过）。

| # | 遗留 | 修复 | 证据 |
| --- | --- | --- | --- |
| 1 | `tests/stubs/ui-primitives.ts` 保留已删徽章测试专用的孤儿替身导出（Icon*、Menu*、writeClipboard*） | 删除这些零引用导出，仅保留 `Switch` / `Button` / `SettingsForm*` / `SettingsFormModel` 等仍在使用的替身；`tests/**` 对这些名字零引用 | `d98533f7`；`pnpm -C packages/dsh-ui-plus test` 10 文件 / 105 用例通过 |
| 2 | `package.json` 的 `dsh.client.inject` 仍声明 `@deepseek-ai/dsh-client-ui-primitives` | 从 `dsh.client.inject` 移除该项；`devDependencies` 保留（`register.spec.ts` / `register-render.spec.ts` 仍 type import 其 `SettingsFormScope` / `SettingsFormPathOp`） | `d98533f7`；`check:repo` / `typecheck` 通过 |
| 3 | 需求 4.4 与共享使用方清单并存事实（`tests/smoke.spec.ts` 值导入 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 做反断言） | smoke 改为只断言注入槽白名单（唯一引用共享常量 `PLUGINS_BUNDLE_CONFIG_SLOT`），不再导入该会话头槽常量；`packages/dsh-plugin-shared/README{,.en}.md` 该行改为仅 `dsh-git-worktree`、消费文件 2 处；需求 4.4 与 design 字面口径成立 | `d98533f7`；`node scripts/check-repo.mjs shared` RC=0；R-UI-7 仍只引用共享常量、无槽名字面量 |
| 4 | `docs/standards/07-客户端运行时与界面.md` R-UI-13 仍以已删 `badge/model-badge.tsx` 为举例 | 改为现存文件举例 `settings/ui-plus-settings-card.tsx`；按用户裁决单独一次提交，不与功能改动混提、不新开 spec | `ab7648be`（`git show --stat ab7648be` 仅 1 文件 1 行） |
| 5 | 证据报告簿记偏差（pre-commit 措辞、评审份数、日志时间） | 就地修正：`validate-full.md` 改「后续同内容复跑覆盖的本地工作日志」并更新 §3 使用方行与 §7-1（偏差已消除）；`complete-assertion.md` 评审份数 10→12、补 `validate-impl.md` GO、残余说明改为已修；`tasks.md` 验证证据改为「首跑一次 + 同命令等价复跑」、12 份评审含 4.1–4.3，追加 `followup-leftovers.log` 指针 | 本文件、`validate-full.md`、`complete-assertion.md`、`tasks.md` |

## 证据

- `task-back/followup-leftovers.log`：1134 行；首行 `RC=0 失败清单=无`、全文 `pnpm check:all` 输出（9/9 `ok`，末行「check:all 通过（9 项）」）、末行 `0`；`logs/` 九条 step 日志 mtime 22:55，末行均 `# exit: 0`；`logs/test.log` 显示 `dsh-ui-plus` 10 文件 / 105 用例通过。
- 代码/元数据/测试修复前：包级 `typecheck` / `test` / `shared` 于修复后直接验证通过；修复后 `pnpm check:all` 9/9 通过（该次与提交钩子同内容复跑结果一致）。
- 规则面示例修复：`ab7648be` 提交时 pre-commit 全量门禁 9/9 通过。

## 仍保留的非阻塞说明

- 需求 1.1「有模型选择信息时无徽章」仍为结构证据闭合（隔离宿主无模型凭据，未做带凭据实机直证）。
- 截图仍为真实宿主 1280×800 界面图（非旧设计营销稿）。
- 上述两项与本轮修复无关，不改变 GO。
