---
STATUS: DONE
TASK: 4.1
RC: 2
EVIDENCE: task-back/impl-4.1.md
---

# impl-4.1 · 组合根接入宿主目录服务与凭据更新事件

## 变更摘要

唯一改动文件：`packages/dsh-cost-panel/src/index.ts`（未触碰 `behaviors/**`、`routes/**`、`shared/**`、`tests/**`，未创建提交）。

- 新增 `llmService()`：`ctx.get('llm')` 惰性读取，抛错归一为 `undefined`；`settingsService()` 的类型面从已删除的 `SettingsReader` 改为 `SettingsDescribeSeam`（2.1 的导出面）。
- 探针装配改为 `createHarnessProviderProbe({ llm: llmService, settings: settingsService })`，保留 `probe.refreshActive()` 初始调用。
- 解析器装配改为 design 契约：`{ credentials: credentialsSeam, credentialRefOf: (id) => probe.credentialRefOf(id), amrProfile: () => readAmrProfile(...), onServiceAvailable: bumpReadyRefresh }`；移除 `settings` 依赖，不保留旧 settings→llm 兼容分支。
- 只读投影装配改为惰性读取口：`{ resolver, credentials: credentialsSeam, credentialRefOf }`，不再把启动期 `credentialsSeam()` 的返回值当快照传入。
- 新增 `CredentialsUpdatedEventSeam` 结构面（`on('credentials/reference-updated', (ref: unknown) => void)`），沿用 `ctx.on as unknown as ...` 的类型化出口惯例，不新增宿主凭据包依赖。
- 事件订阅在独立 `ctx.effect` 内：payload 非字符串/空串忽略；仅 `probe.credentialRefs().includes(ref)` 时置 `queued` 并经 `queueMicrotask` 合并；flush 内 `schedulerRef?.refreshNow().catch(() => undefined)`，`schedulerRef === undefined` 安全忽略；回调整体 try/catch，异常不外抛；卸载时 `disposed` 拦截已排队微任务并解绑。
- `readyRefreshArmed` / `readyRefreshFired` 一次性就绪闸门语义与 `inject = ['webServer', 'tools', 'sessionQuery']` 均未改。
- 顺带清掉三处已失效注释（`settings.yaml` 回落、两段重复的「内置两跳 apiKey → env[spec.envKey]」），仅注释，不改变行为。

## 证据明细

1. 契约核验（逐条对照 design `#### CompositionRoot（src/index.ts）`）：四个装配点（llm seam / 探针 / 解析器 / 投影）与 design 逐字对应；事件处理满足「字符串且被当前发现引用 → 合并一次 `refreshNow`」「无关引用忽略」「payload 非法忽略」「异常吞掉」；`## System Flows`「凭据引用更新事件流程」的两条分支（相关引用 → 合并刷新；无关引用 → ignore）在实现中可直接对位。
2. 安全与错误面（`## Error Handling` / `## Security Considerations`）：payload 不落盘、不输出，回调内无日志；`refreshNow` 失败被 `.catch` 吞掉，不污染宿主事件发射方；`ctx.get('llm')` 抛错归 `undefined`，服务缺席时探针走既有空发现降级，未新增未处理异常路径。
3. 行为自证（不改测试面；脚本 `/tmp/smoke41.mjs`，node 直接执行 `src/index.ts`，宿主 llm/settings/credentials 桩，fetch 打桩为 reject 只数轮次）：`single_event_delta=2`、`coalesced_three_delta=1`、`spread_three_delta=3`、`ignored_delta=0`、`after_dispose_delta=0`、`SMOKE_RC=0`。即：同一微任务窗口内 3 次相关事件只刷新 1 轮，跨 3 个窗口则 3 轮（排除「合并不刷新」的假阳性）；无关引用、空串、`undefined`、数字、对象载荷 0 轮；`effect` 返回的 disposer 执行后 0 轮（解绑生效）。
4. RED 依据（本任务不改测试，按派发约定交 4.2）：现有 `tests/**` 无任何宿主 `llm` 桩（`grep -rn "'llm'" tests/` 零命中），发现必然为空，因此 `apply.spec.ts` 三例与 `channel-members-e2e.spec.ts` 三例红；`tests/routes/state-provider-*.spec.ts` 仍导入已删的 `parseHarnessSettings` 而红。改前基线即为 5 处 `error TS`（含 `src/index.ts` 3 处：`SettingsReader` 导入、旧 `settings` dep、`CredentialsSeam` 未按 getter 传入），本任务消掉全部 src 侧错误。
5. 验证命令实测（仓根执行，全文见 `task-back/impl-4.1.log`）：
   - `pnpm -C packages/dsh-cost-panel typecheck` → RC=2；`src/` 零错误，2 处均在 `tests/**` 旧导入（4.2/5.1 承接）。
   - `pnpm -C packages/dsh-cost-panel exec tsc -p tsconfig.build.json --noEmit`（仅 `src/`）→ RC=0、零输出。
   - `pnpm -C packages/dsh-cost-panel build` → RC=0。
   - `pnpm -C packages/dsh-cost-panel test` → RC=1；`Test Files 4 failed | 81 passed (85)`、`Tests 6 failed | 1871 passed (1877)`，6 例全部归因于测试面缺 `llm` 桩与旧导入，无一涉及新增事件接线。
6. 边界与残留：`git status --short` 仅 `M packages/dsh-cost-panel/src/index.ts`（外加本次两份 task-back 产物）。`docs/standards/2-common-能力降级.md` 的 `cost-panel-llm` 登记行与对应 `// degrade: cost-panel-llm` 用例标记落在测试侧与登记数据收口任务（4.2 / 收口），本次未改；既有登记行的 `src/index.ts` 行号因新增约 60 行而前移，同属收口校正范围。
