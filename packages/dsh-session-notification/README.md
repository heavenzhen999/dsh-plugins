# dsh-session-notification

简体中文 | [English](README.en.md)

DeepSeek Harness Web GUI 的**会话事件声音提醒**插件（host + client）：主会话及其全部子代理**整棵树停稳**（一次任务结束，不论成败）、向你**提问**或请求**授权**时，在浏览器内播放该事件的提示音；三类事件各有独立开关，可试听、可上传自己的 mp3 覆盖内置语音，并统一调节音量。**只做声音**：不产生系统通知、页面 toast 或标题闪烁。

本插件为非官方社区项目，与 DeepSeek、Figma、Open Design 及文内提及的产品/编辑器无关联；相关名称与商标归各自权利人所有。第三方声明与素材来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)，完整合规提醒见仓库根同名文件。

## 安装

### 基于本地

前置：Node（`engines` 允许 `^22.19.0 || >=24.0.0`）、pnpm 11.x、dsh CLI `>=0.2.2-rc.2 <0.3.0`（`package.json` 的 `dsh.engines.dsh`）。`<dir>` = 仓库 `packages` 目录下的包目录名（本包 = `dsh-session-notification`）。首次安装需**重启
`dsh web`**，插件行经 bundle patch 在启动时注入。

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-session-notification build

# 装进 dsh web profile（需 dsh CLI `>=0.2.2-rc.2 <0.3.0`）
dsh plugin --profile web add ./packages/dsh-session-notification

# 重启 dsh web 后打开 http://127.0.0.1:3080
# 设置 → 插件 →「声音提醒」卡 → 配置各类事件开关与音频
```

- `http://127.0.0.1:3080` 是 `dsh web` 的默认地址，端口被占用时会换一个（如 3081），以实际输出为准。
- 只想装本包时上面的步骤即最小闭环；一次装齐全部插件用根 README 的 `pnpm install:local`（见 [仓库 README](../../README.md)）。
- 从旧版本升级无需手工迁移 `settings.yaml`：遗留旧键由插件读取时归一或忽略，设置命名空间保持不变。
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

- **三类事件，独立开关**：整棵会话树停稳（一次任务结束，不论成败）、agent 提问（等待你回答）、agent 请求授权时，按事件播放提示音；三类事件默认开启，每行一个独立开关，关闭该行即该事件无声、其余事件不受影响。
- **子代理不单独发声**：子代理的忙闲只计入所属主会话，整树停稳时按主会话响一次；子代理的提问 / 授权静默。
- **内置语音**：开启事件开关后按当前界面语言播放该事件的包内语音（中文 / 英文各一套）；语音取不到或无法解码时该事件静默、不报错、不阻塞其他功能，没有合成音备选。
- **试听与上传**：每行与开关同排常驻「试听」「上传」，不补说明句；选中文件即上传，上传的 mp3 覆盖该事件的内置语音，点「清除」即回内置语音。只接受 mp3（≤ 2 MB），违规在行内报错且不保存；上传中该行「试听」「上传」禁用并显示「上传中…」（英文 `Uploading…`），其它行不受影响；上传成功后显示「已上传」（悬停看完整文件名）与「清除」，失败后恢复可点并在行内报错。
- **音量**：共享滑块 0–100（读数带 `%`，带「恢复默认」）；拖动只更新读数与草稿，点「保存」才写入生效；音量字段不显示说明句，音量区没有独立的「试听」行。
- **首次发声需一次用户手势**：在设置页点任一事件行的「试听」即可解锁浏览器音频，此后事件到来直接发声；被系统拦截时静默无音、不报错。

## 配置

设置页 → 插件配置区「声音提醒」卡，或编辑 `$DSH_HOME/settings.yaml` 的 `heavenzhen999-dsh-session-notification` 命名空间（`$DSH_HOME` 默认 `~/.dsh`，自定义 `DSH_HOME` 时路径随之变化）：

| 字段                | 类型      | 默认值 | 说明           |
| ------------------- | --------- | ------ | -------------- |
| `volume`            | `number`  | `80`   | 主音量 0–100。 |
| `completed.enabled` | `boolean` | `true` | 完成事件开关。 |
| `question.enabled`  | `boolean` | `true` | 提问事件开关。 |
| `approval.enabled`  | `boolean` | `true` | 授权事件开关。 |

```yaml
# dsh-session-notification 配置片段（$DSH_HOME/settings.yaml）
heavenzhen999-dsh-session-notification:
  volume: 80
  completed: { enabled: true }
  question: { enabled: true }
  approval: { enabled: true }
```

- 每事件只有 `enabled` 一个开关：开启即播该事件的包内语音，没有音色可选；关闭即静音。
- 卡内改动先进草稿，点「保存」统一写入；未保存时卡头有未保存标记。

## 其他

- 本包**未**注册任何斜杠命令，也**未**向模型暴露任何工具。
- 发声自包含：不依赖其他发声插件；与同名旧插件的共存建议见 [已知限制](../../docs/limits/session-notification.md)。
- 音频只在本机浏览器内播放与保存（上传音频存于浏览器本地），不发送到远端。
