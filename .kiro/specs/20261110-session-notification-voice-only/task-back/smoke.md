# 冒烟记录

任务：`tasks.md` 任务 5「包内验收与运行时冒烟」。
执行工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-b0c61c94`（git worktree，`node_modules` 已装）。

## 装载方式

**本 worktree 未装载进运行中的 GUI。** GUI 加载的是主工作区那份包，本次冒烟的产物不在运行实例里。

核实依据（均为只读检查）：

- `find ~/.dsh -maxdepth 4 -name "*session-notification*"` 零命中；`~/.dsh/profiles` 下只有 `desktop`、`web`、`node_modules`，没有本插件的装载点。
- `~/.dsh/settings.yaml` 中无 `session-notification` 条目。
- 仓内 `scripts/install-local.mjs`（`pnpm install:local`）默认写入隔离环境 `~/.dsh-plugins-workspace`，只有显式指定 `DSH_HOME` 才会装到别的 profile；脚本头部注释明确「不污染 `~/.dsh`」。
- 本 worktree 内已有构建产物 `packages/dsh-session-notification/lib`，主工作区同名包无 `dist`。

按任务边界，本轮**未执行** `pnpm install:local`，也未改动任何 profile / 运行环境；因此运行时冒烟在当前环境不可执行，只能覆盖门禁层面。

## 门禁结果

命令与退出码（日志全部落盘，此处只回退出码与尾部）：

| 门禁 | 命令 | RC | 结果 |
| --- | --- | --- | --- |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | 0 | `tsc --noEmit` 无输出，无错误 |
| 包内测试 | `pnpm -C packages/dsh-session-notification test` | 0 | `Test Files 13 passed (13)`、`Tests 213 passed (213)`，无失败清单 |
| 格式门禁 | `pnpm exec oxfmt --check packages scripts` | 0 | `All matched files use the correct format.`（645 files） |

日志路径：`/tmp/t5-tsc.log`、`/tmp/t5-test.log`、`/tmp/t5-fmt.log`；正式证据由任务 6.3 统一落盘。

用例数口径：13 个 spec 文件、213 条用例，与 `tasks.md` Implementation Notes 记录的 3.1 补 1 条（211→212）、3.2 补 1 条（212→213）收敛于同一数字。

## 运行时冒烟

三项逐条结论：

1. **设置卡渲染** — 未执行。原因：worktree 未装载到运行中的 GUI，运行实例里看不到本 worktree 的设置卡代码。结论 `MANUAL_VERIFY_REQUIRED`。
2. **一次事件能否听到语音** — 未执行。原因同上，无法在未装载的实例上触发真实会话完成事件与音频播放（`packages/dsh-session-notification/tests/` 的 213 条单测只证明调度与调用链，不证明扬声器有声音）。结论 `MANUAL_VERIFY_REQUIRED`。
3. **装载方式是否可用** — 未执行。原因同上；`install-local.mjs` 的装载流程本身未在运行实例上跑过一次，未验证产物装进 profile 后 GUI 能正常加载。结论 `MANUAL_VERIFY_REQUIRED`。

人工执行步骤（需人工在具备音频输出的桌面环境完成）：

1. 在 worktree 内构建产物：`pnpm -C packages/dsh-session-notification build`（产出 `lib/`）。
2. 把本 worktree 产物装到目标 profile：`DSH_HOME=<目标 profile 路径> pnpm install:local`；注意默认 `DSH_HOME` 是隔离环境 `~/.dsh-plugins-workspace`，不是 GUI 用的 `~/.dsh`。
3. 重启 GUI，确认插件列表里该插件版本为 `0.6.0`。
4. 打开会话通知设置卡，确认三类控件状态：开关、语音音量、mp3 上传入口；确认无音色选择与试听音色控件，文案与 `src/client/i18n/index.ts` 的 `zh` 字典一致。
5. 触发一次会话完成事件（开一个新会话并让它结束），确认听到语音播报；再验证一次「语音不可用」时静默不报错。
6. 把三项实测结果回填本节，替换对应的 `MANUAL_VERIFY_REQUIRED` 标记。

## 结论

`MANUAL_VERIFY_REQUIRED`

门禁层面可判：类型检查、包内测试（213 用例）、格式三项退出码均为 0，无失败清单，无 `NO-GO` 依据。运行时三项（设置卡渲染、语音播放、装载方式）因 worktree 未装载进运行中的 GUI 无法在本环境执行，需人工按上节步骤验证后转为 `GO`；若任一项人工实测失败，则按 `NO-GO` 处理并登记缺陷。
