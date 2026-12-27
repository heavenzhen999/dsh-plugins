# 调研日志

## 范围

轻量 discovery（扩展类）：只查与「额度路由」直接相关的既有实现，不做外部技术调研，不引第三方依赖。

## 关键发现（代码事实）

| 事实 | 位置 | 对本设计的影响 |
| ---- | ---- | -------------- |
| 判定函数签名 `(view, thresholds?, now?)`，`now` 被 `void` 显式弃用，注释声明判定不读时钟 | `behaviors/quota.ts:152` 附近 | 峰谷判定要读时钟，故另立 `evaluateRoute`，让 `tierAt` 成为唯一时钟消费者 |
| 刷新链是 `setInterval` 拉取式，默认 300 000 ms，无事件总线 | `behaviors/balance-scheduler.ts:457` | 不引入订阅机制，结论按需重算 |
| 余额缓存是单文件、无 per-provider 键 | `behaviors/balance-cache.ts:28,37,42` | 结论不入盘，只缓存余额视图 |
| provider 发现只到 provider 粒度，不含 model | `behaviors/harness-providers.ts:209` | 需扩展读取面补 `(provider, model)` 对 |
| settings 里 `agent-default-model` 与 `subagent-model-selection.allowedModels[]` 都是 `{provider, model}` | `tests/behaviors/harness-providers.spec.ts:24,27-30` | model 候选可得，无需用户手填 |
| 峰谷判定已存在，含时区回退、跨零点、`off/auto/custom` 三态 | `behaviors/pricing.ts:114` | 直接复用 `tierAt`，不自建峰谷表 |
| 渠道状态码 `ok / no-credentials / unsupported / unauthorized / error` | `shared/types.ts:101` | 两档限制模式的「明确不可用」以 `unauthorized` 与「全部窗口为 0」为判据 |
| `opencode_go_quota` 注册与 schema、白名单测试 | `tools/opencode-go-quota.ts:129-130`、`tests/tools/opencode-go-quota.spec.ts:88,114,134,323` | 下线清单明确 |
| 「三窗口阈值仅 opencode-go」的实现与钉死断言 | `client/settings/provider-panel.tsx:179,303`、`tests/client/components/settings/settings.spec.tsx:553` | 需改写为「每实例都有」，断言同步改 |
| `ConfigProviderInstance` 尚不存在；`ConfigProviderRow` 是单实例 Record | `shared/types.ts:249` | 本 spec 依赖上游先决，无法独立开工 |
| 思考等级在 settings.yaml 无载体 | 全包搜索 `reasoning` / `effort` 无配置键 | 存为可选字符串，缺省即默认档 |

## 决策与理由

1. **`LimitMode` 存在本 spec 的配置里，不改 `ConfigProviderInstance`**。上游 spec 已 `tasks-generated`，往其契约追加字段会让它的实现与测试基线漂移；以实例 id 为键存，用户可见行为不变，归属单一。
2. **判定函数不复用 `evaluateOpencodeGoQuota` 的入参形态**。该函数的时钟参数已被显式废弃，而路由必须读时钟。把时刻折算成 `tier` 再传入，使 `evaluateRoute` 保持纯函数。
3. **不复用 `activeRoutes` 作为 model 来源**。它是 provider 级 route 名，粒度不够；改从 settings 的 `{provider, model}` 对读取。
4. **跳过原因五类而非四类**。需求 5.2 列四类窗口相关原因，需求 8.4 另要「实例已损坏」，故枚举含 `instance-broken` 共五值；四类口径由 `RouteSkipReason` 中除 `instance-broken` 之外的四值满足。
5. **结论不落盘**。余额视图已是落盘真源，结论可由其重算；落盘会引入双真源与失效判断。

## 风险与缓解

| 风险 | 缓解 |
| ---- | ---- |
| 上游先决未实现即开工 | `Allowed Dependencies` 显式声明；任务首步校验实例契约存在 |
| 思考等级候选拿不到 | 退化为自由输入，判定按默认档，不改语义（Open Questions 1） |
| 改 `provider-panel.tsx` 触发既有快照大面积红 | 先改断言再改实现，锁定 `settings.spec.tsx:553` 这一处钉点 |
| 判定表与实现漂移 | 判定表进 `design.md`，测试按表驱动逐格断言 |
