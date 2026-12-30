# dsh-prompt-hub

简体中文 | [English](README.en.md)

提示词库插件（host + client）：在输入框左侧提供「提示词」按钮，点开是输入区浮层面板（宿主 `conversation.input.overlay` 槽；搜索、标签筛选、条目列表与空态，可新增 / 编辑 / 删除条目，并把条目插入或覆盖到当前草稿），同时支持把会话消息里选中的文本剪藏为提示词。词库数据随本机 profile 持久化，浏览器侧只经本包自己的取数面读写，不直接访问文件系统；
与上游 `@sunjuntao/dsh-prompt-library` 并存、不抢键盘、不建侧边栏入口。润色面（按钮、润色入口、模型枚举与 provider / model 两项配置）已整体移除，改由别的插件承担，本包不再调用 `ctx.llm`。

本插件为非官方社区项目，与 DeepSeek、Figma、Open Design 及文内提及的产品/编辑器无关联；相关名称与商标归各自权利人所有。第三方声明与素材来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)，完整合规提醒见仓库根同名文件。

## 安装

### 基于本地

首次把本包装进 profile 时必须重启一次 `dsh web`（bundles 在启动期合成 cordis 图）。

前置：Node `^24.22.3 || >=26.13.1`（`package.json` `engines`）、pnpm 11.x、dsh CLI `>=0.3.0-rc.5 <0.4.0`（`engines.dsh`）。

```sh
# 仓库根
pnpm install

# 构建并装入 dsh web profile（需 dsh CLI `>=0.3.0-rc.5 <0.4.0`）
pnpm -C packages/dsh-prompt-hub build
dsh plugin --profile web add ./packages/dsh-prompt-hub
```

### 基于 npm

插件包发布到 npm 后，在任意目录执行（无需本地克隆与构建）：

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-prompt-hub
```

卸载：

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-prompt-hub
```

## 功能

- **输入框左侧按钮**：打开提示词面板（一个槽项，与上游按钮错开）。
- **输入区浮层面板**：经宿主输入区浮层槽 `conversation.input.overlay` 挂载，按该槽条目自渲染的探针元素实测宽度与位置，贴在输入框卡片上方、与卡片同宽并随容器、窗口与滚动跟随；探针量不到有效几何时不渲染。面板 portal 到 `document.body`，不被输入区裁切且保持 dialog 语义；内含搜索、标签筛选、列表与空态，条目可插入或覆盖当前草稿，
  覆盖前会确认且可撤销一次。
- **删除确认**：删除条目先弹宿主 `Modal`（headless 承载既有正文与卡片版式，遮罩、焦点捕获与 Esc 归宿主，初始焦点在「取消」），文案与按钮顺序不变；确认后不可恢复。
- **词库管理**：新增 / 编辑 / 删除条目；词库文件缺失或损坏时以空词库可读态启动并提示路径。
- **选中文本剪藏**：在会话消息区选中文本，浮标「存为提示词」一键存入词库；输入区内（卡片、浮层与删除弹窗）选中不出浮标；正文超过 8000 字符时截断并提示。
- **设置卡**：一个按钮开关，同时门控按钮槽与浮层槽（关闭即摘两个条目并收起各会话浮层，重开不自动弹出），见「配置」。

## 配置

设置页 → 插件配置区「提示词库」卡，或编辑 `$DSH_HOME/settings.yaml` 的 `heavenzhen999-dsh-prompt-hub` 命名空间（`$DSH_HOME` 默认 `~/.dsh`，自定义 `DSH_HOME` 时路径随之变化）：

| 字段                  | 类型    | 默认值 | 说明                                                       |
| --------------------- | ------- | ------ | ---------------------------------------------------------- |
| `promptButtonEnabled` | boolean | `true` | 是否在输入框旁显示「提示词」按钮；关闭后可回到本卡重新打开 |

卡内是单行布尔开关（标签在控件上方、右侧常驻「恢复默认」文字按钮，取值等于默认值时该按钮禁用）；编辑只改草稿，保存的唯一入口是宿主配置页底部的操作行。
