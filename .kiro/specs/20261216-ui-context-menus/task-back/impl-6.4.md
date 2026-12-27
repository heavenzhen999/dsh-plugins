---
STATUS: DONE
TASK: 6.4
RC: 0
EVIDENCE: task-back/impl-6.4.log
---

## 变更摘要
- 本次为验证/检索任务，未改动源码、测试、当前文档或版本文件；未改 tasks.md、未创建提交。
- 三包 typecheck + test 全通过：shared 23 文件/325 用例；open-in-editor 34 文件/591 用例；git-worktree 44 文件/901 用例。
- 全仓构建 `pnpm build` RC=0；三包 exports/main 目标存在，`lib/index.js`/`lib/client.js` 语法合法，客户端 bundle 经桩 loader 可加载出导出，shared 导出解析到源码入口。
- 残留检索：当前产品面旧共享导出、旧注入 marker/选择器、旧注入目录与适配器引用零命中；仅保留允许的负向断言 `data-dsh-git-worktree-ws`（1 处）及范围外 `data-dsh-git-worktree-modal`/`data-dsh-git-worktree-arming` 与 hero-arming 注入。
- 历史词仅落在 `.kiro/specs/**`、`.kiro/steering/roadmap.md`、`docs/plans/**`、`docs/todo/**` 等历史文件，未改写。
- 改动范围核对：仅三包、根 README、三份 limits、降级登记表与 spec 目录；无宿主源码/依赖目录改动，三包依赖版本条目未新增（仅两插件 package.json 的 `dsh.client.inject` 增补声明）。

## 证据明细
- RC=0，失败条数=0
- 日志：`task-back/impl-6.4.log`

model: deepseek-v4.1-flash
reasoning_effort: 未在派发上下文中提供

## 修复后复验（2026-12-18）

- 修复工作区菜单动作 `run` 的准备信号误拦截后，在同一最终代码状态复跑 `pnpm check:all` RC=0（9/9 项，含 typecheck/test/build/lint/fmt/check:repo 等）；全仓 `pnpm test` 9 包 5747 例 RC=0（shared 23/329、open-in-editor 34/592、git-worktree 45/913 及其余六包）。
- 本次修复仅改两消费包 `src/client/components/menu/*` 与三处贡献测试、spec 文档；旧共享导出/旧注入 marker/旧注入目录检索零命中结论保持不变。
