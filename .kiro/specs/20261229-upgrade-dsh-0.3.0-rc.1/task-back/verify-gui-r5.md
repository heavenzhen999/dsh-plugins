RC=1 ｜ 失败清单：① **session-notification 完成事件未触发任何发声**——3 次真实会话完成（含 1 s 短轮与需要多行的轮次）后 Web Audio 计数器全为 0，而同一 hook 下点「试听」计数为 1（控制实验证明观测方法有效），故这是真实观测结果、非观测局限，原因未定位；② 需求 4.2 的「不注册工具 / 不影响已注册连接 / 日志不含 env」只能部分观测（宿主无 `tools/list`、`mcpManager/list`、`mcp/listServers` 只读端点，均 404），其余仍记 MANUAL；③ 需求 4.4 真机缺席仍 MANUAL（本宿主未重启、未做缺席实验，沿用第 4 轮结论）。其余面全部实测通过。
# 任务 6.3 补跑（第 5 轮）：用户宿主上的 MANUAL 项

边界：VerificationHarness / ProbeAdapter / EditorConfigReader；需求：2.2、4.1、4.2、4.3、4.4、5.5、5.6。
本轮跑在**用户已就绪的宿主**上（不在本任务内重启、未杀其 PID），不读取任何凭据文件、证据中 token 一律掩码；仓库源码 / 测试 / 锁文件 / `package.json` 零改动，未创建提交。第 1–4 轮结论见 `task-back/verify-gui.md`（本文件不覆盖它）。

## 1. 环境

| 项 | 值 |
|---|---|
| 宿主 | PID `36443`（沿用，未重启），URL `http://127.0.0.1:62912/?token=***`（读自 `/tmp/dsh-gui-provider/url.txt`，token 掩码） |
| `DSH_HOME` | `/tmp/dsh-gui-provider-home`，profile `gui`，8 bundle |
| CLI | 真实 `0.3.0-rc.1`（用户搭建，与本任务前几轮同一版本） |
| 浏览器 | 自建 Playwright 无头 Chrome（`--user-data-dir=/tmp/gui-6-3/chrome-profile-r5`，CDP 9337），未使用用户浏览器 |
| 用户侧前提 | 已添加模型 provider；已启动 Open Design |

## 2. provider 与真实会话（前置条件）

- 只读 API（`llm/listProviders`、`models/catalog`）实测：provider = `deepseek-official`、`deepseek-account`、`open-design`；可路由 = `deepseek-official`、`open-design`；默认模型 = **`deepseek-flash`（界面显示 DeepSeek-V4.1-Flash，思考等级 High）**。未打印任何凭据。
- 在会话里发送 `ping` 并等待完成：**已完成，用时 2 秒**，回复「在，连接正常。有什么要做的直接说。」，会话标题 `Ping`，用量 40.3K tok（缓存命中 41%），速率 271 tok/s。
- 第二轮（`reply ok`）与第三轮（`请用三行中文说明 ping 命令的作用`）同样完成（1–2 秒），用于通知观测。

## 3. 需求 4.3（会话侧 open-in-editor 菜单）——本轮转为**通过**

第 1–4 轮只能记 MANUAL（无消息会话 → 无会话头菜单；会话行无触发点）。本轮有真实会话后实测：

| 步 | 操作 | 实测结果 | 证据 |
|---|---|---|---|
| 1 | 会话行右键 | 菜单：「置顶会话 / 重命名 / 标为未读 / 分叉会话 / 复制 Session ID / **打开方式** / 在应用中打开 / 归档会话」 | `shots/r5-06-session-rclick.png` |
| 2 | 悬停「打开方式」 | 子菜单展开：**访达 / VS Code / GitHub Desktop / Ghostty / 终端 / 复制目录**（本包贡献） | `shots/r5-07-openwith-submenu.png` |
| 3 | 会话头「更多操作」 | 菜单：「复制会话为 Markdown / 下载 Session 日志 / 复制 Session ID / **打开方式** / 在应用中打开 / 反馈」（`sessionHeader` 目标同样有入口） | `shots/r5-08-session-header-menu.png` |
| 4 | 配置卡关「会话菜单打开方式」+ 保存 + 整页重载 | 会话行菜单只剩「…/ 在应用中打开 / …」（`打开方式` 整条消失）；会话头菜单同样只剩「… / 在应用中打开 / 反馈」 | `shots/r5-10-session-menu-off.png`、`r5-11-header-menu-off.png` |
| 5 | 「恢复默认」+ 保存 + 整页重载 | 两个菜单的「打开方式」入口均恢复 | `shots/r5-12-session-menu-back.png` |

补充判据：`data-context-menu-trigger` 全页 4 个，其中会话行内 **1** 个（有消息的会话行才有），说明会话行菜单在真实会话上确实接入；菜单里的「在应用中打开」属宿主 `@deepseek-ai/dsh-client-ui-open-in-app`，不随本包开关变化（开关前后都在），不计入本包判定。

## 4. 需求 5.5（通知完成事件）——**未触发，列为失败项**

观测方法：在页面主世界给 `BaseAudioContext.prototype.createBufferSource / decodeAudioData / resume` 与 `AudioBufferSourceNode.prototype.start`、`HTMLMediaElement.prototype.play` 打计数器（`window.__r5audio`），随后发消息并等真实完成。

| 场景 | 计数器 |
|---|---|
| 第 2 轮完成（`reply ok`） | `starts=0, sources=0, decodes=0, plays=0, resumes=0` |
| 再等 8 s（稳定窗口 250 ms / 树稳定 1200 ms 早已过） | 仍全 0 |
| 第 3 轮完成（多行回复） | 仍全 0 |
| **控制实验**：打开「声音提醒」卡点「试听」 | `sources=1, decodes=1, starts=1` → **hook 有效、播放链可用** |

结论：在真实完成事件上本插件没有发声；不是 headless 观测不到声音（控制实验已排除），也不是插件未加载（设置卡正常、`fiberPhase=active`、控制台无报错）。可能原因（未定位，供后续排查）：本宿主会话快照的「忙→闲」边未被引擎捕获，或来源判定未落到 `main`（`shouldPlay` 只放行 `main`）。相关观测点：`packages/dsh-session-notification/src/client/behaviors/engine.ts` 的 `expire`/`dispatch`（`SETTLE_MS=250`、`TREE_SETTLE_MS=1200`）与 `src/client/index.ts` 的引擎接线。

## 5. 需求 5.5（cost-panel 侧栏数值态）——本轮转为**通过**

在「成本面板」卡用「新增 Config Provider」两级弹窗建了一个实例：通道选用户已配置的 **DeepSeek**（`deepseek-official`），读数方案选 **DeepSeek**（金额类），确认新增后：

- 侧栏条由空态变为数值态：`button.kyr_Yq_quota[data-strip="quota"][data-instance-count="1"]`，`data-instance-id=1e4f6b2b-…`，可见文本 **「deepseek-official 00:59 余额 ¥73.33」**（只读读数，未读取任何 key）。
- 证据：`shots/r5-26-strip.png`（侧栏条）、`shots/r5-23-kind-picked.png` / `r5-24-instance-added.png`（新建流程）；页面文本 `steps/r5-24-instance-added.txt`、`steps/r5-27-cost.txt`。

## 6. 需求 4.1 / 5.6（open-design-mcp 测试连接）——成功路径**通过**

在 Open Design 已启动的前提下点「测试」：

- 结果句：**「连接成功 · 22 个工具 · 0.4 s」**（阶段=连接成功、工具数 22、耗时 0.4 s），描述行随之更新；控制台无报错。（`shots/r5-28-od-test.png`、`steps/r5-28-od-test.txt`）
- 需求 4.2 的副作用约束只做到部分观测：测试后「启用」开关仍为 `false`（`aria-checked=false`）、未出现「已连接」注册态，与插件文档「测试只更新描述行、不改动已保存配置与已注册连接」一致；但宿主未暴露 `tools/list`、`mcpManager/list`、`mcp/listServers` 只读端点（均 404），**「不注册工具」「不影响已注册连接」「日志不含 env」三条无法直接读取验证**，仍记 MANUAL（单测锚点见 §8）。

## 7. 控制台与 8 张配置卡（全流程）

- `pageerror`：**0 条**；React 相关 error/warning：**0 条**；`did not activate` / `failed to import`：**0 条**；含 3 轮真实对话、2 次保存 + 2 次整页重载、实例新增与 OD 测试全过程。
- error 仅两条且均非缺陷：`400 /api/dsh-git-worktree/worktrees`（`not-a-git-repo`，空默认工作区按设计的结构化错误）、`404`（我在 s23 手工探测不存在的只读端点）。
- 8 张配置卡本轮逐张重开：成本面板 / Figma MCP / Git工作树 / Open Design MCP / 在编辑器中打开 / 提示词库 / 声音提醒 / 界面增强，均正常渲染（配置节、恢复默认、保存行齐全），证据 `shots/r5-27-*.png` 与 `steps/r5-27-*.txt`；汇总 `console-aggregate-r5.json`。

## 8. MANUAL 项最新状态

| 需求面 | 第 4 轮 | 第 5 轮结论 |
|---|---|---|
| 4.1 成功路径（工具数/耗时/成功分级） | MANUAL | **通过**（22 工具 / 0.4 s） |
| 4.2 副作用不变量（不注册工具 / 不影响已注册连接 / 日志不含 env） | MANUAL | 仍 MANUAL（无只读端点可证）；单测锚点 `packages/dsh-open-design-mcp/tests/host/behaviors/probe.spec.ts:231`（探测不触碰已注册连接）、`:244`（一次探测只记一条且不含 `env` 值）、`:91`（成功路径分级） |
| 4.3 会话侧菜单 | MANUAL | **通过**（§3 闭环） |
| 4.4 configForms 缺席 fail-open | MANUAL（真机造缺席会带崩宿主 UI） | 仍 MANUAL（本轮未重启宿主、未做缺席实验，沿用第 4 轮结论）；单测锚点 `packages/dsh-open-in-editor/tests/client-index.spec.ts:895/896` |
| 5.5 通知完成事件 | MANUAL | **实测未触发**（§4，列为失败项，待排查） |
| 5.5 cost-panel 数值态 | MANUAL | **通过**（余额 ¥73.33 数值态） |
| 5.6 open-in-editor 配置读取 / 菜单入口 | 通过（工作区侧） | 通过（工作区 + 会话双侧） |

## 9. 证据路径（均为真实存在路径）

- 截图：`/tmp/gui-6-3/shots/r5-01-home.png`、`r5-02-typed.png`、`r5-03-sent.png`、`r5-04-replied.png`、`r5-05-session-view.png`、`r5-06-session-rclick.png`、`r5-07-openwith-submenu.png`、`r5-08-session-header-menu.png`、`r5-09-sess-off.png`、`r5-10-session-menu-off.png`、`r5-11-header-menu-off.png`、`r5-12-session-menu-back.png`、`r5-13-second-turn.png`、`r5-15-third-turn.png`、`r5-16-preview-sound.png`、`r5-17-cost-add.png`、`r5-18-channel-options.png`、`r5-19-channel-list.png`、`r5-20-kind-list.png`、`r5-23-kind-picked.png`、`r5-24-instance-added.png`、`r5-26-strip.png`、`r5-28-od-test.png`
- 步骤 JSON/文本：`/tmp/gui-6-3/steps/r5-*`、`/tmp/gui-6-3/steps/r5s*.json`；控制台汇总 `/tmp/gui-6-3/console-aggregate-r5.json`
- 宿主侧：`/tmp/dsh-gui-provider/{host.pid,url.txt,host.log}`（日志未改动宿主）
- 原始命令日志：`task-back/verify-gui.log`（第 5 轮小节）
- 驱动脚本（仓外）：`/tmp/gui-6-3/ops.mjs`、`/tmp/gui-6-3/js/*.js`

## 10. 清理

只关闭本轮自建的 Playwright Chrome（`--user-data-dir=/tmp/gui-6-3/chrome-profile-r5`）；**用户宿主（PID 36443）保持运行未动**。

退出码 1
