# dsh-session-notification

简体中文 | [English](README.en.md)

DeepSeek Harness Web GUI 的**会话事件提醒**插件（host + client）：提醒判定统一由宿主进程完成，页面只负责播放声音与弹系统通知——主会话及其全部子代理**整棵树停稳**（成功、出错或被阻塞都发出完成提醒，被中止则静默）、向你**提问**或请求**授权**时提醒，并支持等待后台任务 / 等待子 Agent、未处理重复提醒、系统通知与多组静音时段。判定不受页面开关影响：多开页面不重复响，页面全部关闭时判定与重复提醒照常进行。九项配置，三类事件各有独立开关，可试听、可上传自己的 mp3 覆盖内置语音，并统一调节音量。

本插件为非官方社区项目，与 DeepSeek、Figma、Open Design 及文内提及的产品/编辑器无关联；相关名称与商标归各自权利人所有。第三方声明与素材来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)，完整合规提醒见仓库根同名文件。

## 安装

### 基于本地

前置：Node（`engines` 要求 `^24.22.3 || >=26.13.1`）、pnpm 11.x、dsh CLI `>=0.4.0-rc.1 <0.5.0`（`package.json` 的 `engines.dsh`）。`<dir>` = 仓库 `packages` 目录下的包目录名（本包 = `dsh-session-notification`）。首次安装需**重启
`dsh web`**，插件行经 bundle patch 在启动时注入。

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-session-notification build

# 装进 dsh web profile（需 dsh CLI `>=0.4.0-rc.1 <0.5.0`）
dsh plugin --profile web add ./packages/dsh-session-notification

# 重启 dsh web 后打开 http://127.0.0.1:3080
# 设置 → 插件 →「声音提醒」卡 → 配置各类事件开关与音频
```

- `http://127.0.0.1:3080` 是 `dsh web` 的默认地址，端口被占用时会换一个（如 3081），以实际输出为准。
- 只想装本包时上面的步骤即最小闭环；一次装齐全部插件用根 README 的 `pnpm install:local`（见 [仓库 README](../../README.md)）。
- 从旧版本升级无需手工迁移 `settings.yaml`：遗留旧键由插件读取时归一或忽略，设置命名空间保持不变；新增配置项缺失时按默认值补齐。
- 回滚：

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-session-notification
```

### 基于 npm

插件包发布到 npm 后，在任意目录执行（无需本地克隆与构建）：

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-session-notification
```

卸载：

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-session-notification
```

## 功能

- **宿主统一判定，多页面只响一次**：提醒判定在宿主进程完成，页面只按事件流帧播放声音、弹系统通知；同时打开多个页面不重复响，页面全部关闭时判定、重复提醒与系统提醒仍照常进行。
- **三类事件，独立开关**：整棵会话树停稳（成功、出错或被阻塞发完成提醒，被中止静默）、agent 提问（等待你回答）、agent 请求授权三类事件各有开关；关闭某行即该事件不提醒，其余事件不受影响。
- **子代理不单独发声**：只有来源为主会话的事件参与判定；子代理自身的忙闲、提问与授权不单独提醒，其运行状态只计入所属主会话的完成判定。
- **完成提醒可等待**：「等待后台任务」开启时，完成判定等该会话的后台任务全部结束，最长等 30 秒；「等待子 Agent」开启时，等全部子代理结束。初始稳定窗口保持 250 毫秒（无后代或未等待子 Agent）/ 1200 毫秒（有后代且等待子 Agent）不变；最后一个等待条件清空或后台任务超时后，再等 1200 毫秒稳定期，到期主会话未重新运行、没有子 Agent 运行或未超时后台任务才提醒。超时任务按 jobId 排除、不再触发等待或重复提醒，超时后新出现的后台任务仍会等待。等待或稳定期内主会话重新运行即取消本轮，同一段空闲只响一次。
- **未处理重复提醒**：提问与授权在出现后按设定间隔（5 / 10 / 15 / 30 分钟）重复提醒，请求被回答、拒绝或取消即停，新请求替换旧请求时重置计时；完成事件不重复。
- **系统提醒**：开启后每个符合规则的提醒同时发出声音与系统通知——桌面端为系统通知，Web 端为浏览器通知，点击通知跳回对应会话（会话已不存在则忽略点击）。通知标题位固定为 `DeepSeek Harness`，正文在会话有规范化标题时按标题与事件模板生成，完成类再按归一原因区分结果（成功「已完成」、出错「出错」、被阻塞「被阻塞」，中止不发）；标题缺失、读取失败或无可用标题时回落对应固定文案（成功「会话已完成」、出错「会话出错」、被阻塞「会话被阻塞」）。标题只用于通知通道，不改变声音的触发与播放，当前查看的会话完成时照常发出提示音；通知内容只含会话标题与提醒类型文案，不含消息正文或凭据。没有 `role=notify` 页面连接或向页面发送失败时，改由宿主原生通知投递（Electron 通知优先，其后 macOS / Linux / Windows 命令桥）；两者都不可用或通知权限未授予时静默跳过，不影响声音。页面全部关闭时的系统提醒即走这条原生回退路径。
- **静音时段**：可设置多组 `HH:MM-HH:MM`，任一命中即静音全部渠道（声音、系统提醒与重复提醒），支持跨 00:00（如 23:00-08:00 覆盖当天 23:00 到次日 08:00）；静音结束后不补发期间发生的事件。
- **内置语音**：按当前界面语言播放该事件的包内语音（中文 / 英文各一套）；语音取不到或无法解码时该事件静默、不报错、不阻塞其他功能。
- **试听与上传**：每行与开关同排常驻「试听」「上传」；选中文件即上传，上传的 mp3 覆盖该事件的内置语音，点「清除」即回内置语音。只接受 mp3（≤ 2 MB），违规在行内报错且不保存。
- **音量与草稿**：共享滑块 0–100（读数带 `%`）；改动只更新草稿，点「保存」才写入生效；每个字段带「恢复默认」文字按钮。
- **首次发声需一次用户手势**：在设置页点任一事件行的「试听」即可解锁浏览器音频，此后事件到来直接发声；被系统拦截时静默无音、不报错。

## 配置

设置页 → 插件配置区「声音提醒」卡，或编辑 `$DSH_HOME/settings.yaml` 的 `heavenzhen999-dsh-session-notification` 命名空间（`$DSH_HOME` 默认 `~/.dsh`，自定义 `DSH_HOME` 时路径随之变化）：

| 字段                      | 类型      | 默认值 | 说明                                                                       |
| ------------------------- | --------- | ------ | -------------------------------------------------------------------------- |
| `volume`                  | `number`  | `80`   | 主音量 0–100。                                                             |
| `completed.enabled`       | `boolean` | `true` | 完成事件开关。                                                             |
| `question.enabled`        | `boolean` | `true` | 提问事件开关。                                                             |
| `approval.enabled`        | `boolean` | `true` | 授权事件开关。                                                             |
| `waitForBackground`       | `boolean` | `true` | 完成提醒等待后台任务，最长等 30 秒。                                       |
| `waitForSubagents`        | `boolean` | `true` | 完成提醒等待全部子代理结束。                                               |
| `repeatIntervalMinutes`   | `number`  | `10`   | 未处理重复提醒间隔（分钟）：`0` 关闭，其余取 `5` / `10` / `15` / `30`。    |
| `systemNotification`      | `boolean` | `true` | 系统提醒开关（桌面端系统通知 / Web 端浏览器通知）。                        |
| `quietHours`              | `string`  | `''`   | 静音时段，一行一组 `HH:MM-HH:MM`，支持跨 00:00；空串即不静音。            |

```yaml
# dsh-session-notification 配置片段（$DSH_HOME/settings.yaml）
heavenzhen999-dsh-session-notification:
  volume: 80
  completed: { enabled: true }
  question: { enabled: true }
  approval: { enabled: true }
  waitForBackground: true
  waitForSubagents: true
  repeatIntervalMinutes: 10
  systemNotification: true
  quietHours: ''
```

- 每事件只有 `enabled` 一个开关：开启即播该事件的包内语音，没有音色可选；关闭即静音。
- 卡内改动先进草稿，点「保存」统一写入；未保存时卡头有未保存标记；静音时段里格式不符或起止相同的行在行内提示，且不写入保存值。

## 其他

- 本包**未**注册任何斜杠命令，也**未**向模型暴露任何工具。
- 提醒判定在宿主进程，播放与系统通知在客户端；语音与事件流两条 `/host` 端点由宿主 web 服务提供，事件流端点只接受本机回环请求。
- 声音与通知自包含：不依赖其他提醒插件；与同名旧插件的共存建议见 [已知限制](../../docs/limits/session-notification.md)。
- 音频只在本地浏览器内播放与保存（上传音频存于浏览器本地），不发送到远端。
