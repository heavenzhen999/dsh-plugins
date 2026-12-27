```yaml
VERDICT: APPROVED
TASK: 1.1
RC: 3
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/review-1.1.md（本文件）；三轮均直接复核上游源码与真实环境：~/Workspaces/deepseek-harness/packages/mcp/{mcp-client,mcp-manager}、vendor/cordis/src/fiber.ts、/Applications/Open Design.app 内 sidecar/daemon/cli bundle、registry dist-tags、$TMPDIR 下 sock；被评审物 task-back/api-findings.md、task-back/impl-1.1.md、task-back/logs/recompute-stamp.log
```

# 任务 1.1 评审（第 3 轮 · 整改后 · 通过）

结论：第七项的行号已与原文边界逐行对上，八项事实（含三组 sock digest 的独立复算）全部为真，交付物未越界、未改 spec、未引入新问题。**并更正一处评审者自身的错误**：上轮我建议 `computeInstallPayload` 收在 `:196487` 是推断而非实测，真实闭合在 **`:196492`**，实现者的偏离是对的。

## 本轮核对（第七项）

| 主张 | 实测 | 判定 |
| --- | --- | --- |
| `buildMcpInstallPayload(inputs)` = `:196255-196290` | `:196255 function buildMcpInstallPayload(inputs) {` … `:196290 }`，其间含 `env.OD_DATA_DIR` / `...inputs.sidecarEnv` / `ELECTRON_RUN_AS_NODE` / sidecar 与非 sidecar 两支 `args` / `platform` / `buildHint` | 闭合 |
| `computeInstallPayload()` = `:196457-196492`（非 `:196487`） | `:196457 function computeInstallPayload() {` … `:196491 });` → `:196492 }`；`:196487` 是 `electronAsNode: process.env.ELECTRON_RUN_AS_NODE === "1",`。**:196492 为原文真实边界；上轮「:196487」系评审者按 `return buildMcpInstallPayload({…})` 起点的估计，已撤回** | 闭合（实现者正确） |
| 体内使用 `:196451` 解构的 `OD_BIN2` / `RUNTIME_DATA_DIR2`、`:196452` 的解构 `inheritedEnvironment()` | `:196451 const { OD_BIN: OD_BIN2, RUNTIME_DATA_DIR: RUNTIME_DATA_DIR2, PROJECTS_DIR: PROJECTS_DIR2 } = ctx.paths;`、`:196452 const { pendingAuth, daemonUrlRef, inheritedEnvironment } = ctx.mcp;`；体内 `:196458 const cliPath = OD_BIN2`、`:196459 inheritedEnvironment()`、`:196486 dataDir: RUNTIME_DATA_DIR2` | 闭合 |
| 可复核入口 `cli-ACJX6KSC.mjs:4541-4562`，`!resp.ok` / 响应体结构不符 / fetch 抛错均回退 | `:4541 async function resolveMcpLaunchSpec(flags)` → `:4544 fetch(\`${base}/api/mcp/install-info\`)`、`:4545 if (resp.ok)`、`:4547 if (info && typeof info.command === "string" && Array.isArray(info.args))`、`:4555 catch {}`、`:4557-4561 return { command: "od", args: ["mcp", "--daemon-url", base], env: {} }` | 闭合 |
| 旧区间在两交付物中零命中 | `grep "196255-196283\|196455-196470"` 在两份交付物中零命中（仅命中本评审文件的历史记录，非交付物） | 闭合 |

## 三轮累计判定

| 项 | 判定 | 关键取证 |
| --- | --- | --- |
| 1 `probeServer` 导出/签名/默认值 | 通过 | `mcp-client/src/index.ts:35`；`probe.ts:61` 签名；`:35/:38/:41` = 10000/16/512 |
| 2 `register` 签名、entry 字段、同步抛错 | 通过 | `mcp-manager/src/index.ts:288`、`:83`、`:43-68`、`:97`、`:289-290`、`:294`、`:304`、`:181-186`、`:221`；同步性由 `vendor/cordis/src/fiber.ts:424-543`（`_execute` 同步执行、抛错 `throw reason`）确认 |
| 3 `list()` 条目形态 | 通过 | `index.ts:269`、`:274-275`；`types.ts:24-31`、`:17-21`；`mcp-client/src/types.ts:16-58`；标题已与 `design.md:513`「由 `status` 扁平化」口径对齐 |
| 4 同步快照、不订阅 `watch` | 通过 | `index.ts:265-277` docstring 原文；`watch` 为 `@Remote({mode:'stream'}) :313-338`；`design.md:113` |
| 5 stamp 公式与三组向量 | 通过 | `sidecar/dist/index.mjs:531`（字段序）、`:629-631`（`sidecarStampKey`）、`:636-648`（`resolvePrivateIpcPath`，含 darwin >103 回退 `/tmp`）；独立复算 `sha256("501\n"+五元 stamp).slice(0,32)` 得 `2c8aed90…`/`304bfdb5…`/`00c6a953…`，与磁盘三个 sock 逐字相同；日志已重跑为三行各带完整路径、`app`、`digest`、`stat=socket` |
| 6 `McpProbeFailure` 无 stderr | 通过 | `mcp-client/src/types.ts:60-84`、`:87`；`probe.ts:98`；`transport.ts:34-39` 只传 command/args/env/cwd；`grep -rn stderr mcp-client/src` 零命中 |
| 7 五模板键与行号 | 通过 | 本轮表格全部闭合；实例值仍 `MANUAL_VERIFY_REQUIRED`，未编造 |
| 8 两侧版本 | 通过 | checkout 双包 `0.2.2-rc.2`；`pnpm view` dist-tags：client `{alpha:0.2.2-alpha.3, latest:0.0.1-rc.1, next:0.2.2-rc.4}`、manager `{latest:0.2.2-rc.2, next:0.2.2-rc.4}` |

## 遗留（非阻塞）

1. **FYI**：第五项 `principal = String(process.getuid?.())` 仍是省略摘录；原文 `index.mjs:639-646` 为 win32 分支 + `String(process.getuid?.() ?? process.env.USER ?? "unknown")`。darwin 情形等价，不影响 2.2 的向量。
2. **FYI**：第 6/7/8 项仍以 `logs/probe-*.log` 为补充证据指针，而该目录被 `.gitignore:15 *.log` 与 `.git/info/exclude:11 logs/` 忽略；第五项已库内自足，其余不影响复核（结论本身已内联）。
3. 边界与机械：`git status --porcelain -uall` 仅三份未跟踪 md（两份交付物 + 本评审文件），tracked 零改动，`tasks.md`/`design.md` 未动，无实现代码；TBD/TODO/FIXME/HACK/XXX 零命中；无凭据字面量；测试与静态检查 N/A（无代码面）。
