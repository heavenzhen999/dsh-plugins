---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/e2e-smoke.md
---

## 变更摘要

- 端到端冒烟完成，结论 **`PASS`**：本机 Open Design 0.27.1 正在运行，本包 `detectServer` 复算出真实条目（五键模板），本包 `runProbe(ctx, server, 15000)` 以桩 ctx 对真实 daemon sock 完成一次真实握手并列出工具——`toolCount=22`、`durationMs=517`（墙钟 525 ms）、端点 `$TMPDIR/od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock`。
- **未改用户环境**：无 `dsh plugin add`、无 `~/.dsh` / `~/.dsh-plugins-workspace` 写入、未起停 Open Design、未改 profile。工具前缀 `mcp__open-design__` 在本票**未运行期验证**（不注册就拿不到前缀），已如实标注并给出源码级推导（`@deepseek-ai/dsh-mcp-client` `src/tools.ts:92` + 本包 `SERVER_NAME='open-design'`），运行期观察留人工并附可照做命令（未执行）。
- 0 处源码改动；新增交付物 `task-back/e2e-smoke.md`、`task-back/logs/impl-4.3-*.log`（构建 / 环境探测 / 冒烟）与冒烟脚本 `task-back/logs/impl-4.3-smoke.mjs`。

## 证据明细

> 落盘口径：`task-back/logs/` 被本仓 `.git/info/exclude:11` 的 `logs/` 规则排除（与 3.x 各票同口径），故 `git status` 只见两份 md；日志与脚本在磁盘上（`impl-4.3-build.log` / `impl-4.3-probe-env.log` / `impl-4.3-smoke.log` / `impl-4.3-smoke.mjs`）。

### 1. 构建（全仓，确认产物可装）

- 命令：`pnpm -r build > task-back/logs/impl-4.3-build.log 2>&1; echo RC=$?` → **RC=0**（9 包全部 `Build complete`，末行 `Done`，254 行日志）。

### 2. 只读条件探测（`task-back/logs/impl-4.3-probe-env.log`）

- 进程：`pgrep -fl "Open Design"` 命中 PID 47832 主进程与三个 sidecar supervisor（`app=desktop` / `app=daemon` / `app=web`），crashpad 注解 `_version=0.27.1`。
- sock 复算（`api-findings.md` 第五项公式，`principal=501`）：`daemon` → `2c8aed90…ace5d3.sock`、`desktop` → `304bfdb5…71caf9e.sock`、`web` → `00c6a953…f106b3.sock`，三者 `stat` 全部 `socket`；`/tmp/od-sidecar-501/` 不存在（回退候选记 `missing`）。
- 一处新事实（登记进 `e2e-smoke.md`）：`GET /api/mcp/install-info` 经 daemon **sock 不是 HTTP**（`Parse Error: Expected HTTP/, RTSP/ or ICE/`），该端点只在 TCP `--daemon-url` 形态可读；本票按安装信息 + 公式复算拼条目，与插件自动填充口径一致。

### 3. 回环验证（`task-back/logs/impl-4.3-smoke.log`，RC=0）

- 路径：`detectServer`（真机 `homeDir`/`$TMPDIR`/`/tmp` + 真实 fs，产出 `command=/Applications/Open Design.app/Contents/MacOS/Open Design`、`args=[…/daemon-cli.mjs, "mcp"]`、`env={OD_DATA_DIR, OD_SIDECAR_CLIENT_ENDPOINT, ELECTRON_RUN_AS_NODE=1}`）→ `runProbe({} as ctx, server, 15000, { probeServer, log })`。
- 结果：`{"ok": true, "toolCount": 22, "durationMs": 517}`，`endpoint=…/2c8aed90…ace5d3.sock`，探测日志 `open-design probe: ok toolCount=22 durationMs=517`；22 个原始工具名逐个记录（`collect_brief` … `list_agents`）。
- 失败一步与处置（未掩盖）：首次 RC=3，`stage=connect`，`Cannot find package '@deepseek-ai/dsh-scope'` —— 上游 `dsh-mcp-client` 的必填 peer 由宿主提供，本 worktree 的 pnpm 树内不存在。处置：按宿主解析口径 `createRequire('~/.dsh-plugins-workspace/profiles/web/package.json').resolve('@deepseek-ai/dsh-mcp-client')` 取得正在运行的 DSH 所用同一份实现（`deepseek-harness/packages/mcp/mcp-client/lib/index.js`，`0.2.2-rc.2`）并注入 `deps.probeServer`；握手与 `tools/list` 仍由官方 `probeServer` 完成，`runProbe` 包装全程参与。

### 4. 对照需求（原始章节号）

- 需求 4 验收 1：`ProbeOutcome` 的 `ok` / `toolCount` / `toolNames` / `endpoint` / `durationMs` 全部由真实进程实测支撑 → 满足。
- 需求 3 验收 1：前缀一项本票未覆盖运行期观察（注册必写 profile，越界），已标「未验证，需 DSH 侧注册」并附静态来源；注册链路单测归 4.1。

### 5. 边界自检

- 未跑 `pnpm check:all`（按派发要求留给父控制器）；未 `git commit`；未改 `tasks.md`；改动文件全部落在 `task-back/` 下。
