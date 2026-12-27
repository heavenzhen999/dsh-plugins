# 任务 4.3 端到端冒烟：真实连一次 Open Design

- 执行日：2026-11-18
- 工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-f24aa968`
- 边界遵守：**未改用户 DSH 环境**——未 `dsh plugin add`、未写 `~/.dsh` / `~/.dsh-plugins-workspace`、未起停 Open Design 进程、未改任何 profile 文件。全部动作为只读探测 + 一次由本包代码发起的临时 MCP 会话。
- 日志：`task-back/logs/impl-4.3-build.log`、`impl-4.3-probe-env.log`、`impl-4.3-compat.log`、`impl-4.3-smoke.log`、脚本 `impl-4.3-smoke.mjs`

## 结论

**`PASS`** —— 条件齐备：本机 Open Design（0.27.1）正在运行，`/api/mcp/install-info` 五键模板可拼出可用条目，侧车 sock 经公式复算 `stat` 为 socket；本包 `detectServer` 复算出条目后，由本包 `runProbe(ctx, server, 15000)` 以桩 ctx 对真实 daemon **完成了一次真实握手并列出工具**。

本次实测值（与该次输出逐字一致）：

| 项 | 值 |
|---|---|
| 工具数 `toolCount` | `22` |
| 耗时 `durationMs` | `517`（进程内墙钟 525 ms） |
| 端点 `endpoint` | `/var/folders/ln/3382_8hj6bb_fkj3p4fxrwh40000gn/T/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock`（daemon 侧车 sock） |
| 探测日志行 | `open-design probe: ok toolCount=22 durationMs=517` |

工具前缀：**未验证，需 DSH 侧注册**。本票不经 DSH 注册（注册即写 profile，越界），`probeServer` 返回的是服务器原始工具名（无前缀）。前缀的静态来源已核对：`@deepseek-ai/dsh-mcp-client` 的 `src/tools.ts:92` 拼 `mcp__${serverName}__${rawName}`，本包 `SERVER_NAME = 'open-design'`（`src/shared/server.ts:18`），故注册后应为 `mcp__open-design__`——这是源码级推导，**不是**本票的运行期观察。本次 `PASS` 的覆盖范围，以及「装不进本机 profile」的确切原因，见第四节。

## 一、前置：构建

```
pnpm -r build > task-back/logs/impl-4.3-build.log 2>&1; echo RC=$?   # RC=0（全仓 9 包构建通过）
```

## 二、条件探测（全只读）

### 1. Open Design 是否在运行 —— 在运行

`pgrep -fl "Open Design"`（日志 `impl-4.3-probe-env.log` 第 1 段）：PID 47831 / 47832 / 47850 / 47851 / 47929 等，含三个 sidecar supervisor 进程，stamp 参数分别为 `app=desktop` / `app=daemon` / `app=web`，crashpad 注解 `_version=0.27.1`。

### 2. sock 复算 —— 三组全部命中，均为 socket

按 `task-back/api-findings.md` 第五项公式（`sha256(uid + "\n" + 五元 stamp 逐行 key=value).slice(0,32)`，`principal = String(process.getuid())`）在 node 内复算，并 `stat` 判定：

| app | 路径 | stat 结论 |
|---|---|---|
| `daemon` | `$TMPDIR/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock` | `socket` |
| `desktop` | `$TMPDIR/od-sidecar-501/304bfdb593b9b77370067ea7e71caf9e.sock` | `socket` |
| `web` | `$TMPDIR/od-sidecar-501/00c6a953b276221b575e916a76f106b3.sock` | `socket` |

`$TMPDIR=/var/folders/ln/3382_8hj6bb_fkj3p4fxrwh40000gn/T/`；`/tmp/od-sidecar-501/` 不存在（回退候选按 `missing` 记录）。与 `api-findings.md` 第五项记录的三组 digest 逐字相同。

### 3. 五键模板是否可拼出可用条目 —— 可，且由本包真实实现拼出

不走手抄：冒烟脚本直接调用本包的 `detectServer`（任务 4.1 的自动填充实现，`src/behaviors/autodetect.ts`，`homeDir` / `tmpDirs` / 三个 fs 能力按真机注入）。输出（`impl-4.3-smoke.log`）：

```json
{
  "ok": true,
  "server": {
    "name": "open-design",
    "command": "/Applications/Open Design.app/Contents/MacOS/Open Design",
    "args": [
      "/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs",
      "mcp"
    ],
    "env": {
      "OD_DATA_DIR": "~/Library/Application Support/Open Design/namespaces/release-stable/data",
      "OD_SIDECAR_CLIENT_ENDPOINT": "/var/folders/ln/3382_8hj6bb_fkj3p4fxrwh40000gn/T/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock",
      "ELECTRON_RUN_AS_NODE": "1"
    },
    "scriptPath": "/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs",
    "dataDir": "~/Library/Application Support/Open Design/namespaces/release-stable/data"
  },
  "endpoint": "/var/folders/ln/3382_8hj6bb_fkj3p4fxrwh40000gn/T/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock",
  "notes": [
    "install: ~/Library/Application Support/Open Design/launcher/channels/stable/namespaces/release-stable/install.json",
    "adopted: /var/folders/ln/3382_8hj6bb_fkj3p4fxrwh40000gn/T/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock",
    "missing: /tmp/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock"
  ]
}
```

与 `api-findings.md` 第七项的五键模板（`command` = Electron 二进制、`args` = `[daemon-cli.mjs, "mcp"]`、`env.OD_DATA_DIR`、`env.OD_SIDECAR_CLIENT_ENDPOINT`、`ELECTRON_RUN_AS_NODE=1`）逐项一致；`args` 取 sidecar 分支（无 `--daemon-url`），与 `OD_SIDECAR_CLIENT_ENDPOINT` 存在相符。

补充一条探测记录：`GET /api/mcp/install-info` 走 **daemon sock 不是 HTTP**（`Error: Parse Error: Expected HTTP/, RTSP/ or ICE/`），该端点只在 TCP 的 `--daemon-url` 形态下可读；本票因此不经该端点取配置，改由上述安装信息 + 公式复算拼条目（这恰是插件自动填充的口径，无需 endpoint）。

## 三、回环验证：真实握手 + 列工具

```
node .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-4.3-smoke.mjs \
  > task-back/logs/impl-4.3-smoke.log 2>&1; echo RC=$?    # RC=0
```

脚本做的事：`detectServer`（真机 fs）→ `runProbe({} as ctx, server, 15000, { probeServer, log })`。首次运行失败，原因与处置记录如下（不掩盖）：

- 首次 RC=3，`stage=connect`，`message` = `Cannot find package '@deepseek-ai/dsh-scope' imported from .../node_modules/.pnpm/@deepseek-ai+dsh-mcp-client@0.2.2-rc.4.../lib/index.js`。
- 原因：`@deepseek-ai/dsh-mcp-client` 的必填 peer（`dsh-scope` / `dsh-tools` / `dsh-subprocess` / `dsh-timeout` / `dsh-llm` / `dsh-attachment`）由宿主提供，本 worktree 的 pnpm 树里没有（`node_modules/.pnpm` 内 `dsh-scope` 命中数为 0）。
- 处置：改为按**宿主的解析口径**加载上游——`createRequire('~/.dsh-plugins-workspace/profiles/web/package.json').resolve('@deepseek-ai/dsh-mcp-client')`，注入 `deps.probeServer`。取到的是正在运行的 DSH 所用的同一份实现：`~/Workspaces/deepseek-harness/packages/mcp/mcp-client/lib/index.js`，`version=0.2.2-rc.2`。这不是跳过上游——握手与 `tools/list` 仍由官方 `probeServer` 完成，本包的 `runProbe` 包装（配置拼装、超时、清理、结果规范化）全程参与。

第二次运行结果（`impl-4.3-smoke.log` 全文）：

```json
{
  "ok": true,
  "toolCount": 22,
  "toolNames": [
    "collect_brief", "confirm_brief", "list_projects", "get_active_context", "get_artifact",
    "get_project", "get_file", "search_files", "list_files", "create_artifact", "write_file",
    "delete_file", "delete_project", "create_project", "list_skills", "list_plugins",
    "start_vela_login", "get_vela_login_status", "start_run", "get_run", "cancel_run", "list_agents"
  ],
  "endpoint": "/var/folders/ln/3382_8hj6bb_fkj3p4fxrwh40000gn/T/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock",
  "durationMs": 517
}
wallClockMs=525
probeLog=["open-design probe: ok toolCount=22 durationMs=517"]
RESULT: OK
```

上表 `toolNames` 为同一次输出的 22 项按行展开（原始 JSON 是单行数组，内容与顺序未改）。

## 四、本票结论的适用范围

上面两项实测（握手、工具清单）只覆盖「连接面」，不覆盖「装进宿主」这一段。三件事要连起来读。

**(a) 本次握手由宿主解析的 `@deepseek-ai/dsh-mcp-client@0.2.2-rc.2` 完成，即发生在当前的声明下界上。**
本票实测时本包下界是 `>=0.2.2-rc.4`（票面取 registry `next`），而 worktree 树内的 rc.4 必填 peer（`@deepseek-ai/dsh-scope` 等）由宿主提供、树内不存在，首次运行即 `RC=3`、`stage=connect`（第三节），故改用宿主解析到的 rc.2 完成握手。**2026-11-18 裁决：下界收窄到 `>=0.2.2-rc.2`**——核实结论是三个上游包 rc.2 与 rc.4 的 `lib/` 逐字节相同（`diff -rq` 零差异），包差异仅内部依赖跟版（client 的 `dsh-util-values`、manager 的 `dsh-timeout`），本包用到的 `probeServer` 与六个类型两版一致。下界现为 `>=0.2.2-rc.2`（见 `docs/limits` 与本包 `README`），本次握手的宿主版本即该下界。

**(b) 本票执行时本机「装进 profile」不是没做，是做不成（该阻断已随 (a) 的下界收窄解除）。**
`evaluatePluginCompatibility(本包 manifest)` 以宿主运行时 `0.2.2-rc.2` 实测（日志 `task-back/logs/impl-4.3-compat.log`）：

```json
{
 "name": "@heavenzhen999/dsh-open-design-mcp",
 "version": "0.1.0",
 "runtimeVersion": "0.2.2-rc.2",
 "requirements": {
  "@deepseek-ai/dsh-host-webserver": ">=0.2.2-rc.4 <0.3.0",
  "@deepseek-ai/dsh-mcp-client": ">=0.2.2-rc.4 <0.3.0",
  "@deepseek-ai/dsh-mcp-manager": ">=0.2.2-rc.4 <0.3.0"
 },
 "exempted": false
}
```

判定出处：`app-boot/src/plugin-compatibility.ts:71`（peer 逐个按 `satisfies(runtimeVersion, range)` 比对）、`:99–100`（`exempted` 只认「插件名@版本 + 精确运行时版本」的豁免）。安装路径取到 `issue !== undefined && !issue.exempted` 即记 `incompatiblePlugin`（`plugin-manager/src/operations.ts:524–526`）并抛 `ManagementFailure('incompatible-version')`（`plugin-manager/src/index.ts:570,1087`）；CLI 侧该拒绝的退出码实证见 `apps/cli/tests/plugin-compatibility.expected.e2e.ts:39`（`expect(refused.exitCode).toBe(1)`）。故本机 `dsh plugin add` 必然 exit 1——与 Open Design 是否在运行无关。**本票未实跑 `dsh plugin add`**（跑即写 profile，越界），上面是「直调判定 + 上游拒绝路径 + CLI 断言」三段证据链，退出码非本票亲测。

**(c) 去路与裁决**

执行时并列过三条去路：`dsh plugin allow-version` 授精确豁免（最快，风险自担）、宿主升到 `>=0.2.2-rc.4`（动宿主）、收窄本包下界到宿主实有版本（不动宿主）。**2026-11-18 用户裁决：采第三条**，依据是 (a) 的核实结论——rc.2 与 rc.4 的 API 面零差异，下调不引入未验证行为；落地改动见本包 `package.json`、`README` 与 `docs/limits`。

## 五、对照需求判定

- 需求 4 验收 1（用当前配置实际建连、完成握手、列出工具、得到工具数量与工具名）：本票由 `ProbeOutcome` 的 `ok/toolCount/toolNames/endpoint/durationMs` 逐项满足——真实进程、真实 sock、真实工具列表。
- 需求 3 验收 1（保存后工具以 `mcp__open-design__` 前缀出现在可调用工具列表）：**本票未覆盖运行期观察**，原因是双重的：本票硬约束禁止写 profile（越界），且本票执行时宿主 `0.2.2-rc.2` 与当时的下界 `>=0.2.2-rc.4` 不匹配、`dsh plugin add` 会被兼容性校验拒绝（第四节 (b)）。该阻断已随下界收窄到 `>=0.2.2-rc.2` 解除，但运行期前缀观察仍未做——它需要一次真实 `dsh plugin add`，属人工步骤（第六节）。前缀的静态来源已核对（`tools.ts:92` + `SERVER_NAME='open-design'`），注册链路的单测覆盖归 4.1（`tests/behaviors/registration.spec.ts`）。

## 六、未覆盖项与人工步骤（未执行）

以下步骤需改用户 DSH 环境，**本票不做**；留作人工验证时照做：

```bash
# 1) 构建（已在本票内完成，RC=0）
cd ~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-f24aa968
pnpm -r build

# 2) 装进某个 profile（照 scripts/install-local.mjs 的做法；profile 名取自 GUI 设置页）
dsh plugin --profile web add ./packages/dsh-open-design-mcp
#    注意：当前宿主 0.2.2-rc.2 下此命令会被兼容性校验拒绝（第四节 (b)），须先取 (c) 的任一条去路

# 3) 重启 dsh web（宿主启动时装载插件模块，不重启不生效）
#    GUI home 是 ~/.dsh-plugins-workspace，profile web 已链到本 worktree 的包

# 4) 设置区 → Open Design MCP → 展开 → 自动填充 → 保存 → 触发「连接测试」
#    预期：状态五态走到 connected；连接测试显示 22 个工具（+ 端点如上）；会话工具列表出现 mcp__open-design__collect_brief 等

# 5) 撤回（装完必删，恢复原状）
dsh plugin --profile web remove @heavenzhen999/dsh-open-design-mcp
#    再重启 dsh web
```

撤回口径：第 2 步只新增该 profile 的 bundle 条目与本地链接，第 5 步删条目即可；不涉及 `~/.dsh` 写入。
