# 冒烟记录

任务：`tasks.md` 任务 4「运行时冒烟」。
执行工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-aa5bceef`（git worktree，`node_modules` 已装）。
执行日期：2026-11-17（Asia/Shanghai）。

## 装载方式

**本 worktree 未装载进运行中的 GUI。** 运行实例（`http://192.168.31.181:3080`）加载的是主工作区那份包，本次改动不在运行实例里。

核实依据（均为只读检查）：

- `find ~/.dsh -maxdepth 4 -name "*session-notification*"` → **0 命中**。
- `~/.dsh/profiles` 下只有 `desktop`、`node_modules`、`open-design`、`web`，无本插件的装载点。
- `~/.dsh/settings.yaml` 整体不存在（`profiles` 之外没有任何 settings 条目）。
- 仓内 `scripts/install-local.mjs` 要求 **显式确定 `DSH_HOME`**（未带环境变量时交互选择，无 TTY 直接报错，不静默回落）；默认落点是隔离环境 `~/.dsh-plugins-workspace`，不污染 `~/.dsh`。
- worktree 内已有构建产物 `packages/dsh-session-notification/lib`（`index.js` / `client.js`）。

按任务边界本轮**未执行** `pnpm install:local`，未改动任何 profile / 运行环境。用户于本轮明确选择「按前例记 `MANUAL_VERIFY_REQUIRED`，不碰运行中的 profile」，因此运行时冒烟在当前环境不可执行。

## 门禁结果

命令与退出码（日志落盘，此处只回退出码与结论）：

| 门禁 | 命令 | RC | 结果 |
| --- | --- | --- | --- |
| 全量门（9 项） | `pnpm check:all` | 0 | `ok lint` / `ok fmt:check` / `ok check:repo` / `ok check:standards` / `ok check:gate` / `ok check:git` / `ok typecheck` / `ok test` / `ok build` |
| 包内测试 | `pnpm -C packages/dsh-session-notification test` | 0 | `Test Files 15 passed (15)`、`Tests 238 passed (238)`，无失败清单 |
| 格式门禁 | `pnpm fmt:check` | 0 | 569 files，`All matched files use the correct format.` |

日志路径：`/tmp/gate-check-all-final.log`（在最终提交 `4a3b810` 上跑，结尾 `check:all 通过（9 项）`）；正式证据由 6.1 / 6.3 统一落盘（同一份 `check:all` 结果，不另跑）。

## 运行时冒烟

三项逐条结论：

1. **整树停稳只响一声** — 未执行。理由：worktree 未装载进运行实例，无法触发真实会话完成事件；238 条单测只证明调度与播放调用链，不证明扬声器出声。结论 `MANUAL_VERIFY_REQUIRED`。
2. **主会话提问音仍然即时** — 未执行，理由同上。结论 `MANUAL_VERIFY_REQUIRED`。
3. **换轮间隙超过 1200ms 时是否中途误响（本 feature 唯一未实测的风险点）** — 未执行。`TREE_SETTLE_MS = 1200` / `SETTLE_MS = 250` 两个取值取自 v0.2.0，从未在真实 GUI 上按具体轮次间隙实测过；`docs/limits/session-notification.md` 已把该代价如实登记为「稳定窗口比换轮间隙短时会提前响……任务随后重新变忙也不收回」。结论 `MANUAL_VERIFY_REQUIRED`。

人工执行步骤（需人工在具备音频输出的桌面环境完成）：

1. worktree 内构建产物：`pnpm -C packages/dsh-session-notification build`（产出 `lib/`）。
2. 显式指定目标 profile 装载：`DSH_HOME=<GUI 使用的 DSH_HOME> pnpm install:local`（默认落点是隔离环境 `~/.dsh-plugins-workspace`，不是 GUI 用的那个）。
3. 重启 GUI，打开会话通知设置卡，确认插件版本显示 **0.7.2**。
4. **冒烟一（整树停稳）**：开一个主会话，让它派子代理跑一段短任务，切到其它标签页；等整树结束，记录「操作、时刻、听到完成音次数」。预期 **1 次**，且在最后一个会话停下后约 1.2 秒内。
5. **冒烟二（提问即时）**：在主会话内发起一次需要回答的提问，记录「操作、时刻、听到提问音次数」。预期 **1 次且即时**（不经稳定窗口）。
6. **冒烟三（换轮间隙，风险点）**：让一个子代理做多轮换任务，观察两次换轮之间的空闲是否超过 1.2 秒；若超过且中途响了一声，记录「第几轮之间、间隔多少、响了几次」。预期 **0 次中途误响**；若实测误响，登记为缺陷并回到 `tasks.md` 调整 `TREE_SETTLE_MS`。
7. 把三项实测结果回填本节，替换对应的 `MANUAL_VERIFY_REQUIRED` 标记。

## 结论

`MANUAL_VERIFY_REQUIRED`

门禁层面可判：`pnpm check:all` 九项退出码 0、包内 238 用例全绿、格式门 569 files 无差异，无 `NO-GO` 依据。运行时三项因 worktree 未装载进运行实例无法在本环境执行，须人工按上节步骤验证后转 `GO`；冒烟三若实测中途误响，按 `NO-GO` 登记缺陷并回改 `TREE_SETTLE_MS`。
