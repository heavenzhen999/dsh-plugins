# dsh-open-design-mcp 已知限制

> 本文只写本包「会坏在哪、坏了什么表现」，不写安装与配置（见 [包 README](../../packages/dsh-open-design-mcp/README.md)）。本包把 Open Design 的 MCP 配置文本翻译成 MCP 管理器的一条注册项，它依赖的上游面——**安装信息文件的结构**、**sidecar 端点的 stamp 复算公式**、
> **安装信息端点的五个模板键**，以及 `mcpManager.register` 的同名冲突语义——都不是公开 API：任一项改名或结构变更的默认后果是**报错 / 拒绝**（配置卡连接测试描述行给出原因）或**静默失效**（保存前读取失败、配置不写入，或连接测试读取失败、不发测试）。

## 依赖的非公开契约

- **Open Design 的 `install.json` 安装信息结构**
  - 字面量：路径固定为 `~/Library/Application Support/Open Design/launcher/channels/<channel>/namespaces/<namespace>/install.json`；字段 `channel`（本机 `stable`）、`launchPath`（本机 `/Applications/Open Design.app`）、
    `namespace`（本机 `release-stable`）、`schemaVersion`、`updatedAt`。本包**只按该路径模式找**，不扫全盘、不猜目录
  - 失效后果：字段改名或目录层级变化 → **报错 / 拒绝**：`unreadable-install`（带 detail）或 `no-install`，自动探测不出结果
- **sidecar 端点的 stamp 公式**
  - 字面量：字段序固定 `channel` → `namespace` → `source` → `mode` → `app`，逐行 `key=value` 以换行符拼成 stampKey；`digest = sha256(<uid> + 换行 + stampKey)` 的十六进制**前 32 位**；端点 = `<临时目录>/od-sidecar-<uid>/<digest>.sock`，
    `<uid>` 为 `process.getuid()` 的十进制串；本插件取 `source=packaged`、`mode=runtime`、`app=daemon`
  - 失效后果：字段序、分隔符或截取位数变化 → **静默失效**：候选路径 `stat` 不到 socket，报 `endpoint-missing` / `endpoint-not-socket` 并列出已尝试的绝对路径。只有 `stat` 判定为 socket 的候选才入结果，故不会错连到别的 socket
- **端点临时目录与路径长度回退**
  - 字面量：候选前缀两个：`$TMPDIR` 与 `/tmp`；darwin 下端点路径**字节长超过 103** 时上游改落 `/tmp`，故 `$TMPDIR` 命不中时 `/tmp` 仍在候选内
  - 失效后果：两处都命中不到（IPC 布局换掉）→ **报错 / 拒绝**：`endpoint-missing`，附候选清单供自查
- **DSH 运行时版本区间**
  - 字面量：`engines.dsh` 与 `peerDependencies` 同为 `>=0.4.0-rc.1 <0.5.0`（全仓统一值，下界即本仓唯一的宿主兼容基线；连接测试依赖的宿主 `mcpClientHost.probe` 与 `McpClientConfig` 的 `toolLoading` / `catalogDescriptionMaxLength` 都由该基线提供）。上界为全仓约定；宿主校验按 `includePrerelease` 比较，`0.4.0-alpha.*` 数值上小于 `0.4.0-rc.1` 不会命中，但 `0.5.0` 之前的未来预发布（如 `0.4.1-alpha.*`）数值上落在区间内，仍会放行。
  - 失效后果：宿主落在区间外 → **报错 / 拒绝**：`app-boot` 的 `evaluatePluginCompatibility` 先看 `engines.dsh`，不满足即判不兼容，`dsh plugin add` 失败；该字段存在时 `peerDependencies` 不参与判定。处置见 `e2e-smoke.md` 的三条去路（授豁免 / 升宿主 / 再收窄下界）
- **连接测试：宿主 `mcpClientHost` 的 `probe` 面**
  - 字面量：`ctx.get('mcpClientHost').probe(config, options)`，`options` 为 `{ timeoutMs, signal }`；`config` 显式列全 `McpClientConfig` 必填项（`transport: 'stdio'`、`serverName`、`command`、`args`、`env`、`cwd`、`toolCallTimeoutMs`、
    `closeTimeoutMs`、`expandTemplates`、`failOnStartupError`、`toolLoading: 'eager'`、`catalogDescriptionMaxLength: 160`），不靠上游 schema 补默认值
  - 失效后果：服务缺席或 `probe` 改形 → **结构化失败**：`stage: 'connect'` 加原因句（服务缺席为 `mcpClientHost service is unavailable`，配置拼装错误为 `name: message` 的 cause 链），不抛未处理异常、不注册工具、不触碰已注册连接；一次探测恰一条日志，且日志不含 `env` 取值
- **安装信息端点的五个模板键（`/api/mcp/install-info`）**
  - 字面量：`command`＝运行 daemon 的 Node 兼容运行时（packaged 下即 `Open Design.app/Contents/MacOS/Open Design`）；`args`＝`[<app>/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs, "mcp"]`（非 sidecar 模式另带
    `--daemon-url`）；`env.OD_DATA_DIR`＝数据目录（本机即 `~/Library/Application Support/Open Design`）；`env.OD_SIDECAR_CLIENT_ENDPOINT`＝上面复算出的 daemon socket 绝对路径；`ELECTRON_RUN_AS_NODE`＝`"1"`
  - 失效后果：键改名或取值来源变化 → **报错 / 拒绝**：读出的最新配置缺字段或值不对，保存后握手失败（原因取自上游探测文案）。本机**无已导出条目**可对照，五个键的实例值属人工核对项：用 `od mcp install <agent> --print --json` 的 `launchSpec` 复核；**sidecar
    形态下该复核入口不可用**——`/api/mcp/install-info` 只在 TCP `--daemon-url` 形态下可读，经 daemon sock 请求即 `Parse Error: Expected HTTP/, RTSP/ or ICE/`，此时只能按安装信息 + stamp 复算复核（即本插件自动读取并格式化配置的口径）

## 已知功能缺口（不修的理由）

- **设置页列宽与卡体高度未实测**：配置卡（启用字段 + 连接测试操作行）按设计稿的固定画幅落版，宿主包详情页（宿主按包配置槽 `plugins.bundle.config`，卡由宿主渲染在包详情页 Settings 页签、Components 之前）在不同视口下的实际可用列宽、以及状态描述行长句的溢出，都没有实测核对。不修的理由：**列宽由宿主包详情页决定**，不在本包控制内；要实测只能跑宿主 GUI 并引入视觉基线，
  而本包的验收面是注册状态与解析判定，不是像素。后果：**界面可能溢出**，实测结论待宿主列宽变更时补；实测读数待 S11（A-07 实测票）。
- **不做多 server**：解析只识别 `servers.open-design`，`servers` 下其它条目进入 `ignored` 被忽略（不注册、不呈现、也不报错）；注册名恒为 `open-design`，配置卡只有启用字段与一条连接测试操作行（右侧一枚「测试」按钮），状态只在描述行出现一次。不修的理由：**该能力属定位之外**——一份 Open Design 安装只对外提供一个
  MCP 服务器；多 server 会把自动读取口径、五态折叠与注销语义从一对一改成一对多，并让「测的就是下次生效的那份」这条判据失效。后果：**静默失效**，配置文本含多条 `servers` 条目时用户只能从 `ignored` 列表看出被忽略的部分。

## 共存与冲突结论

- **与 profile 内既有同名 `open-design` 注册冲突：注册期同步失败、不抢占**。`mcpManager.register` 在服务名重复时**同步抛错**（错误文案 `mcp-manager: server "open-design" is already configured or registered`），本插件不覆盖、不注销既有条目，把该错误转成状态面的
  `failed` 原因（无测试结果时在连接测试描述行显示对应档位句），并保留自己的 disposer。处理：先停用或移除 profile 里既有的 `open-design` 条目（或改用它）再启用本插件。本插件**不写** profile 的 `cordis.patch.yml`，MCP 条目只由代码在 `apply()` 内注册，故不会出现第二个同名来源。
- **与本仓其余插件无争用**：三条路由共用宿主 webServer 的 `/api/dsh-open-design-mcp` 前缀（唯一），本包不自己监听端口；设置卡注册在宿主按包配置槽 `plugins.bundle.config`（槽 key 逐字取包名，由宿主渲染在包详情页 Settings 页签、Components 之前），不占用本仓其它席位；不注册斜杠命令，也不注册模型工具（工具来自被注册的 MCP 服务器）。
- **与 `dsh-figma-mcp` 共存**：两者经同一个 `mcpManager` 注册不同服务名（`figma` / `open-design`），互不覆盖、互不注销；figma 的 relay 端口占用与本包无关（本包无端口占用面）。
- **官方 Connectors 页只列出 profile 中模块为 `@deepseek-ai/dsh-mcp-manager/server` 的配置行，不列运行时 `mcpManager.register()` 注册的服务器，也不提供工具白名单过滤**：官方页的覆盖面只到 profile 里按模块名登记的那一类条目，本包由代码在 `apply()` 内注册的 `open-design` 服务不在其中，也没有可按工具名收窄的白名单开关。后果：**评估口径偏差**（按官方页条目判断「官方能替代本包配置卡」不成立）。
