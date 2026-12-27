# 任务 1：执行期前置与基线读数

- spec.json：phase=tasks-generated，ready_for_implementation=true；approvals requirements / ui_design / design / tasks 均为 generated+approved，requirements/ui_design/design/tasks 四项批准齐全。
- 依赖安装：`pnpm install --frozen-lockfile` RC=0（`task-back/install.log`）。
- 基线门禁：`node scripts/check-repo.mjs spec` RC=0；`pnpm check:all` RC=0，9/9 项通过（`task-back/baseline.log`）；实现起点 `207a6802632c896021de9c680ceaa5756b1ee0f8`（`task-back/baseline.sha`）。
- Open Design MCP：`get_project dsh-plugins` 可达（ID `dsh-plugins`）；项目目录 `~/Workspaces/open-design-workspace/dsh-plugins` 可读写，`screens.md` 可读写。
- 截图核验：Chrome DevTools MCP 当前 `Not connected`；改用本机 `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` 无头截图（实测 RC=0，`/tmp/od-env-shot.png` 3769 bytes），项目内可用 CDP 脚本 `/tmp/shot-cdp.mjs` 做页面/区域截图。
- 结论：环境与基线前置通过；后续稿面任务经 Open Design MCP 执行，观感核验用 Chrome 无头截图。
