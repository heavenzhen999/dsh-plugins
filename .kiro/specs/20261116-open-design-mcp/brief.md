# Brief: 20261116-open-design-mcp

## Problem

用户用 Open Design 桌面应用，它通过 stdio 暴露一组 MCP 工具（`collect_brief`、`list_projects`、`get_artifact` 等 22 个）。要把这些工具接进 DSH，现在只能手工往 profile 的 `cordis.patch.yml` 写一段 `@deepseek-ai/dsh-mcp-client` 的 `insert:` 行；而且 Open Design 每次启动后 `OD_SIDECAR_CLIENT_ENDPOINT` 的 socket 路径都会变，用户每次都要重新拷贝整段 JSON（约 900 字符）并手动改，且没有任何地方能验证「这段配置到底能不能连上」。

痛点三条：① 粘贴成本高、易错；② 粘完不知道连没连上，只能靠试跑一次工具；③ 配置散落在 profile 文件里，与插件无关，出问题无从定位。

## Current State

- DSH 已有 `@deepseek-ai/dsh-mcp-client` 插件（stdio / streamable-http 判别联合 Config，工具名 `mcp__<serverName>__<tool>`），以及 `@deepseek-ai/dsh-mcp-manager`（`servers` 是 `.volatile()` 字典，改它不重启，增量 mount/unmount）。
- `configEditor.edit` 只能改**已存在行**的 config，写不出 `insert:` 新行——所以「注册一个新 MCP」不能靠它。
- 本仓 9 个插件没有任何「连外部 MCP server」的先例；`dsh-figma-mcp` 是反向的（把 Figma 工具导出给 agent），形态可借（设置卡 + `routes/status` + `routes/test` + `behaviors/probe`），语义不同。
- 本仓无 `design/` 目录（设计稿载体自 2026-11-15 起迁到设计台，但本 worktree 尚无落点）。

## Desired Outcome

1. 界面上有一个 Open Design MCP 的入口（设置卡）与一个独立配置页：粘贴 `{"servers":{"open-design":{...}}}` → 解析校验 → 保存 → 自动注册，工具即刻可调用（`mcp__open-design__*`）。
2. 配置页有「测试连接」：真实 spawn 该 stdio server 做 `initialize` + `tools/list`，显示工具数与失败原因（而不是只显示「已保存」）。
3. 有「自动填充」：从 Open Design 的安装清单与 `$TMPDIR` 复算当前 socket，一键填好 command/args/env（不追求全自动，失败可回退手工粘贴）。
4. 设计台产出设置卡 + 配置页两屏设计稿，实现按稿落地。

## Approach

**注册路径 A**：插件自身持久化用户粘贴的 JSON（自己的 config），`apply` 时解析并借 `ctx.mcpManager.register('open-design', entry)` 注册；撤销时调用 disposer。不写 profile patch、不自己挂子 fiber、不重启。

**自动发现 = 预填 4 键**（已验证可离线复算，不依赖动态端口）：
- `command` / `args[0]`：从 `~/Library/Application Support/Open Design/launcher/channels/<channel>/namespaces/<ns>/install.json` 的 `launchPath` 拼绝对路径。
- `OD_SIDECAR_CLIENT_ENDPOINT`：`$TMPDIR/od-sidecar-<uid>/<sha256(uid + "\n" + "channel=..\nnamespace=..\nsource=packaged\nmode=runtime\napp=daemon").slice(0,32)>.sock`；`$TMPDIR` 前缀与 `/tmp` 回退两处都探，且须 `stat` 确认是 socket 才算命中。
- `OD_DATA_DIR`：`~/Library/Application Support/Open Design/namespaces/<ns>/data`。
- `OD_MCP_DISCOVERY` / `OD_MCP_BOOTSTRAP_*` 默认不填（填了 bootstrap 却无可用 endpoint 时启动直接抛错，比不填更糟），留作可选。

**设计台**：`design/<插件短名>/` 两屏（设置卡、配置页），屏名 `<插件名> - <屏名>`，PC/手机 × 深色/浅色四态，先出稿再实现。

## Scope

- **In**：新插件包（骨架、`version.ts`、limits 文档、README 行）；粘贴解析器（只认 `servers.open-design` 一种形态）；自动填充；`mcpManager.register` 注册与撤销；`GET status` / `POST test` 路由与探针；设置卡（经 shared 席位）；独立配置页；zh/en 文案；单测；设计台两屏。
- **Out**：不写 profile patch / 不碰 `cordis.patch.yml`；不做多 server 管理（粘贴框只认单个 `open-design`）；不做 streamable-http transport；不做「Open Design 没开时由 MCP 自己拉起」的 bootstrap 开关启用；不改 DSH 上游包。

## Boundary Candidates

- 配置解析与归一化（纯函数，`shared/`）
- 自动发现与 socket 复算（只读文件系统，`behaviors/`）
- 注册与生命周期（`behaviors/`，持有 disposer）
- 状态与测试（`routes/status`、`routes/test`、`behaviors/probe`）
- 设置卡与配置页（`client/`）
- 设计稿（`design/<短名>/`）

## Out of Boundary

- 通用「MCP 服务器市场 / 多条目管理」——本 spec 只服务 Open Design 一个 server。
- 凭据管理（本插件配置里没有密钥；若将来有，走 `ctx.credentials`，不在本次）。

## Upstream / Downstream

- **Upstream**：`@deepseek-ai/dsh-mcp-client`（Config 与状态机）、`@deepseek-ai/dsh-mcp-manager`（`register` API、volatile `servers`）、shared 的 `loopback.isTrustedRequest` 与设置卡席位。
- **Downstream**：后续若要把「MCP 注册」抽象成通用能力（多 server、通用粘贴格式），从本插件的解析与探针里抽。

## Existing Spec Touchpoints

- **Extends**：无。
- **Adjacent**：`20261026-spec-standard-shared-surface`（设置卡席位 `PLUGINS_SETTINGS_CARD_ORDER` 要加一行，会动 shared 与它的钉值 spec）、`docs/standards/2-client-设置卡与面板形态.md`（卡形态）、`docs/standards/2-common-插件包骨架.md`（包骨架与五面）。

## Constraints

- 本仓标准：五面目录、一动作一文件、`version.ts` 硬编码版本、tsdown/vitest 走 `scripts/lib/*.base.ts` 工厂、测试镜像 `tests/`、zh/en 文案同源、提交前 `pnpm check:all`。
- 包名 `dsh-open-design-mcp`、短名 `open-design-mcp`、`serverName` 用 `open-design`（须匹配 `[A-Za-z0-9_-]{1,32}`）。名字可在 spec 阶段改一次。
- worktree 内首次开工须 `pnpm install --frozen-lockfile`。
- 自动发现依赖 Open Design 未公开契约（stamp 公式、install.json 结构），实现须容错：任何一步读不到就退回手工粘贴，不阻断主路径。

## 已验证事实（供 spec 阶段直接引用）

- 只给 `OD_DATA_DIR` + `ELECTRON_RUN_AS_NODE` → 启动失败：「daemon could not be discovered」。
- 补上正确的 daemon runtime sock → 22 tools；错 sock（desktop / 死 hash）被拒。
- daemon 自身 `GET /api/mcp/install-info` 吐出的 env 与用户手贴的 JSON 逐项一致，但端口动态、无落盘文件，不如离线复算稳。
- `OD_MCP_DISCOVERY.daemon[]` 用于找 daemon，`.desktop[]` 用于判断 GUI 是否在跑以决定是否自启；两数组各含 runtime / headless 两个 mode 的候选。
