---
VERDICT: APPROVED
TASK: 2.4
RC: 0
EVIDENCE: 本文件 task-back/review-2.4.md；实测依据 = `packages/dsh-open-design-mcp/{src,tests}/behaviors/probe.*`（新文件，untracked）、上游 `~/Workspaces/deepseek-harness/packages/mcp/mcp-client/src/probe.ts`（103 行）与其 `lib/types/types.d.ts:58-85`、注册口径 `dsh-mcp-manager/src/index.ts:574-583`、`scripts/lib/tsdown.base.ts:154-166`；命令 = `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`(RC=0, 98 passed) / `typecheck`(RC=0) / `build`(RC=0) / `pnpm exec oxfmt --check`(RC=0) / `oxlint`(0/0)；另做一次临时入口 tsdown 构建（配置已删，`git status` 复原）观察 chunk import 形态，见「逐条核实 2」
---

# 任务 2.4 评审（第 1 轮 · 通过）

结论：`runProbe` 确实是**包装**上游 `probeServer` 而不是重写握手；`stage` 守在两值内、`timedOut` 严格按 `durationMs >= timeoutMs` 且不入 `stage`；清理、隔离、日志三条纪律均有可失败的行为断言。CONCERNS ①（按需 `await import()`）经实测**不构成打包或运行时缺陷**：产物保留 external 动态 import，无内联、无不可解析路径，与 `peerDependencies` 声明一致。5 条非阻塞项，无 Critical / Important。

## 发现明细

1. **Suggestion — 硬上限分支无覆盖，且合成 `stage:'connect'`（`src/behaviors/probe.ts:90-99`）。** `withDeadline` 返回 `undefined` 时自拼 `{ ok:false, stage:'connect', timedOut:true, message:'probe did not settle within …ms (+1000ms cleanup)' }`。该分支只在「abort 后上游仍不返回」时可达，票面未要求覆盖；`ProbeOutcome` 的失败支必须带 `stage`（`shared/server.ts:74-76`），两值里选 `connect` 是唯一不越界的写法，且 message 明写「did not settle」不至于被误读成上游 connect 失败，故不判 Important。建议后续补一例「永不 settle 的桩 + 假定时器」把该分支纳入回归，并在文案里显式标注「包装层上限」以与上游 stage 语义区分。

2. **Suggestion — 手写 `Config` 字面量而非经上游 schema 补默认（`probe.ts:128-141`）。** 管理器注册走 `McpClient.Config({…})`（`dsh-mcp-manager/src/index.ts:587-589`），本实现为避开顶层值导入（见 4）而逐项列字段。当前所有必填字段类型闭合（typecheck RC=0 可证），但上游一旦新增「有 schema 默认值且影响行为」的字段，探测侧会静默取 `undefined` 默认、与注册侧漂移。建议把「字段来源」表随上游升级复核（本文件注释已列来源，口径可查）。

3. **Suggestion — 生产默认路径（`deps.probeServer` 缺省）零用例覆盖，且本仓实测该 import 直接失败。** `node --input-type=module -e "await import('@deepseek-ai/dsh-mcp-client')"` 在本包目录下实测 `ERR_MODULE_NOT_FOUND: Cannot find package '@deepseek-ai/dsh-scope'`（上游 `peerDependencies` 之一，pnpm store 中 `@deepseek-ai+dsh-scope*` 不存在）。包装层会把该错误经 `describeError` 转成 `stage:'connect'` 的失败消息，用户看到的是「模块缺失」而不是「插件依赖未装」。同仓 `@deepseek-ai/dsh-tools` / `dsh-llm` 值导入在此工作区同样解析失败，故属**工作区依赖面**的既有问题、非本票引入；建议装配票（3.x）在装配点做一次「探测模块可用」的失败文案区分。

4. **Suggestion — 上游 `McpCloseResult` 被丢弃（`probe.ts:149-165`）。** 上游返回 `McpProbeResult = (McpProbeSuccess | McpProbeFailure) & McpCloseResult`，含 `closeConfirmed` / `cleanupError`。实现只取 `ok` / `stage` / `message` / `durationMs` / `toolNames`，`cleanupError` 有值时（清理失败/超预算）用户与日志都看不到。design.md:539-548 的 `ProbeOutcome` 无此字段，故属边界外、不在本票改；建议在设计修订或 3.4 渲染层决定是否透出「临时进程未确认清理」。

5. **FYI — 日志刻意不含失败 `message`（`probe.ts:218-221`）。** 符合票面「日志里不出现 `env` 的值」（`message` 会带端点/数据目录路径），且失败原因完整进 `ProbeOutcome.message`，未吞上游诊断（`describeError` 保留 `name: message` + `cause` 链）。代价是排障只能从界面看原因、日志只剩 `stage` / `timedOut` / 耗时；design.md:650 的日志口径已认可该取舍，维持即可。

6. **FYI — RED 属「模块不存在」型（`task-back/logs/impl-2.4-red.log`）。** 实测该日志为 `tests/behaviors/probe.spec.ts (0 test)` / `Failed Suites`（`Cannot find module '../../src/behaviors/probe.ts'`），不是「断言在错误实现上失败」。新增文件首票可接受，但强度弱于行为型 RED，记录备查。

## 逐条核实

1. **是否真包装上游 `probeServer`（重点 1）— 是。** `probe.ts:86-87`：`const probe = deps.probeServer ?? (await import('@deepseek-ai/dsh-mcp-client')).probeServer`，随后 `probe(ctx, toProbeConfig(server, timeoutMs), { timeoutMs, signal: controller.signal })`。对照上游 `mcp-client/src/probe.ts:66`：`probeServer(ctx, config, options)`、options 为 `{ timeoutMs, maxPages, maxToolNames, signal }`，签名与实参逐位对应。本文件**没有**任何 `@modelcontextprotocol/client`、spawn、initialize 或 `tools/list` 调用（`grep` 零命中），握手与列举全部来自上游。`stage` 原样透出（`probe.ts:161`）。

2. **CONCERNS ① 动态 `import()` 的后果（重点 2）— 无打包/运行时缺陷，但生产路径无覆盖。**
   - 产物形态：`src/index.ts` 目前只导出 `Config`（装配在 3.x），故 `pnpm build` 的 `lib/index.js`（2.52 kB）**不含** probe；为得到确定答案，我用 `createPluginTsdownConfig` 的 node 半区预设、临时把 entry 指向 `src/behaviors/probe.ts` 构建一次（outDir `/tmp/r24-dist`，临时配置已删、`git status` 复原），产物 `probe.js:43` 为 `(await import("@deepseek-ai/dsh-mcp-client")).probeServer` —— **保持 external、未内联**（`wc -c` 7.06 kB，无上游代码片段）。
   - 与声明一致：`@deepseek-ai/dsh-mcp-client` 在 `package.json` 的 `peerDependencies`（`>=0.2.2-rc.4 <0.3.0`）与 `devDependencies` 同列，tsdown 默认外置 dependencies/peerDependencies，故 external 是声明结果，不是巧合；`tsdown.base.ts:164` 只额外钉 `@deepseek-ai/cordis`。
   - 运行时解析：受宿主 profile 的 peer 解析约束，与任何 `@deepseek-ai/*` 值导入同类；本工作区因未装 `dsh-scope` 而失败（见发现 3），生产由宿主提供则成立。**未发现「产物里出现 Node 无法解析的路径」**，故不构成 Important。
   - 代价：`deps.probeServer` 缺省分支无任何用例（10 例全部注桩）。这是注桩式单测的固有盲区，建议由装配票补。

3. **`stage` 两值 / `timedOut` 边界 / 不入 stage（重点 3）— 全部成立。** `toOutcome` 直接透出 `result.stage`（类型即 `McpProbeStage = 'connect' | 'list'`，见上游 `types.d.ts:58`），失败支只补 `timedOut`；`timedOut: result.durationMs >= timeoutMs`（`>=`，相等算超时），用例 `TIMEOUT` 的 `durationMs: 15000` 对默认 `15000` 断言 `timedOut: true`（`probe.spec.ts:171-178`），`stage` 仍为 `connect`；另有一例 `stage:'list'`（:193-204）。合成分支（硬上限、抛错）也只写两值之一。

4. **失败摘要与诊断保留（重点 4）— 成立。** 上游失败原样透出 `message`；包装层抛错走 `describeError`（逐层 `name: message`、` <- ` 连接、`Set` 截断循环引用），用例 `Error('probe blew up',{cause:Error('ENOENT…')})` 断言两段文本都在（`probe.spec.ts:206-222`）。未吞上游 `message`。子进程 stderr 上游不提供（api-findings 第六项、design.md:536），本实现未越界去抓——正确。

5. **清理（重点 5）— 成立，但上游清理结论被弃用。** 上游 `probeServer` 的 `finally` 之后无条件 `return { ...result, ...await generation.close() }`（`probe.ts:100-102`），无论成败都 close，且 `signal` 的 abort 监听直接触发 `generation.close()`；包装层在 `timeoutMs` 处 abort、并以 `closeTimeoutMs: 1000` 约束上游 close 预算、再叠 `withDeadline(timeoutMs + 1000)` 兜底，总上界与 design.md:548 一致。超时用例断言「abort 恰好一次、清理时刻 ≤ 返回时刻、总耗时 < 1 s」（`probe.spec.ts:226-254`）。`McpCloseResult` 自身字段未使用，见发现 4。隔离：`runProbe` 全文不出现 `ctx.mcpManager` / `ctx.get`（`grep` 零命中），用例对四个入口断言零调用（:256-265）——桩证明的是「本函数不触管理器」，成立。

6. **日志（重点 6）— 恰一条且无 env 值。** `log(probeLogLine(...))` 在 `finally` 之后单点调用，成功行只含 `toolCount` / `durationMs`，失败行只含 `stage` / `timedOut` / `durationMs`，不含 `endpoint` 与 `message`；用例两次探测后 `lines.length === 1` → `2`，并把三条可辨识 env 取值（端点、数据目录、`OD_SESSION_TOKEN` 哨兵）逐条 `not.toContain`。失败原因未丢，仍在 `ProbeOutcome.message`（发现 5）。

7. **CONCERNS ③ 合成 `stage`（重点 7）— 非自创契约，但可读性有改进余地。** 票面与 design 均要求失败支带 `stage` 且只有两值，硬上限时上游无阶段可透出，取 `connect` 是唯一不越界的表示；`timedOut:true` + 文案「probe did not settle within …」已与「上游 connect 失败」可区分。风险点仅在「用户把包装层上限当成上游握手失败」，属展示层措辞（3.4/3.7），判 Suggestion。

8. **CONCERNS ② `expandTemplates: true`（重点 8）— 与注册口径一致。** 管理器 `toClientConfig` 恒设 `expandTemplates: true`（`dsh-mcp-manager/src/index.ts:578`）、`failOnStartupError: false as const`（:577），本实现的 `toProbeConfig` 同值（`probe.ts:138-139`）；`cwd` 缺省给 `''` 与 `ServerEntrySchema` 默认同口径（注释与 `ParsedServer.cwd?` 一致）。用例断言 `expandTemplates: true` / `failOnStartupError: false` / `cwd: ''`（`probe.spec.ts:132-141`）。

9. **命令自跑（重点 9）。** `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → RC=0，`Test Files 9 passed`、`Tests 98 passed`；`typecheck` → RC=0（`tsc --noEmit` 无输出）；`build` → RC=0（ESM 2.52 kB / CJS client 0.73 kB，两条半区均 Build complete）；`oxlint`（探针两文件）→ `0 warnings and 0 errors`；`pnpm exec oxfmt --check <两文件>` → RC=0。占位标记与密钥抽查：`TBD|TODO|FIXME|HACK|XXX` 与 `api_key|secret|token=|password` 在两文件均零命中。边界：`git status --porcelain -uall` 仅 `src/behaviors/probe.ts`、`tests/behaviors/probe.spec.ts`（另 `task-back/impl-2.4.md` 为实现者报告），未改 `shared/server.ts`、未动 spec。

10. **验收标准覆盖（需求 4.1–4.4）。** 4.1 工具数/名/端点/耗时 → 成功支四字段 `toEqual`；4.2 失败原因 + 不改注册状态 → `message` 透出且隔离用例零调用；4.3 有限等待 → 默认 15000 ms + 1 s 清理上界，超时用例 < 1 s 返回；4.4 端点 → `env.OD_SIDECAR_CLIENT_ENDPOINT` 优先、缺省回落 `command`（用例 :146-155）。`runProbe` 签名与 design.md:543 的三参一致，另加可选 `deps`（票面「单测注桩」所需），不构成对 design 强制项的无声明替换。
