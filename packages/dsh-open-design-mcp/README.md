# dsh-open-design-mcp

简体中文 | [English](README.en.md)

把本机 Open Design 的 MCP 服务器接进 DSH 会话的插件（**host + client**）：从本机安装信息读取 Open Design 的 `servers.open-design` 配置并解析出条目，保存后**即时注册**（改配置不必重启 DSH），停用或配置为空即注销；配置页可发起一次真实连接测试并查看结果（工具数与耗时），测试与保存都自动采用当场读取的最新配置。
**只经宿主回环端面**：不外发配置原文，不代管 Open Design 自身的启动与健康检查。

本插件为非官方社区项目，与 DeepSeek、Figma、Open Design 及文内提及的产品/编辑器无关联；相关名称与商标归各自权利人所有。第三方声明与素材来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)，完整合规提醒见仓库根同名文件。

## 安装

### 基于本地

前置：Node `^22.19.0 || >=24.0.0`（`package.json` 的 `engines`）、pnpm 11.x、dsh CLI `>=0.2.2-rc.2 <0.3.0`（`dsh.engines.dsh`）。宿主版本落在区间外会被判为不兼容，`dsh plugin add` 直接失败。

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-open-design-mcp build
dsh plugin --profile web add ./packages/dsh-open-design-mcp
```

- **生效方式**：首次装入必须**重启 dsh web** 再打开 GUI；此后改插件配置由 loader 的 volatile 更新驱动重放，不重挂插件。
- **配置入口**：设置 → 插件 → 本包——一级包详情页里、描述与行列表之间的那张卡。
- **回滚**：

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-open-design-mcp
```

整仓一键安装 / 卸载（`install:local` / `uninstall:local`）见 [根 README](../../README.md)。

### 基于 npm

插件包发布到 npm 后，在任意目录执行（无需本地克隆与构建）：

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-open-design-mcp
```

卸载：

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-open-design-mcp
```

## 功能

### 配置卡：启用开关与连接测试

- **配置页两段**：`enabled` 字段 → 「连接测试」操作行（左侧标题「连接测试」与描述行，右侧唯一「测试」按钮；测试中文案「测试中…」且禁用）；不显示可编辑的配置原文、粘贴说明、端点读数或「同步」入口，底部保存行由宿主表单渲染。
- **启用字段**：开 = 把 Open Design 的 MCP 工具注册给模型，关 = 从工具列表移除；拨开只改草稿，点宿主底部「保存」才写入。
- **描述行**显示最近一次连接测试结果或当前状态读数：未配置、配置已保存但停用、配置无法解析、连接中、已连接、连接失败；测试成功给出工具数与耗时，失败给出阶段、是否超时与原因。
- **「测试」**先读取一次 Open Design 的最新安装信息，再以它格式化出的最新配置发起一次临时建连（限时 15 秒），列出工具数与耗时；读取失败或测试失败都只更新描述行，不改动已保存配置，也不改动已注册的连接。

### 配置读取、注册与自动探测

- **配置文本解析**：只取 `servers.open-design` 条目，`servers` 下其余条目忽略并列入 `ignored`；失败时给出四类可读原因（JSON 不合法、缺少 `servers`、缺少本插件条目、字段不合法）。
- **端点自动探测**：从本机 Open Design 安装信息读取安装路径，按 sidecar 端点公式复算候选 socket 并核对候选确为可连接的套接字；结果只作测试与保存前的最新取值，不回填配置草稿，也不写配置。
- **注册与注销**：保存即注册 `open-design`（工具前缀 `mcp__open-design__`）；改配置由 loader 的 volatile 更新重放替换，停用或配置为空即注销。`enabled` 为真、配置文本非空且解析成功三条同时成立才注册，否则注销旧注册。
- **保存前读取**：保存前先读取最新安装信息，成功则以最新配置文本写入；读取失败时跳过宿主保存，在连接测试描述行显示失败原因并保留已有配置。

## 配置

| 字段        | 类型    | 默认值  | 说明                                                                                                  |
| ----------- | ------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `enabled`   | boolean | `false` | 总开关；开 = 注册 Open Design 的 MCP 工具，关 = 从工具列表移除                                        |
| `rawConfig` | string  | `''`    | Open Design 配置文本（只取 `servers.open-design` 条目）；保存前按本机最新安装信息写入，不在配置页渲染 |

```yaml
# settings.yaml
heavenzhen999-dsh-open-design-mcp:
  enabled: false
```

- 设置命名空间 = profile 条目 id（`cordis.patch.yml` 的该行 `heavenzhen999-dsh-open-design-mcp`）。
- 两字段保存后即时生效，不重挂插件。

## 其他

- **设计稿**：不进仓，归属 Open Design 项目 `dsh-plugins` 的 `02-open-design-mcp.html`（包详情页 + 配置节 + 几何表）。
- **本插件不写** profile 的 `cordis.patch.yml`：MCP 条目只由插件代码注册。
