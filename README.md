# dsh-plugins

简体中文 | [English](README.en.md)

DSH Web 插件源码仓（pnpm monorepo）：支持从本地源码仓构建安装，也支持从 npm 安装已发布的插件包。

本仓库为非官方社区项目，与 DeepSeek、Figma、Open Design 及文内提及的产品/编辑器无关联；相关名称与商标归各自权利人所有。第三方声明、素材来源与合规提醒见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。

## 包清单

| 目录 | 角色 | 一句话 |
| --- | --- | --- |
| [packages/dsh-open-in-editor](packages/dsh-open-in-editor/README.md) | 插件（host+client） | 自持 35 项编辑器名册与内联图标的打开菜单：会话菜单打开方式贡献（会话头与会话行）+ 工作区上下文菜单贡献 + 复制目录 |
| [packages/dsh-session-notification](packages/dsh-session-notification/README.md) | 插件（host+client） | 会话事件声音提醒：整棵会话树停稳 / 向你提问 / 请求授权时播放提示音 |
| [packages/dsh-git-worktree](packages/dsh-git-worktree/README.md) | 插件（host+client） | git worktree 任务隔离：建树于 `<仓库>/.dsh/worktree/`，`/worktree` 命令 + 会话面板 |
| [packages/dsh-cost-panel](packages/dsh-cost-panel/README.md) | 插件（host+client） | 只读用量与余额面板：侧边栏 Config Provider 实例额度条 + 设置页实例卡 + 只读工具 `session_usage` |
| [packages/dsh-ui-plus](packages/dsh-ui-plus/README.md) | 插件（纯 client） | 纯运行时样式注入：展开态侧边栏收紧垂直占用 + 脚部动作槽「一插件一排」，设置卡只有「启用侧栏样式修正」总开关 |
| [packages/dsh-prompt-hub](packages/dsh-prompt-hub/README.md) | 插件（host+client） | 提示词库：输入框左侧「提示词」按钮 + 会话内浮层面板 + 选中文本剪藏 |
| [packages/dsh-figma-mcp](packages/dsh-figma-mcp/README.md) | 插件（host+client） | Figma 读写：本机 Figwright 桥 + 5 个 figma_* 原生工具 + 配置卡的参数 / 验证 / 状态段 |
| [packages/dsh-open-design-mcp](packages/dsh-open-design-mcp/README.md) | 插件（host+client） | Open Design MCP：粘贴配置 → 注册 `servers.open-design` + 端点自动探测 + 包详情页配置卡与连接测试 |
| [packages/dsh-plugin-shared](packages/dsh-plugin-shared/README.md) | 源码直出共享库 | 本仓各插件包共用的 host / client 工具、按包配置页注册器与字段行，无产物、构建期内联 |

仓库目录结构与文件命名方案见 [项目结构](docs/项目结构.md)。

每个包的安装、功能、配置与 `/host` 面见各自的 README；各包"会坏在哪、坏了什么表现"统一在 [docs/limits/](docs/limits/) 的 `<plugin-short>.md`。

8 个插件包共用的配置页整包配置槽契约（注册项、卡面、文案、视觉真源、共享 `Select` 与两个开关分工）见 [配置页整包配置槽契约](docs/projects/配置页整包配置槽契约.md)。

## 安装

### 基于本地

本仓是**插件源码仓**（pnpm workspace）；本地模式从源码构建并装进 `dsh web` profile。

一键安装全部插件（仓库根执行）：

```sh
# 仓库根
DSH_HOME=~/.dsh-plugins-workspace pnpm install:local

# 重启 dsh web 后打开 http://127.0.0.1:3080
```

装进其他 profile：

```sh
# 仓库根
DSH_HOME=~/.dsh-plugins-workspace pnpm install:local --profile <name>
```

一键卸载全部本仓插件（仓库根执行）：

```sh
# 仓库根
DSH_HOME=~/.dsh-plugins-workspace pnpm uninstall:local

# 卸载其他 profile
DSH_HOME=~/.dsh-plugins-workspace pnpm uninstall:local --profile <name>
```

`DSH_HOME` 与 profile 落点、交互/非交互选择规则、两个 profile 候选、`install:local` / `uninstall:local` 的内部流程与输出、`--help` 说明见 [安装与隔离环境](docs/projects/安装与隔离环境.md)。

只改了一个插件、不想全量重装时，按该包 README 的安装节单独安装与卸载，例如 [`dsh-ui-plus`](packages/dsh-ui-plus/README.md)；单包命令同样在仓库根执行，形如 `pnpm -C packages/<dir> build` + `dsh plugin --profile web add ./packages/<dir>`。

### 基于 npm

插件包发布到 npm 后，可按需逐个安装（包名 = `@heavenzhen999/<packages 下目录名>`）：

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-open-in-editor
```

其余插件包同理；卸载时把命令中的 `add` 换成 `remove`。

## 环境

- Node：`24.22.3`（见 [.nvmrc](.nvmrc)；包级 engines 要求 `^24.22.3 || >=26.13.1`）
- dsh CLI：`>=0.4.0-rc.1 <0.5.0`（各包 `engines.dsh` 的统一区间）
- pnpm：11.x（项目级 store 落在仓库根 `.pnpm-store/`，已 gitignore）
