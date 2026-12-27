```yaml
STATUS: READY_FOR_REVIEW
TASK: 1.1
RC: 0
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/api-findings.md; .kiro/specs/20261116-open-design-mcp/task-back/logs/*.log
```

## 变更摘要

- 只做核实与落盘，无代码改动（本票非行为类；不适用 Feature Flag Protocol）。
- 八项核实全部「可用」，无 BLOCKED：`probeServer` 导出、`register` 签名与 entry 字段、`list()` 条目形态、同步快照而非 `watch`、stamp 复算、`McpProbeFailure`、五键模板、两侧版本。
- 第五项三组 sock 全部按公式复算命中（`app=daemon` / `desktop` / `web`），**无自算补齐**，可直接作 2.2 的向量来源。
- 第七项五键取自 Open Design 自己的 `/api/mcp/install-info` 生产者 `buildMcpInstallPayload`；本机没有已导出的 `servers.open-design` 条目，实例值标 `MANUAL_VERIFY_REQUIRED`（不阻断 2.2 / 3.6）。
- 第八项：checkout 两包 `0.2.2-rc.2`，registry 最新 rc `0.2.2-rc.4`（`dist-tags.next`）；`latest` 分别是 `0.0.1-rc.1` / `0.2.2-rc.2`，1.2 的下界不要取 `latest`。
- 与 design 无实质冲突：`list()` 返回嵌套 `status`（design 的扁平视图需自行折叠）、`failed` 两处兜底分支、darwin `/tmp` 回退，均已在 `api-findings.md` 末节记录供裁决，未改 design。

## 证据明细

产物

| 文件 | 内容 |
| --- | --- |
| `task-back/api-findings.md` | 八项各一行：可用与否、签名/字段原文、出处文件与行号；末节「与 design 的对照」 |
| `task-back/impl-1.1.md` | 本文件（状态与证据） |

三组 stamp 复算命中（库内自足：`sock` 文件名 / `app` / `digest` 三元组，`stat` 均为 socket；公式与行号见 `api-findings.md` 第五项）

| sock 文件（`$TMPDIR/od-sidecar-501/`） | app | digest |
| --- | --- | --- |
| `2c8aed90933f3fe8a7d97ce765ace5d3.sock` | `daemon` | `2c8aed90933f3fe8a7d97ce765ace5d3` |
| `304bfdb593b9b77370067ea7e71caf9e.sock` | `desktop` | `304bfdb593b9b77370067ea7e71caf9e` |
| `00c6a953b276221b575e916a76f106b3.sock` | `web` | `00c6a953b276221b575e916a76f106b3` |

命令日志（均在 `task-back/logs/`，未内联进 md）

| 日志 | 用途 |
| --- | --- |
| `probe-host.log` | OD 安装目录、`install.json`、DSH profile 与常见 MCP 客户端配置的 `OD_DATA_DIR` / `OD_SIDECAR_CLIENT_ENDPOINT` 检索 |
| `probe-sock.log` | `$TMPDIR/od-sidecar-501/` 三个 sock 的清单与 research 记录的公式行 |
| `recompute-stamp.log` | stamp 复算：三组命中（daemon / desktop / web），用 24840 组候选穷举 |
| `probe-stamp.log` | `@open-design/sidecar` 的 `stamp.ts`（`sidecarStampKey`、`resolvePrivateIpcPath`）与 daemon-cli 入口原文 |
| `probe-template.log` | `buildMcpInstallPayload`、`sidecarEnv` / `inheritedEnvironment`、`serverName` 与 agent 导出计划原文 |
| `probe-versions.log` | 两个上游包 checkout `version` 与 `pnpm view` 的 versions / dist-tags |
| `probe-upstream.log` | `failOnStartupError: false as const`、`validateEntries` 原文、`probeServer` 在 manager 内的调用点 |

关键命令（可复跑，输出重定向到上述日志）

```bash
cat "$HOME/Library/Application Support/Open Design/launcher/channels/stable/namespaces/release-stable/install.json"
ls -la "${TMPDIR}od-sidecar-$(id -u)/"
node -e '<sha256(uid+"\\n"+stampKey).slice(0,32) 穷举>'
pnpm view @deepseek-ai/dsh-mcp-client versions --json
pnpm view @deepseek-ai/dsh-mcp-manager versions --json
```

验证说明

- 本票无代码改动，按派发要求**未跑** `pnpm check:all`（父控制器提交时跑全量门禁）；也未跑任何包级 test/typecheck，因为没有可测的实现面。
- 产物存在性已自查：`task-back/api-findings.md` 与 `task-back/impl-1.1.md` 均已落盘，日志目录 7 个 `.log` 文件均在。
- `task-back/logs/` 被 `.git/info/exclude:11` 的 `logs/` 规则忽略、不入库；故八项结论、公式行号与三组命中值均已写进本文件与 `api-findings.md`，不依赖日志文件即可复核。
- 未改动 `tasks.md`、未创建提交、未触碰 spec 目录以外的文件。
