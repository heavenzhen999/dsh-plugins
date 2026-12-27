---
VERDICT: APPROVED
TASK: 2.2
---

## 核查摘要

- 改动面只有 2 文件：`src/behaviors/harness-providers.ts`（+90）与 `tests/behaviors/harness-providers.spec.ts`（+223/-60），`tasks.md` 未动，无越界代码改动；未跟踪的只有本任务回执 `.md`。
- 边界内全绿（独立复跑，非采信回执）：`tests/behaviors/harness-providers.spec.ts (53 tests)` 0 失败；两个改动文件 typecheck 0 条（全包 67 条全部落在 3.x/4.x/5.x/6.3 承接面）。
- 端点来源唯一且正确：文件路径在 `parseHarnessSettings` 收 `llm-pi-ai.providers.<id>.baseURL`（:493-502），服务路径由模块私有 `collectHarnessBaseUrls` 读同一命名空间（:688-707），`baseUrlOfProvider` 只认同「非空字符串（trim 后）」。
- 无回落：`toActiveProviders` 的 `baseUrls.get(id) ?? null`（:798），模块内 `rg defaultBaseUrl|DEFAULT_|PROVIDER_WINDOWS|fallback` 0 命中；方案默认地址只存在于 `src/behaviors/balance/registry.ts` 的取数侧，发现面未 import 它。
- 刷新反映新值：`refreshActive` 每次重建 `current` 并调 `collectHarnessBaseUrls`（:842），无端点缓存；用例「端点变更后下一次 refreshActive 反映新值」覆盖改值 + `getActive` 副本。
- 契约一致：`DiscoveredChannel` 字段序 `id / baseUrl / account` 与 design.md:268-272 一致；`toActiveProviders` 第三参可选，越界构造点不传即 `null`，未擅改其签名语义。
- 机械检查：占位标记 0、`any` 0、`it.skip/.only` 0、硬编码凭据 0（`sk-SECRET-do-not-leak` 为既存反例哨兵）、TDD 开关 `USE_ENDPOINT_DISCOVERY` 已摘净。
- RED 证据相关且真实：`impl-2.2.red.log` 本文件恰好 6 失败，标题即 6 条新端点用例（读端点 / 不串用 / 不回落 / 刷新跟随 / 空白容忍）。
- 4 条非阻塞发现（Suggestion / FYI，见明细）。

## 发现明细

### 红点 → 承接任务

独立复跑（`pnpm test -- --maxWorkers=1`，RC=1，`Tests 132 failed | 1712 passed (1844)`；`typecheck` RC=2、67 条）得到的失败文件与逐文件失败数，与 review-2.1 记录的基线**逐条相同**：

| 红点（文件 / 用例数） | 根因 | 承接 |
| --- | --- | --- |
| `routes/route.spec`(24)、`route-integration`(4)；`src/routes/route.ts` ×4 | `HARNESS_TO_PANEL` 退役后 `attachReasoningEfforts` 不能编译、`/route` 500、投影类型待放宽 | 6.3 + 4.1 |
| `routes/state-provider-candidates`(15)、`state-provider-unavailable`(11)、`state-instances`(8)、`instances-integration`(10)、`refresh-instances`(3)、`state-credential-follow`(2)、`state-followup-integration`(2)、`instances`(1)；`behaviors/apply`(5)、`behaviors/discovery-convergence`(1)；`src/routes/state.ts` ×7 | `src/routes/state.ts:82` 仍读退役 `activePanels` / 仍用 `HARNESS_TO_PANEL` | 4.1 |
| `routes/state-instance-broken`(4)、`routes/index`(10)；`src/index.ts` ×1 | 损坏态判据所读发现结果字段换名 | 4.2 |
| `behaviors/scheduler-instances`(5)；`src/behaviors/balance-scheduler.ts` ×4 | 降级字面量仍写 `activePanels`、`PanelProviderId` 索引 | 3.3 |
| `behaviors/credential-chain`(3) | 凭据链装配仍走面板成员口径 + `state.ts` 500 | 2.3 + 4.1 |
| `client/three-face-consistency`(14)、`recovery-three-face`(4)、`settings/delete-chain`(4)、`settings/add-instance-chain`(2) | client 损坏态与卡片标识仍按面板成员 | 5.x |

合计 20 文件 / 132 用例，逐条可点名承接。**失败集是否与基线一致：一致（是）**；新增无人承接的红点 **0**（本任务后总失败数仍 132，逐文件失败数与基线完全相同，未见「某文件新增 + 另一文件减少」的对冲）。

### 逐项判断

1. **端点读面正确 — 通过**。两条来源（settings 服务主来源 / `settings.yaml` 回落）都只取 `llm-pi-ai.providers.<id>.baseURL`；回落路径的 `entry.value` 经 `unquote(trim)`，与服务侧 `trim()` 同口径，无「一条带空白一条不带」的分叉。读不到 / 空串 / 空白的 case 有直接用例（文件路径 `tokenrouter`、服务路径 `tokenrouter`、`blank`/`numeric`）。
2. **绝不回落方案默认值 — 通过（行为层面有守护）**。代码无任何默认地址兜底；用例同屏断言 `toEqual([{baseUrl: null}…])`，若实现回落到 registry 默认字符串必然红。**Suggestion**：`expect(PLAN_DEFAULT_BASE_URLS).not.toContain(channel.baseUrl)` 在 `baseUrl === null` 时属真空成立（默认地址均是非空字符串），「未配端点 ≠ 任何预置默认地址」这半句没有独立判定力，真正守门的是上面的 `toEqual`。建议改成对同 id 的方案默认地址断言（如 `not.toBe(registry 中同 id 的 defaultBaseUrl)`），或构造「若回落则必然等于某条默认值」的对照，使负断言本身有判别力。
3. **端点变更后下一次刷新反映新值 — 通过**。`refreshActive` 每次从读面重建 `current`（不经缓存），`copyActive` 一并拷贝 `baseUrl`；用例先 `a → b`（含首尾空白）再核 `getActive` 副本，未见陈旧读。
4. **接口契约 — 通过**。`DiscoveredChannel` 与 design.md:268-272 字段与顺序一致；`HarnessDiscovery` 形状未擅动；`toActiveProviders` 第三参设默认值，越界调用点（`src/routes/state.ts` 等）不传即 `null`，未制造隐藏跨边界耦合。
5. **测试质量 — 通过**。断言为整表 `toEqual`（非抽样键），红→绿可判别（RED 6 条即新用例），端点串用有专门反例（两家互不相等，非仅「非空」）。
6. **Suggestion（文档漂移）**：`src/behaviors/harness-providers.ts:20-25` 模块头仍写「出口只有路由名与通道标记」，未含新增的 `baseUrl`（`parseHarnessSettings` 的 docblock 已补，模块头漏了）。
7. **Suggestion（重复）**：spec 中 `sectionsReader`（:424）与 `discover`（:429）与新增块内 :735/:740 的同名辅助重复定义，可提到 describe 外共用。
8. **FYI（非本任务引入）**：服务路径下路由与端点分两次 `readSettingsNamespace` 读（`collectHarnessRoutes` 与 `collectHarnessBaseUrls`），不是严格同一快照；与 2.1 既有的 models 读法同形，仅当配置在两读同步间隙变更时可能一帧错配、下一次刷新自愈。
9. **FYI**：spec 为「不回落」负断言 import 了 `src/behaviors/balance/registry.ts` 的 `CHANNELS`，属测试侧跨模块耦合（3.x 若调整 registry 需回看此用例），生产侧无此依赖。

### 机械检查记录

- Tests（边界内）：`pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` → `tests/behaviors/harness-providers.spec.ts (53 tests)` 全通过；全包 RC=1、`Tests 132 failed | 1712 passed (1844)`、失败文件 20 个（集合与基线一致）。
- typecheck：RC=2，67 条；`src/behaviors/harness-providers.ts` 与 `tests/behaviors/harness-providers.spec.ts` 各 0 条（4 条「提及本模块」的报错是越界文件 import 已退役 `HARNESS_TO_PANEL`）。
- TBD/TODO/FIXME/HACK/XXX：0；`any`：0；`it.skip`/`.only`：0；硬编码凭据：0。
- Boundary：`WITHIN`（仅 `src/behaviors/harness-providers.ts` 与其 spec；`tasks.md`、其它源码未动）。
- Boundary audit：`CLEAN`（未把读数侧失败处理、凭据解析等下游行为推入发现面；`baseUrl` 只作事实字段产出，不做「能不能读」判断）。
- RED：`VERIFIED`（`task-back/impl-2.2.red.log`，本文件 6 失败，均为本任务验收点）。
