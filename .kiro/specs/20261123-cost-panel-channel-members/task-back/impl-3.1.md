---
STATUS: DONE
TASK: 3.1
RC: 1
EVIDENCE: task-back/impl-3.1.log; task-back/impl-3.1.mutation.log
---

## 变更摘要

- `registry.ts`：`CHANNELS` 每项只剩 `scheme`（删 `providerId`/`kind`/`defaultBaseUrl`/`envKey`/`baseUrl`）；新增 `ReadingScheme`、`ChannelBinding { channelId, scheme, baseUrl: string | null }` 与 `fetchBalance(binding, keyResolver, options)`；绑定缺端点（`null`/空白）不发请求、直接 `error` + `no-endpoint`；凭据按 `binding.channelId` 解析；删除 `fetchAllBalances`（无通道即无端点）。
- `adapter.ts`：`AdapterContext` 增加 `channelId`，`spec` 收窄为 `AdapterScheme`（只留 `scheme`，原 `baseUrl` 字段已删——它与 `ctx.baseUrl` 恒等）；`failureView` / `okView` / `toFailure` 首参放宽为 `ChannelId`；新增 `REASON_NO_ENDPOINT`，删除不可达的 `REASON_UNSUPPORTED`。
- `open-design.ts`：删掉两级端点回落（`ctx.spec.baseUrl` 显式级 + 本地 AMR 档案 `apiUrl` 级）、`OpenDesignDeps` 与 `stripTrailingSlash`，端点只取 `ctx.baseUrl`；头注释就地改为单一来源。同步 `open-design.spec.ts`：删「端点回落」4 例，改为「两跳都只用绑定端点」1 例。
- 5 个适配器：视图标识由硬编码方案名改为 `ctx.channelId`——同一方案绑定两条通道即两次独立请求、两份独立读数。
- `types.ts`：`BalanceView.providerId: ChannelId`（标识 = 通道，不是读数方案）。
- 测试：新增「方案表与通道绑定分离」4 例；`fetchAllBalances` 用例改写为绑定级取数；`harness-providers.spec.ts` 删除以 `CHANNELS.defaultBaseUrl` 为前提的断言，改断言「未配端点 → null」。

## 证据明细

- RED（可复核变异）：`task-back/impl-3.1.mutation.log` 记录了四个临时变异及其 `diff -u`——M1 缺端点回落内建默认端点、M2 视图标识改回方案名、M3 方案表加回 `defaultBaseUrl`、M4 凭据按方案名解析；新增 4 例全部变红（4/4）。跑完 `cp` 备份还原并用 `cmp` 校验一致（日志末行）。本任务确有可观察行为变化（缺端点由「回落内建默认端点」变为「零请求 + `error` 视图」、视图标识由方案换成通道），先前「无运行时双轨所以不需要 flag」的说法不成立，改以变异作为 RED 证据。
- GREEN：`pnpm -C packages/dsh-cost-panel test` RC=1 —— 24 文件 / 157 用例失败（基线 HEAD 同命令实测 20 文件 / 133 用例），新增 24 例全部落在调度层与路由调用面：scheduler.spec 14 / balance.spec 生产链路 4 / scheduler-recovery 3 / cache 2 / credential-chain 1 → 承接 3.3；本任务新增 4 例 0 失败。
- TYPECHECK RC=2：77 条（基线 67 条），新增 10 条：`src/behaviors/balance-scheduler.ts` +7、`scheduler-instances.spec.ts` +1、`scheduler.spec.ts` +1、`state-credential-follow.spec.tsx` +1 → 承接 3.3 与 4.x；`harness-providers.spec.ts` 的 `CHANNELS.defaultBaseUrl` 类型错已由本任务收口（+1 → 0）。
- FMT：`pnpm fmt` 已执行，`pnpm fmt:check` RC=0。
- 日志：`task-back/impl-3.1.log`（test → typecheck → fmt:check 顺序追加）；`task-back/impl-3.1.mutation.log`（变异 diff → 测试输出 → 还原记录）。
