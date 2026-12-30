# 内部契约：dsh-open-design-mcp

> 定位：Open Design MCP 插件 `dsh-open-design-mcp` 的内部实现与契约细节——三条本机路由与错误面、配置文本解析与端点自动探测、注册与状态折叠、连接测试、配置页注册与字段面、源码与测试布局。
> 本文**不是条款载体**（[规范维护](../../规范维护.md) §1.5）：只记本项目的事实与作业口径，不写条款，也不被条款引用；需要判据时见 [标准索引](../../standards/README.md)。

---

## 1 三条本机路由与错误面

路由前缀 `/api/dsh-open-design-mcp`，三条均为 `kind:'exact'`、无路径参数；路径常量只在 `src/shared/routes.ts` 的 `OPEN_DESIGN_MCP_ROUTES` 写一份，浏览器侧与 host 侧读同一份常量。

| 路由                              | 方法   | 响应            | 语义                                                                                               |
| --------------------------------- | ------ | --------------- | -------------------------------------------------------------------------------------------------- |
| `/api/dsh-open-design-mcp/status` | `GET`  | `StatusView`    | 读当前配置与注册状态折叠结果；只经 `readStatus(readers)` 产出                                      |
| `/api/dsh-open-design-mcp/test`   | `POST` | `ProbeOutcome`  | 有请求体时按请求体解析出的条目探测；无请求体回退已保存配置；不可解析的请求体回 `400 draft-invalid` |
| `/api/dsh-open-design-mcp/detect` | `POST` | `DetectOutcome` | 读取最新安装信息并自动探测端点；不消费请求体，不写配置                                             |

- 错误信封 `{ error: { code, message } }`，错误码闭集：`loopback-denied`（403）、`method-not-allowed`（405）、`body-too-large`（413）、`draft-invalid`（400）、`internal`（500）；映射表 `ROUTE_ERROR_STATUS` 为满键表，缺键在编译期报错。
- 围栏是 handler 第一段且先于请求体解析：`status` 只用 `LOOPBACK_GUARD`（只判回环信任），`test` / `detect` 用 `POST_GUARD`（回环 + 仅 POST）；`test` / `detect` 另做声明长度超过 `JSON_BODY_MAX_BYTES` 的 413 围栏。
- `POST /test` 的请求体判定：声明存在（`content-length` > 0 或带 `transfer-encoding`）却读不出对象 → `400 draft-invalid`；未声明 → 无请求体，回退已保存配置（未保存或解析失败时回 200 + `ProbeOutcome` 失败支，不抛 4xx）；解析成功 → `probe(parsed.server)`，业务失败也回
  200 + `ok:false`。
- `/host` = 宿主侧调用机制（host realm），不是斜杠命令；本包不注册斜杠命令与模型工具（MCP 工具来自被注册的 MCP 服务器）。

## 2 配置文本解析与端点自动探测

### 2.1 配置文本解析

- 唯一服务器名 `SERVER_NAME = 'open-design'`（`src/shared/server.ts`）：同时是 `servers` 下的条目键、管理器注册 name 与工具前缀 `mcp__open-design__` 的来源。
- `ParsedServer` 形状：`name`、`command`、`args`、`env`、可选 `cwd`，以及派生展示字段 `scriptPath`（`args[0]`）与 `dataDir`（`env.OD_DATA_DIR`）；派生字段不参与注册。
- `parsePastedConfig`（`src/shared/paste.ts`）判定次序固定 `type` → `command` → `args` → `env` → `cwd`，取第一个错误；`type` 缺省即 `stdio`，出现时只允许 `stdio`；`command` 须非空字符串；`args` 须为字符串数组；`env` 须为
  `Record<string, string>`；`cwd` 可选且须为字符串。失败四类闭集：`invalid-json`、`missing-servers`、`missing-entry`、`invalid-field`（`field` 用点路径，如 `servers.open-design.args`）。
- 只识别 `servers.open-design`，其余条目进 `ignored`，不注册、不报错；`formatPastedConfig` 是逆函数，只序列化 `name` / `command` / `args` / `env` 与可选 `cwd`，不写 `type` 与派生字段，故解析 → 格式化在五键上恒等。
- 解析结果不落盘、不缓存：`rawConfig` 只存原文，`getResolved()` 每次现读 volatile 字段并重解析。

### 2.2 端点自动探测

- `detectServer`（`src/host/behaviors/autodetect.ts`）经注入的 `readJson` / `readDir` / `statKind` 读文件系统，不直接调 `fs`；`DetectInput` 含 `homeDir`、`tmpDirs`（顺序即候选优先级）、可选 `uid`。
- 安装信息查找路径：`<homeDir>/Library/Application Support/Open Design/launcher/channels/<channel>/namespaces/<namespace>/install.json`；目录项按字典序取第一个可用者；`install.json` 只校验 `channel` / `namespace` / `launchPath`
  三个非空字符串字段，`schemaVersion` / `updatedAt` 不参与判定。
- 失败四类：`no-install`（候选路径全无 install.json）、`unreadable-install`（存在但读不了或字段不合法，detail 列路径与原因）、`endpoint-missing`（候选路径均不存在）、`endpoint-not-socket`（候选路径存在但都不是套接字）；后两类带 `candidates` 绝对路径清单。
- 端点复算：stamp 字段序固定 `channel` → `namespace` → `source` → `mode` → `app`，逐行 `key=value` 以换行拼成 stampKey；`digest = sha256(<uid> + 换行 + stampKey)` 的十六进制前 32 位；`source=packaged`、`mode=runtime`、`app=daemon`；
  候选路径为 `<tmpDir>/od-sidecar-<uid>/<digest>.sock`，`tmpDirs` 顺序 `[$TMPDIR, /tmp]`，去重后逐个 `stat`，只采用首个 `socket`，其余候选的结论记入 `notes`。
- 成功结果拼出可填进编辑区草稿的条目：`command = <launchPath>/Contents/MacOS/Open Design`，`args = [<launchPath>/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs, 'mcp']`，
  `env = { OD_DATA_DIR: <homeDir>/Library/Application Support/Open Design/namespaces/<namespace>/data, OD_SIDECAR_CLIENT_ENDPOINT: <endpoint>, ELECTRON_RUN_AS_NODE: '1' }`；结果只交给草稿 / 探测取值，不自动保存，也不写配置。
- 上游契约的失效表、版本区间与共存结论见 [docs/limits/open-design-mcp.md](../../limits/open-design-mcp.md)。

## 3 注册、状态折叠与连接测试

### 3.1 装配与注册

- 组合根 `src/host/index.ts`：`inject = ['webServer']`；导出设置表单 schema `Config` 的包根再导出；根代理 `src/index.ts` 只做 `export * from './host/index.ts'`；不声明 `tools`（插件不注册模型工具，MCP 工具由 `mcpManager` 挂载）。`apply()` 先
  `assemblePlugin(ctx, config)` 取读数面，再在 `ctx.effect` 内注册三条路由，卸载时逐个调用 disposer。
- 配置 schema `src/host/behaviors/config.ts`：`z.object({ enabled: z.boolean().default(CONFIG_DEFAULTS.enabled).volatile(), rawConfig: z.string().default(CONFIG_DEFAULTS.rawConfig).volatile() })`；默认值取自
  `src/shared/config.ts` 的 `CONFIG_FIELDS` / `CONFIG_DEFAULTS`。`cordis.patch.yml` 的 `insert.config` 只声明默认值，与 schema 保持 lockstep；本插件不往 profile 写 MCP 条目。
- `assemblePlugin`（`src/host/behaviors/assembly.ts`）：两个 volatile 字段经 `get()` 现取（`.volatile()` 写入只派发事件、不重跑 `apply`）；首轮 `sync()` 与清理收拢在 `ctx.effect` 内，并监听 `loader/volatile-update` 重放 `sync()`。
- `sync()` 只在 `enabled` 为真、`rawConfig` 去空白后非空且解析成功三条同时成立时调用 `mountServer`；否则落掉旧注册并清空 `mountError`。注册失败时登记 `mountError`，管理器视图无条目时状态面仍能判失败。
- `mountServer`（`src/host/behaviors/registration.ts`）：模块级 `active` 是唯一活动注册；注册前先注销上一次注册；调用 `mcpManager.register('open-design', entry)`，entry 恰为五键
  `{ transport: 'stdio', command, args, env, cwd: cwd ?? '' }`；返回幂等 disposer；管理器缺席、同名冲突、旧 disposer 抛错都收在返回的判别联合里不抛出；每次挂载恰一条日志，不含任何 `env` 取值。
- `disposeRegistration` 吞掉 disposer 抛错并记 warning；`getViews()` 从 `ctx.get('mcpManager').list()` 找到 `name === 'open-design'` 的条目并摊平，`toolCount` 只在 `connected` 支存在，`reason` 取 `lastError`。

### 3.2 状态折叠

`readStatus(readers)`（`src/host/behaviors/status.ts`）把读数折成 `StatusView = { enabled, hasConfig, state, command? }`；`command` 只在 `enabled && parsed.ok` 时给出。折叠次序固定：

1. `mountError` 非空 → `failed`（优先于无条目）；
2. `parsed === null`（无配置或原文为空）→ `idle`；
3. `!enabled` → `idle`（`hasConfig` 区分从未配置与已配置但停用）；
4. 解析失败 → `unparsed`（带 `ParseFailure`）；
5. 管理器无 `open-design` 条目或条目处于 `connecting` → `connecting`；
6. `connected` → `connected`（`toolCount` 缺失按 0 兜底）；
7. 其余 → `failed`（`reason` 缺失留空串，兜底文案由界面按 state 取）。

客户端 `statusToneOf` / `statusTierOf`（`src/client/components/settings/card-model.ts`）把五态映射为内部色调名再归并为四档：`idle`（无配置）/ `off`（已配置但停用）/ `connecting` → 灰，`unparsed` → 黄，`connected` → 绿，`failed` → 红。

### 3.3 连接测试

- `runProbe`（`src/host/behaviors/probe.ts`）：默认预算 `DEFAULT_PROBE_TIMEOUT_MS = 15_000`，清理宽限 1_000 ms；默认探测取宿主服务 `ctx.get('mcpClientHost')` 并调 `host.probe(config, options)`（服务缺席即抛 `mcpClientHost service is unavailable`，由 `runProbe` 转成 `connect` 阶段的结构化失败；`deps.probeServer` 仍是单测注入点）。构造 `McpClientConfig`
  时显式列全必填项（`transport:'stdio'`、`serverName`、`command`、`args`、`env`、`cwd`、`toolCallTimeoutMs: timeoutMs`、`closeTimeoutMs: 1_000`、`expandTemplates: true`、`failOnStartupError: false`、`toolLoading: 'eager'`、`catalogDescriptionMaxLength: 160`）。
- 超时由包装层判定：abort 定时器落在预算端点上；硬上限 `timeoutMs + 1_000` ms 先到则回 `connect` 阶段、`timedOut: true` 的超时失败；上游返回失败时 `timedOut` 在 abort 已触发或 `durationMs >= timeoutMs` 时为真；`stage` 只有 `connect` / `list` 两值。
- 成功支 `ProbeOutcome`：`{ ok: true, toolCount, toolNames, endpoint, durationMs }`，`toolCount = toolNames.length`，`endpoint` 取 `env.OD_SIDECAR_CLIENT_ENDPOINT`（非空时）否则 `command`；失败支
  `{ ok: false, stage, timedOut, message }`。探测不触碰已注册连接，无论成败都清理临时进程；一次探测恰一条日志，不含 `env` 取值与 `message`。

## 4 配置页注册与内部字段面

- 配置页注册走 shared 的 `registerBundleConfigPage`（跨包槽契约见 [配置页整包配置槽契约](../配置页整包配置槽契约.md)）：槽 key 逐字取包名 `@heavenzhen999/dsh-open-design-mcp`，locale 命名空间 `NS = 'heavenzhen999-dsh-open-design-mcp'`（与
  `cordis.patch.yml` 条目 id 逐字一致），`fields: FIELDS`，注册项不带 `order`；卡与保存前准备分别由 `makeCard(gate)` 与 `prepareSaveOf(api, gate)` 提供。
- client 入口 `src/client/index.ts`：`inject = ['locale', 'slots', 'configForms']`；经 `ctx.effect` 注册字典（`registerPluginLocale(ctx.locale, NS, { zh, en })`）与配置页；模块 id 由 tsdown banner 以包名注册。
- 字段面 `src/client/components/settings/fields.ts`：`FIELDS = [RAW_CONFIG_FIELD, ENABLED_FIELD]`。`rawConfig` 只供宿主保存解析与写入，不进渲染树、不计配置项、不带展示文案键；`enabled` 的文案键按 `KEY` 索引，漂移在编译期报错。
  `enabledFieldSpecFor(pluginRowEnabled, draft)` 在插件行关闭且草稿偏离默认值时叠加 `disabledReasonKey` 走字段行不可用态（宿主按包槽目前不下发插件行启用态，生产路径按行开渲染）。
- 保存前准备 `prepareSaveOf`：每次保存先清 gate，调 `postDetect()`；读取失败则置 `SaveFailure`（`detect` 四支或 `transport`）并返回 `{ proceed: false }` 跳过宿主保存；成功则清 gate 并返回
  `{ proceed: true, edits: { rawConfig: formatPastedConfig(outcome.server) } }`。
- 保存读取失败容器 `createSaveGate`（`src/client/components/settings/save-gate.ts`）：订阅式小状态容器；卡订阅后在描述行显示失败句；下一次保存 / 测试开始、保存成功或重新进入页面时清除；不持久化、不写配置。
- 连接视图 `openDesignConnectionViewOf`（`src/client/components/settings/connection-view.ts`）：取句优先级固定为 测试进行中 > 保存读取失败 > 测试读取失败 > 测试错误（`probeError`）> 最近测试结果 > 状态读数档位句；同一时刻只给一条描述句与一个档位；测试中按钮取
  `buttonTesting` 且禁用，
  其余只含动作词。
- 卡片 `src/client/components/settings/settings-card.tsx`：两段（参数段只有启用字段，验证段只有连接测试 `ActionRow` `split` 形态）；草稿唯一来源是宿主字段面 `state.field(field).text`，卡不存副本、不写盘；挂载时与保存落定（`saving` 由真转假）后重拉
  `GET /status`。
- REST 通道 `src/client/components/settings/card-api.ts`：三条超时上限 `STATUS_TIMEOUT_MS = 5_000`、`DETECT_TIMEOUT_MS = 10_000`、`TEST_TIMEOUT_MS = 20_000`；每次调用延迟取 `globalThis.fetch`；非 2xx 与响应体非 JSON 抛错
  `POST /test` 的
  `400 draft-invalid` 落成带字典键的 `CardApiError`；卡状态容器 `createCardStore` 的 `runTest()` 先 `postDetect()`，成功则以最新配置格式化体 `postTest(body)`，读取失败不发测试；测试传输失败落成 `connect` 阶段的 `ProbeOutcome`。
- 字典 `src/client/i18n/index.ts`：`KEY` 为键字面量真源，`zh` 与 `en` 两侧用 `satisfies Record<OpenDesignMcpKey, string>` 做编译期锁；`NS` 与 profile 条目 id 逐字一致。

## 5 源码与测试布局

- 入口与装配：`packages/dsh-open-design-mcp/src/host/index.ts`（组合根、三条路由挂载）、`src/host/behaviors/assembly.ts`（配置 → 注册 → 读数面）；根代理 `src/index.ts` 只做 `export * from './host/index.ts'`。
- 配置：`src/shared/config.ts`（字段表、默认值与值面类型）、`src/host/behaviors/config.ts`（设置表单 schema）。
- 解析与探测：`src/shared/paste.ts`（粘贴解析/格式化）、`src/shared/server.ts`（数据形状与状态类型）、`src/host/behaviors/autodetect.ts`（安装信息与 sidecar 端点复算）。
- 注册、状态与探测：`src/host/behaviors/registration.ts`、`src/host/behaviors/status.ts`、`src/host/behaviors/probe.ts`。
- 路由：`src/host/routes/index.ts`、`src/host/routes/status.ts`、`src/host/routes/test.ts`、`src/host/routes/detect.ts`、`src/host/routes/route-face.ts`；路径常量与跨半区依赖面在 `src/shared/routes.ts`。
- 配置页：`src/client/index.ts`、`src/client/i18n/index.ts`、`src/client/components/settings/fields.ts`、`src/client/components/settings/register.ts`、`src/client/components/settings/save-gate.ts`
  `src/client/components/settings/card-api.ts`、
  `src/client/components/settings/card-model.ts`、`src/client/components/settings/connection-view.ts`、`src/client/components/settings/settings-card.tsx` 与同名 `.module.css`。
- 测试基座：`packages/dsh-open-design-mcp/vitest.config.ts` 经 `packages/dsh-plugin-shared/vitest-base.ts` 的 `createPluginVitestConfig` 派生，`stubs: ['ui-primitives', 'dsh-host-webserver']`；
  默认 `environment: 'node'`，浏览器半区 spec 用文件头 `@vitest-environment jsdom` 切换；两条替身在 `tests/stubs/ui-primitives.ts` 与 `tests/stubs/dsh-host-webserver.ts`。
- 测试目录：`tests/host/behaviors/`（assembly / autodetect / config / cross-component / probe / registration / status）、`tests/client/`（client-index、i18n、settings 各 spec）、`tests/host/routes/index.spec.ts`、
  `tests/shared/`（contracts / paste）、`tests/locale-meta.spec.ts`。
