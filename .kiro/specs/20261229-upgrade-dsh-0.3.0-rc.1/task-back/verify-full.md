RC=0 ｜ 失败清单：无（15/15 项通过）
# 全量套件与覆盖矩阵 · 最终全量门禁证据

- 命令：`pnpm check:all`（15 项：lint、fmt:check、9 项 check、typecheck、test、build）；Node v24.22.3 / pnpm 12.18.0。
- 代码状态：`e8fbf66` + 通知完成事件修复（`dsh-session-notification` 的 `inject` 补 `uiSession.sessionStatus`；测试同步；最终待提交工作树）；原始日志 `task-back/verify-full.log`（807 行，末行 `RC=0`）。
- 时间：2026-12-30 01:28（本地）。

## 15 项明细（全部通过，log 末段：「check:all 通过（15 项）」）

| # | 步骤 | 结果 | 实测数字 |
|---|---|---|---|
| 1 | lint | 通过 | 无违规输出 |
| 2 | fmt:check | 通过 | 通过 |
| 3 | check:repo | 通过 | 扫描 6 项 |
| 4 | check:pkg | 通过 | 扫描 25 项 |
| 5 | check:code | 通过 | 扫描 3 项 |
| 6 | check:docs | 通过 | 扫描 12 项 |
| 7 | check:test | 通过 | 扫描 5 项（含 3 条降级点登记） |
| 8 | check:host | 通过 | 扫描 6 项 |
| 9 | check:client | 通过 | 扫描 8 项 |
| 10 | check:config | 通过 | 扫描 1 项 |
| 11 | check:gov | 通过 | 150 条规则 |
| 12 | check:rule-cases | 通过 | 109 个负例文件 |
| 13 | typecheck | 通过 | 9 包 Done；0 个 TS error |
| 14 | test（全包单测） | 通过 | 9 包 289 文件 / 5683 用例全 passed |
| 15 | build | 通过 | 8 包 16 个半区 Build complete |

分包用例：shared 322、figma-mcp 486、cost-panel 2003、open-design-mcp 293、open-in-editor 648、prompt-hub 637、session-notification 273、ui-plus 105、git-worktree 916（合计 5683）。

## 本轮变化与证据链

- 7.1 首次全量门禁与第 5 轮真机发现通知完成事件不发声；定位为 0.3.0-rc.1 把 `sessionStatus` 暴露为独立子服务 `uiSession.sessionStatus`，本插件未注入该服务，导致引擎未启动。
- 修复：`packages/dsh-session-notification/src/client/index.ts` 的 `inject` 补 `uiSession.sessionStatus`（与宿主消费方注入口径一致）；测试补 0.3.0-rc.1 独立子服务形态的装配回归（`tests/client-inject.spec.ts` G1e 等），并同步测试替身。
- 修复后：本文件对应的全量门禁 15/15 通过；第 6 轮真机 GUI 复验（`task-back/verify-gui-r6.md`）确认完成事件发声、其余面不回退；最终 HEAD 冒烟 `task-back/verify-smoke-final.md` RC=0。
- 较早的全量门禁首次失败（R-TEST-DEGRADE-COVERAGE）与修复记录见 `task-back/validate-full.md`、`task-back/verify-boundary.md` §6 及未跟踪的 `verify-full.attempt*.log`。

退出码 0
