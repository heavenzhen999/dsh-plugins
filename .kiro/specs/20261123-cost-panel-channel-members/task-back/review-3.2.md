---
VERDICT: APPROVED
TASK: 3.2
---

## 核查摘要

- 独立读源码核实契约铺满：`adapter.ts:52/59/65` 的 `failureView`/`okView` 只收 `channelId`，`registry.ts:122/127/132/145` 四处均传 `binding.channelId`；五套适配器全部以 `ctx.channelId` 署名，`http.ts` 不构造视图。balance 层已无「以方案名署名」之处，源码零改动成立。
- 逐家核成功与失败视图（含 registry 自产 `no-endpoint` / `no-credentials`，以及经 `toFailure` 的 `error` / `unauthorized` / 解析失败）无一走方案名，见下表。
- 新增 11 例的判别通道取 `${scheme}-2`（含 `opencode-go-2` ≠ `opencode-go`），断言 `providerId === channelId` 且 `!== scheme`，非同义反复。
- 独立复跑一次（理由：确认新增用例在当前工作区确实为绿、排除回执自证）：`npx vitest run tests/behaviors/balance/balance.spec.ts -t "视图署名" --maxWorkers=1` → RC=0，`Tests 11 passed | 39 skipped`。
- 变异日志可信：改动的 4 处与 `registry.ts` 源码逐一吻合，覆盖全部四类署名入口（缺端点 / 无凭据 / 适配器上下文 / 异常归一）；`git status` 显示 `registry.ts` 无改动，还原成立。
- 改动面只有 `tests/behaviors/balance/balance.spec.ts`（+64 行），在 `_Boundary: ChannelBinding_` 内；无 TODO/FIXME/密钥。
- 包级 test 157 例失败与 typecheck 77 条经日志核对与基线同数同源，属 3.3 / 4.x 承接的计划中间态，无新增无人承接红点。

## 发现明细

### 五套方案 × 成功/失败视图覆盖结论

| 方案 | 成功视图 | 适配器失败视图（解析失败） | HTTP 失败（error/unauthorized） | registry 自产失败视图 | 结论 |
| --- | --- | --- | --- | --- | --- |
| deepseek | `deepseek.ts:46 okView(ctx.channelId)` | `:36/:41/:44 failureView(ctx.channelId)` | `:48 toFailure(ctx.channelId)` | `registry.ts:122/127 failureView(binding.channelId)` | 通过 |
| opencode-go | `opencode-go.ts:67 okView(ctx.channelId)` | `:55 failureView(ctx.channelId)` | `:69 toFailure(ctx.channelId)` | 同上 | 通过 |
| openrouter | `openrouter.ts:37 okView(ctx.channelId)` | `:30 failureView(ctx.channelId)` | `:39 toFailure(ctx.channelId)` | 同上 | 通过 |
| command-code | `command-code.ts:75 okView(ctx.channelId)` | `:62 failureView(ctx.channelId)` | `:77 toFailure(ctx.channelId)` | 同上 | 通过 |
| open-design | `open-design.ts:104 okView(ctx.channelId)` | `:64/:75/:79/:83/:88 failureView(ctx.channelId)` | `:106 toFailure(ctx.channelId)` | 同上 | 通过 |

- `unauthorized` 与 `error` 共用 `toFailure(ctx.channelId)` 同一条署名路径（`BalanceHttpError.status` 分档），无分支例外；`unsupported` 仅留在类型面（`adapter.ts:23`），balance 层不产出。
- `providerId` 的来源在 `src/behaviors/balance/` 内只有 `adapter.ts:53/65` 两处，输入即 `channelId`；`http.ts` 无视图构造。全目录不存在 `binding.scheme` / `ctx.spec.scheme` 当作身份的写法（含 `grep scheme` 在五家适配器内零命中）。

### 测试判别力

1. 新 describe「视图署名 = 绑定的通道」：`for (const { scheme } of listChannels())` × 2（成功 / 500 失败）+ 1 例 registry 两类失败视图，共 11 例；`channelId = \`${scheme}-2\`` 与方案名可区分，需求点名的 `opencode-go-2` 恰在其中（`impl-3.2.log:17-27` 全 ✓ 且与单文件复跑一致）。
2. 断言取真实 `fetchBalance` 返回值的 `providerId`，仅 stub 网络层，不是对常量自证。
3. 变异证据：四处改回 `binding.scheme` 后新增 11 例全红、另 3 例既有用例同红（同一契约），还原后回基线 `157 failed | 1702 passed`；`git status` 确认 `registry.ts` 与 HEAD 一致，变异日志的 4 处与源码逐行吻合（`registry.ts:122/127/132/145`）。

### 承接项（不属本任务缺口，FYI）

- `balance-cache.ts:92` 仍以 `PANEL_PROVIDERS` 白名单过滤 `providerId`，非方案名的通道标识（如 `opencode-go-2`）会被 `sanitizeView` 拒绝；`balance-scheduler.ts:218/237` 的失败视图仍以 `providerId` 签名——两者都在调度/缓存面，由 3.3「调度改为按实例取数并归一失败（缓存键含通道…）」承接，本任务边界 `ChannelBinding` 不含。
- 建议 3.3 收口时补一条断言：实例通道标识经过缓存 round-trip 后仍是通道而非方案名，避免 3.2 的契约在缓存层被静默丢弃。

### 机械检查

- 改动面：`git diff --stat` 仅 `packages/dsh-cost-panel/tests/behaviors/balance/balance.spec.ts`（+64 / -0）；`git status --porcelain` 仅该测试与 `task-back/impl-3.2.md`。
- 新增单测：RC=0，11 passed（单文件 `-t` 过滤一次复跑，理由见上）。
- 包级套件：按计划不重复跑全量；`impl-3.2.log` 显示 `Test Files 24 failed | 49 passed (73)`、`Tests 157 failed | 1702 passed (1859)`，新增 11 例全绿且失败数与基线一致。
- 占位标记 / 密钥：diff 内零命中。
- 静态度量：本任务无源码改动；typecheck 77 条与基线同数（3.3 承接面），未新增。
