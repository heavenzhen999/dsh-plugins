---
STATUS: READY_FOR_REVIEW
TASK: 4.4
RC: 0
EVIDENCE: task-back/impl-4.4.log
---

## 变更摘要

- `pnpm -r build` RC=0，8 个 bundle 包全部构建完成；`pnpm smoke` RC=0，无阻断。
- 启动冒烟断言全通过：8 个插件条目均在 roster 中并激活、启动打印可访问 URL（`http://127.0.0.1:56367/?token=***`，根路径 HTTP 303）、降级扫描 `did not activate` / `failed to import` 命中 0 条。
- 环境说明：会话 PATH 初始无 `dsh`（`command -v dsh` 为空），改用本机应用自带 CLI `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`（版本 `0.2.2-rc.5`，满足 `DSH_ENGINES >=0.1.5-rc.1`）以 PATH 前缀运行 `pnpm smoke`，未修改任何仓库配置或源码。
- HEAD 为 `934adfc8`；执行前后工作区无源码残留（仅既有的未跟踪 `task-back/baseline.sha` 与本任务回执/日志）；未修改源码、测试、文档与 `tasks.md`，未创建提交。

## 证据明细

- 原始日志：`task-back/impl-4.4.log`（首行 `RC=0 FAILURES=无（pnpm -r build RC=0 / pnpm smoke RC=0）`，末行 `0`；含两条命令完整原始输出）。
- 命令 1：`pnpm -r build` → `BUILD_RC=0`，失败条数 0（原始输出 289 行全部落盘；仅有 tsdown 的 `external`/`noExternal` 弃用提示与 CJS 格式建议等既有 warning，无错误）。
- 命令 2：`PATH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin:$PATH" pnpm smoke` → `SMOKE_RC=0`，失败条数 0。
- 冒烟断言结果（来自日志）：
  - 产物齐全：8 个 bundle 包均含 `lib/index.js`（声明 `dsh.client` 的双半区包另含 `lib/client.js`）；
  - 组合校验：8 个条目均在 roster 中；
  - 激活校验：8 插件真 boot，`零未激活条目`，失败清单=无；
  - URL 与可达性：服务已启动并打印 `http://127.0.0.1:56367/?token=***`（脚本掩码 token），`[6/6] HTTP 可达：根路径 303`；
  - 降级扫描：对日志执行 `grep -Eic 'did not activate|failed to import'`，命中数 0。
- 失败清单：无（构建 0 条、冒烟 0 条）。
- 依据：`requirements.md` 5.2、5.3；`design.md` Testing Strategy、Migration Strategy；`tasks.md` 4.4 与 5.2 口径；`README.md` 本地开发「启动冒烟」节；`scripts/smoke.mjs` 判据。
- 交接：5.2 可直接引用本回执断言结论与 `task-back/impl-4.4.log` 原始输出作为运行时冒烟新鲜证据（同代码树无后续改动）。
