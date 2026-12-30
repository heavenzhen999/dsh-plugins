RC=0 ｜ 失败清单：无。第 5 轮的失败项（session-notification 完成事件未发声）本轮**转为 PASS**；4.3 会话侧菜单、4.1/5.6 Open Design 成功路径、5.5 cost-panel 数值态均保持 PASS；4.2 副作用不变量与 4.4 configForms 缺席仍为 MANUAL_VERIFY_REQUIRED（无新增证据面）。
# 任务 6.3 复验（第 6 轮）：通知完成事件修复后

边界：VerificationHarness / ProbeAdapter / EditorConfigReader；需求：2.2、4.1、4.2、4.3、4.4、5.5、5.6。
修复点：`dsh-session-notification` 的 `inject` 补 `uiSession.sessionStatus`（0.3.0-rc.1 把它拆成独立子服务），单测同步修正，`pnpm check:all` 15/15 绿后重建并重启临时宿主。本轮在该宿主上复验；不杀宿主、不读凭据文件、token 一律掩码；**本任务未改仓内任何文件**、未创建提交；工作区里 4 个 `packages/dsh-session-notification/**` 改动（`src/client/index.ts` 的 inject 补 `uiSession.sessionStatus` 与 3 个测试文件）来自上一步修复，非本任务产生，本任务只在其重建产物上做真机复验。第 1–4 轮见 `task-back/verify-gui.md`，第 5 轮见 `task-back/verify-gui-r5.md`（两份均未改动）。

## 1. 环境

| 项 | 值 |
|---|---|
| 宿主 | 重启后 PID `68907`（沿用、未杀），URL `http://127.0.0.1:62379/?token=***`（读自 `/tmp/dsh-gui-provider/url.txt`） |
| `DSH_HOME` | `/tmp/dsh-gui-provider-home`，profile `gui`，8 bundle；用户 provider 与 Open Design 均在 |
| 浏览器 | 自建 Playwright 无头 Chrome（`--user-data-dir=/tmp/gui-6-3/chrome-profile-r6`，CDP 9338），未使用用户浏览器 |
| 插件激活 | `pluginManager/listPlugins`：8 个 `include:heavenzhen999-*` 全部 `fiberPhase=active`（`allActive=true`） |

## 2. 控制台与设置卡

- `pageerror`：0 条；React 相关 error/warning：0 条；`did not activate` / `failed to import`：0 条。
- 唯一 error：`400 /api/dsh-git-worktree/worktrees`（`not-a-git-repo`，空默认工作区按设计的结构化错误），不计失败。
- 8 张配置卡本轮逐张重开（成本面板 / Figma MCP / Git工作树 / Open Design MCP / 在编辑器中打开 / 提示词库 / 声音提醒 / 界面增强）全部正常渲染，截图与文本见 §6。

## 3. 需求 5.5 通知完成事件（第 5 轮失败项 → 本轮 PASS）

观测方法与第 5 轮一致（页面主世界给 `BaseAudioContext.createBufferSource / decodeAudioData`、`AudioBufferSourceNode.start`、`HTMLMediaElement.play` 打计数器 `window.__r5audio`），在加载后立即安装，随后发真实消息并等完成。

| 时点 | starts | sources | decodes | plays | 说明 |
|---|---|---|---|---|---|
| 安装后（基线） | 0 | 0 | 0 | 0 | 未有任何发声 |
| 第 1 轮 `ping` 完成 + 9 s | **1** | **1** | **1** | 0 | 完成事件触发一次发声（首播需解码内置语音） |
| 第 2 轮 `reply ok` 完成 + 9 s | **2** | **2** | 1 | 0 | 再次 +1 建源 +1 起播；解码未增（语音缓冲已缓存，符合 `voice-cache`） |
| 对照：声音提醒卡「试听」 | 3 | 3 | 1 | 0 | 预览同样走 Web Audio，计数 +1，证明计数器与播放链有效 |

结论：真实会话完成时本插件现在**确实发声**（每次完成 +1 `createBufferSource`、+1 `start`），第 5 轮的「零计数」现象已随 `uiSession.sessionStatus` 注入修复消失。观测局限：headless 无法听声音，判据是 Web Audio 调用计数（而非听感）；计数为 0 时的对照实验（试听）本轮仍保留，用于排除观测失效。

## 4. 回归检查（均保持通过）

| 面 | 结果 | 证据 |
|---|---|---|
| 4.3 会话行菜单 | 「置顶会话 / 重命名 / 标为未读 / 分叉会话 / 复制 Session ID / **打开方式** / 在应用中打开 / 归档会话」；「打开方式」子菜单展开为 访达 / VS Code / GitHub Desktop / Ghostty / 终端 / 复制目录 | `shots/r6-05-session-menu.png`、`r6-06-openwith.png` |
| 4.3 会话头菜单 | 会话头「更多操作」：「复制会话为 Markdown / 下载 Session 日志 / 复制 Session ID / **打开方式** / 在应用中打开 / 反馈」 | `steps/r6s4-header.json`（本轮同样实测，截图见 `r6-05` 同批） |
| 5.5 cost-panel 数值态 | 侧栏条 `data-strip="quota"`、`data-instance-count="1"`、`data-instance-id=1e4f6b2b-…`，文本「deepseek-official 01:21 余额 ¥73.33」 | `shots/r6-09-strip.png` |
| 4.1 / 5.6 Open Design 测试连接 | 「连接成功 · 22 个工具 · 0.4 s」（与第 5 轮一致） | `shots/r6-08-od-test.png`、`steps/r6-08-od-test.txt` |
| 2.2 / 5.5 8 张配置卡 | 全部可打开并渲染（配置节 + 恢复默认 + 保存行） | `shots/r6-07-{cost,figma,worktree,editor,prompthub,uiplus}.png`、`r6-04-preview.png`（声音提醒）、`r6-08`（OD） |

## 5. 各需求最新结论

| 需求 | 第 5 轮 | 第 6 轮 |
|---|---|---|
| 4.1（探测成功路径：工具数/耗时/分级） | PASS | **PASS**（22 工具 / 0.4 s 复现） |
| 4.2（不注册工具 / 不影响已注册连接 / 日志不含 env） | MANUAL | **MANUAL**（宿主仍无 `tools/list`、`mcpManager/list` 只读端点；单测锚点 `probe.spec.ts:231/244/91`） |
| 4.3（会话/工作区菜单与开关判定） | PASS | **PASS**（会话行 + 会话头入口与子菜单本轮复测） |
| 4.4（configForms 缺席 fail-open） | MANUAL | **MANUAL**（未造缺席；单测锚点 `client-index.spec.ts:895/896`） |
| 5.5（通知完成事件） | 失败（未发声） | **PASS**（两次完成各 +1 sources/start，试听对照有效） |
| 5.5（cost-panel 数值态） | PASS | **PASS**（余额 ¥73.33） |
| 5.6（open-in-editor 配置读取与菜单入口） | PASS | **PASS** |

## 6. 证据路径（均为真实存在路径）

- 截图：`/tmp/gui-6-3/shots/r6-01-home.png`、`r6-02-turn1.png`、`r6-03-turn2.png`、`r6-04-preview.png`（试听对照）、`r6-05-session-menu.png`、`r6-06-openwith.png`、`r6-07-{cost,figma,worktree,editor,prompthub,uiplus}.png`、`r6-08-od-test.png`、`r6-09-strip.png`
- 步骤 JSON / 页面文本：`/tmp/gui-6-3/steps/r6-*`（含 `r6s1-state.json` 激活快照、`r6s2-audio1.json` / `r6s3-audio2.json` / `r6s3-audio3.json` 计数、`r6s4-menu.json` / `r6s4-submenu.json` / `r6s4-header.json`、`r6s5-strip.json`）
- 控制台汇总：`/tmp/gui-6-3/console-aggregate-r6.json`
- 宿主侧：`/tmp/dsh-gui-provider/{host.pid,url.txt,host.log}`
- 原始命令日志：`task-back/verify-gui.log`（第 6 轮小节）
- 驱动脚本（仓外）：`/tmp/gui-6-3/ops.mjs`、`/tmp/gui-6-3/js/*.js`

## 7. 清理

只关闭本轮自建 Chrome（`--user-data-dir=/tmp/gui-6-3/chrome-profile-r6`）；用户宿主（PID 68907）保持运行未动。

退出码 0
