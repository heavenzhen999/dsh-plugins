# 调研与设计决策

## 概要
- **功能**：`20261116-open-design-mcp`
- **调研范围**：复杂集成（新插件 + 既有 MCP 管理器 + 外部 MCP server + 客户端只有卡片形态）
- **关键发现**：
  - DSH 侧注册外部 MCP server 有官方动态入口 `ctx.mcpManager.register(name, entry)`，返回幂等 disposer，无需重启 DSH；`configEditor` 只能改已有行，写不出 `insert:` 新行。
  - `mcp-manager.list()` / `watch()` 能给出 `state`、`reason` 与 `toolCount`，`mcp-client` 已导出 `probeServer`，状态呈现与连接测试都不需要自造。
  - Open Design 的 stdio 启动参数可离线复算：`command`/`args`/`OD_DATA_DIR` 来自 `install.json`，`OD_SIDECAR_CLIENT_ENDPOINT` 是五元 stamp 的 sha256 截断；只填这几项实测可达 22 个工具。
  - 本仓客户端没有「独立页面」能力，长文本承载只有「设置卡内展开区」与「卡内宿主 Modal」两条落法。

## 调研日志

### MCP 注册路径
- **背景**：用户要求「插件注册 MCP 并自带配置页」。
- **参考来源**：DSH `packages/mcp/mcp-client/src/{index,connection,tools}.ts`、`packages/mcp/mcp-manager/src/index.ts`、`packages/boot/config-editor/src/index.ts`。
- **发现**：三条路径——A `mcpManager.register`（幂等 disposer、entry 扁平、`failOnStartupError` 固定 false）；B 自挂 `ctx.plugin(McpClient, cfg)`（全字段）；C 写 profile patch 的 `insert:` 行（跨重启，但要改用户文件）。`configEditor.edit` 找不到「插入新行」的落点。
- **影响**：选 A；插件自身持久化粘贴原文，`apply` 时重放注册，从而在插件层面获得「重启后仍在」。

### Open Design 侧契约与可离线复算的连接端点
- **背景**：用户每次启动 Open Design 后连接端点都会变，希望免粘贴。
- **参考来源**：`/Applications/Open Design.app/.../prebundled/daemon/daemon-cli.mjs` 及其 chunk、`@open-design/sidecar/dist/index.mjs`（stamp 公式）、`launcher/channels/*/namespaces/*/install.json`。
- **发现**：`mcp` 子命令的 daemon 解析链只认 `--daemon-url` / `OD_DAEMON_URL` → `OD_MCP_DISCOVERY`（managed）→ `OD_SIDECAR_CLIENT_ENDPOINT`，**不会自己扫目录**；sock 名 = 五元 stamp（channel、namespace、source、mode、app）按「uid + 换行 + 逐行 key=value」拼出的 sha256 前 32 位，实测三个 sock 全部复算命中；mtime 不可用（daemon 反而最早）。仅给 `OD_DATA_DIR` + `ELECTRON_RUN_AS_NODE` 会报 `daemon could not be discovered`；补齐端点后 22 个工具。`OD_MCP_DISCOVERY` / `BOOTSTRAP_*` 只在自启时有意义，且「填了 bootstrap 却没可用端点」会直接抛错。
- **影响**：自动填充只覆盖 4 类键（命令、脚本路径、数据目录、端点），端点用复算 + `stat` 校验；`OD_MCP_DISCOVERY` 与 bootstrap 默认不写。

### 客户端承载形态
- **背景**：用户要「设置卡 + 独立配置页」。
- **参考来源**：`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`、`docs/standards/1-client-注册与槽位.md`、`docs/standards/2-client-设置卡与面板形态.md`、`dsh-figma-mcp/src/client/components/settings/*`、`dsh-git-worktree` 的 Modal 用法。
- **发现**：客户端的官方槽位只有设置项卡、会话头、会话视图、会话消息、侧边栏页脚、工作区行菜单等；没有「插件独立页面」槽位，自建 `text/html` 路由与 `R-2-CL-SURFACE-1` 冲突且本仓零先例。设置卡体无高度/溢出限制，可容纳大 textarea。
- **影响**：形态定为「卡内展开区」——折叠态承担入口与状态，展开态承担配置与测试；Modal 方案需先补标准条款，不采用。

### 状态可观测性
- **背景**：需求要求入口显示「是否注册、连接是否可用」。
- **参考来源**：`mcp-manager/src/index.ts`（`list` :269、`watch` :313、`register` :288、状态事件 :563）、`mcp-client` 的 `connectionStatusOf` 与 `probeServer`。
- **发现**：`register` 只给 disposer；`list()` 返回 `McpManagedServerView[]`，`connected` 态带 `toolCount`；状态变化派发 `mcp-manager/status(name, status)`；启动失败以 `failed{gave-up|reconnect-disabled}` / `reconnecting` 体现；刚注册后的 `connecting` 无法区分「未挂载」与「首次连接中」。
- **影响**：插件状态面按 `list()` 同步快照聚合，由状态路由拉取；不做推送通道。刚注册窗口以「连接中」呈现，不假装成功。

### 既有设置卡先例
- **背景**：避免自造交互形态。
- **参考来源**：`dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`、`src/routes/status.ts`、`src/routes/test.ts`、`src/behaviors/probe.ts`。
- **发现**：既有卡提供「状态五态文案 + 测试按钮 + 结果三态」的完整链路；`routes/test` 只做围栏与超时，真正的探测在 `behaviors/probe` 里，失败一律 200 + `ok:false`。
- **影响**：本设计沿用同一分工：路由只做围栏/校验/超时，探测逻辑在 `behaviors/probe.ts`。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
|--------|-------------|-----------|---------------------|-------|
| A 借 MCP 管理器注册 | 插件在 `apply` 里调 `mcpManager.register` | 官方校验与状态推送、不重启、幂等 disposer | entry 扁平，拿不到 `failOnStartupError`；依赖管理器已挂载 | 选定 |
| B 自挂 mcp-client 子 fiber | `ctx.plugin(McpClient, cfg)` | 全字段可控 | 自管唯一性与状态，无管理器级推送 | 仅当需要启动即失败时才有价值 |
| C 写 profile patch | 追加 `insert:` 行 | 跨进程持久 | 改用户文件、保注释、回滚自负 | 与「插件自带配置页」职责冲突 |

## 设计决策

### 决策：注册走 A，插件负责重放
- **背景**：需要「保存即生效、重启后仍在」，且不得改用户 profile 文件。
- **考虑过的备选**：A `mcpManager.register`；B 自挂子 fiber；C 写 patch。
- **选定的做法**：粘贴原文与启用开关存进插件自身 config；`apply` 时解析并注册，卸载时调用 disposer 注销。
- **理由**：注册表本来就是管理器的职责；插件只提供「配置 → 条目」的翻译与生命周期。
- **取舍**：两个配置字段都是 `.volatile()`，写入不重挂插件、`apply` 不重跑，生效靠订阅 `loader/volatile-update` 重放注册；注册表内的条目随插件存在；`failOnStartupError` 不可用，启动失败只能以状态呈现。
- **后续事项**：验证同名冲突、验证插件重启后旧注册已释放。

### 决策：粘贴框只接受 `servers.open-design` 一种形态
- **背景**：用户明确只认 Open Design 给出的那段 JSON。
- **考虑过的备选**：兼容 `mcpServers`、兼容裸 config。
- **选定的做法**：只解析 `{servers:{open-design:{type,command,args,env,cwd?}}}`；`args` 必须为字符串数组，`env` 必须为字符串映射。
- **理由**：归一化分支越多，错误提示越难写准；用户只贴一种。
- **取舍**：日后要贴别家格式需扩解析器（接口留为纯函数，扩展成本低）。
- **后续事项**：多条目、缺字段、`args` 类型错误三类错误文案要可操作。

### 决策：自动填充只填 4 类键，且必须经用户确认
- **背景**：免去手工改 socket 路径，但依赖未公开契约。
- **考虑过的备选**：调 `GET /api/mcp/install-info`（端口动态，不可靠）；扫目录按 mtime（实测不可用）；stamp 复算。
- **选定的做法**：读 `install.json` 取 channel/namespace/launchPath，拼命令与数据目录，用 stamp 公式复算 daemon runtime sock，`stat` 确认为 socket 后作为候选填入编辑区；不自动提交。
- **理由**：唯一不依赖动态端口的路径，且实测命中。
- **取舍**：公式随 Open Design 版本可能失效——失效时退回手工粘贴，错误必须可读。
- **后续事项**：`$TMPDIR` 前缀与 `/tmp` 回退两处都探；非 socket 不采用。

### 决策：配置区落在设置卡展开态
- **背景**：用户原选「独立配置页」，但客户端无独立页面能力。
- **考虑过的备选**：卡内展开区；卡内宿主 Modal；自建页面路由。
- **选定的做法**：折叠态显示状态与主操作，展开态承载大文本编辑、自动填充与测试结果。
- **理由**：与既有标准零冲突，figma-mcp 卡已有展开与测试先例；Modal 需先补标准条款。
- **取舍**：配置区受设置页列宽限制（未实测项已登记）；同一张卡承担两个态，状态文案要覆盖五态。
- **后续事项**：设计台两屏（折叠/展开）先出稿；实现后核对长文本与结果区的溢出。

## 风险与缓解
- 同名注册冲突（用户 profile 里已有 `open-design` 条目）——捕获错误原文并原样展示，提示先停用既有条目。
- 刚注册后的 `connecting` 与真实失败难区分——状态面标注「连接中」，并按 `reason` 显示失败类别；提供测试按钮作为确定性判据。
- Open Design 未运行——端点复算结果 `stat` 失败，自动填充返回可读原因，主路径仍可手工粘贴。
- 大文本粘贴触发插件重启导致编辑区抖动——先保存再注册，客户端在提交后重新拉取状态。

## 参考资料
- 本仓 `docs/standards/2-common-插件包骨架.md`、`1-client-注册与槽位.md`、`2-client-设置卡与面板形态.md`
- DSH `packages/mcp/mcp-manager/src/index.ts`、`packages/mcp/mcp-client/src/index.ts`
- DSH `packages/preset/agent-preset/skills/dsh-doc/references/mcp-bundle.md`
- Open Design `prebundled/daemon/daemon-cli.mjs` 与 `@open-design/sidecar` 的 stamp 解析
