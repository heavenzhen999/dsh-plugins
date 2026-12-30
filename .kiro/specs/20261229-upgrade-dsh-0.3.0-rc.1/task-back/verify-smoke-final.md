RC=0 ｜ 失败清单：无
# 最终 HEAD 运行时冒烟（通知修复后重跑）

- 时间：2026-12-30（本地）；Node `v24.22.3`；pnpm `12.18.0`。
- CLI：`/tmp/dsh-cli-rc1/node_modules/.bin/dsh`，`dsh --version` = `0.3.0-rc.1`。
- 代码状态：`e8fbf66` + 通知完成事件修复（最终待提交工作树）。
- 命令：`PATH=/tmp/dsh-cli-rc1/node_modules/.bin:$PATH pnpm smoke`（仓库根；临时 `DSH_HOME` 隔离）。
- 结果（6/6 步通过）：
  1) 产物齐全：8 个 bundle 包 × `lib/index.js`（双半区包另含 `lib/client.js`）；
  2) 临时 profile 就绪；
  3) 8 个 bundle 已链入 profile；
  4) 组合校验：8 个条目均在 roster；
  5) 服务已启动：临时 URL（token 已掩码），零未激活条目；
  6) HTTP 可达：根路径 303。
- 原始日志：`task-back/verify-smoke-final.log`（末行「验证证据：启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无」）。
- 退出码 0
