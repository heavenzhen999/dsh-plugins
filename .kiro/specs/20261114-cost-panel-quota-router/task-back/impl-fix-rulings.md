---
STATUS: READY_FOR_REVIEW
TASK: 特性级校验裁定整改（T-02 代码+测试；T-04/T-05/T-09/T-13/T-16 文档就地改写）
RC: typecheck 0 / test 0（71 files, 1801 passed；基线 1791 + 新增 10）/ oxlint 0 / oxfmt --check 0；T-02 先红（4 failed）后绿
EVIDENCE: .kiro/specs/20261114-cost-panel-quota-router/task-back/impl-fix-rulings.log
---

## 变更摘要

- T-02（代码）：`resolveRouteTier` 在「该家无闲时窗口（`offPeak: null`，如 openrouter）或无对应预设」时回 `flat`，`GET /route` 的全局档位与 `/state` 的 `tierOf` 同一口径。`flat` 不匹配任何具体时段，故仅闲时 / 仅忙时条目按 `out-of-window` 判，`both` 条目不受影响。
- T-02（用例与文案）：`route.spec` 三条（`offPeak:null` → `flat` 且 `verdict.tier` 同步；无预设 → `flat`；混装实例 flat 下 `out-of-window`）、`behaviors/route.spec` 判定表三行、工具 enum 三值 + 「结论缺失回 flat」、面板卡头「通用」、`routes/route.ts` 注释与包 README 契约行同步。
- T-04：design 错误表原句就地收窄为「参数非法 400 / 实例不存在 409 / 落盘失败 500 → 配置保持原值」＋「判定或覆盖内存态阶段抛错 → 500，不回滚，按已写入值返回」；`route.ts` 注释里「design 需按此收窄（缺口见 CONCERNS）」的过时说法同步改掉。
- T-05：需求 3.3 收紧为「明确报告可用」才参与路由；3.5 补「已有状态但未报告可用（凭据缺失 / 无公开余额接口 / 取数出错 / 已禁用）」，四类仍归「额度状态缺失」。
- T-09：需求 4.3 改行为层措辞（模型、思考等级或适用时段被改动），界面不设行内编辑入口不变。
- T-13：design 两处枚举清单补 `disabled`（`status: ChannelCode | 'disabled'`）。
- T-16：需求 3.2 改「任一窗口的剩余额度低于其下限」，与判定表「严格小于才跳过」一致。
- 覆盖面：14 文件（含 lead 批准的扩面）+ 包 README 契约行；未动 `/state`、tasks.md、spec.json、其他包的 tests。未提交。

## 裁定落点（原句 → 新句）

| 条目 | 文件:行 | 原句 | 新句 |
| ---- | ------- | ---- | ---- |
| T-02 实现 | `src/routes/route.ts:211-221` | `return tierAt(atMs, DEFAULT_IDLE_BUSY, preset?.offPeak ?? null)`（`offPeak:null → 'peak'`） | `if (preset === undefined \|\| preset.offPeak === null) return 'flat'`，否则 `tierAt(atMs, DEFAULT_IDLE_BUSY, preset.offPeak)` |
| T-02 类型 | `src/shared/route.ts:196`、`src/behaviors/route.ts:74,94`、`src/routes/route.ts:116,154` | `tier: PriceTierName`（`'peak' \| 'offPeak'`） | `tier: ProviderPriceTierName`（`'peak' \| 'offPeak' \| 'flat'`，与 `/state` 同族） |
| T-02 工具 | `src/tools/cost-route-pick.ts:38` | `enum: ['peak', 'offPeak']` | `enum: ['peak', 'offPeak', 'flat']`（说明补「无法判定峰谷时为 flat」） |
| T-02 客户端 | `src/client/components/settings/route-panel.tsx:89-94`、`src/client/i18n/index.ts:165,287,407` | `TIER_KEYS` 仅 `peak` / `offPeak` | 补 `flat: KEY.routeTierFlat`；`routeTierFlat` = zh「通用」/ en「Generic」 |
| T-02 用例 | `tests/routes/route.spec.ts:867-901` | `无闲时窗口的家（offPeak: null）→ 档位 peak，不落 flat 标签` | `无闲时窗口的家（offPeak: null）→ 档位 flat，与 /state 对齐`（另有「无预设 → flat」「混装 flat 下 out-of-window」两条） |
| T-04 错误表 | `design.md:573-574` | `\| 写入请求参数非法 \| 400 + 错误信封，配置保持原值 \|`<br>`\| 实例不存在时写限制模式 \| 409 + 错误信封 \|` | `\| 写入请求参数非法 / 实例不存在 / 落盘失败 \| 400 / 409 / 500 + 错误信封，配置保持原值 \|`<br>`\| 判定或覆盖内存态阶段抛错 \| 500 + 错误信封，不回滚：按已写入值返回 \|` |
| T-05 3.3 | `requirements.md:41` | 如果该实例的额度状态**未明确报告不可用**，那么成本面板应当让引用该实例的条目继续参与路由。 | 如果该实例的额度状态**明确报告可用**，那么成本面板应当让引用该实例的条目继续参与路由。 |
| T-05 3.5 | `requirements.md:43` | 如果实例**还没有任何额度状态**，那么成本面板应当把引用该实例的条目判为跳过，并给出「额度状态缺失」的原因…… | 如果实例**还没有任何额度状态，或已有状态但未报告可用（凭据缺失、无公开余额接口、取数出错、已禁用）**，那么成本面板应当把引用该实例的条目判为跳过，并给出「额度状态缺失」的原因…… |
| T-09 4.3 | `requirements.md:52` | 当**用户编辑**某个条目的模型或思考等级时…… | 当**条目的模型、思考等级或适用时段被改动时**…… |
| T-13 枚举 | `design.md:48,55` | `status: ChannelCode`（`ok` / `no-credentials` / `unsupported` / `unauthorized` / `error`） | `status: ChannelCode \| 'disabled'`（…… / `error` / `disabled`）；Revalidation Triggers 同补 `disabled` 一枚 |
| T-16 3.2 | `requirements.md:40` | 当该实例任一窗口**达到其阈值**时，成本面板应当把引用该实例的条目判为跳过。 | 当该实例任一窗口的**剩余额度低于其下限**时，成本面板应当把引用该实例的条目判为跳过。 |

## 证据明细

| 步骤 | 命令 / 落点 | 结果 |
| ---- | ----------- | ---- |
| T-02 先红 | `vitest run tests/routes/route.spec.ts tests/behaviors/route.spec.ts tests/tools/cost-route-pick.spec.ts` | `Tests 4 failed \| 114 passed`：三条档位口径用例 + 工具 enum 断言（`fr-red.log`） |
| 类型 | `pnpm -C packages/dsh-cost-panel typecheck` | `RC=0` |
| 全量 | `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` | `RC=0`，`Test Files 71 passed`、`Tests 1801 passed`（基线 1791 + 10：route +1 / behaviors +3 / 面板 +1 / locales +5） |
| 门禁 | `pnpm lint`、`pnpm fmt:check` | `LINT_RC=0`、`FMT_RC=0`（635 文件） |
| 未动 | `/state`（`routes/state.ts` 零改动）、`tasks.md`、`spec.json`、其他包与 `docs/limits` | `git status` 14 文件全在本票面内 |

偏差与说明：
① lead 批复 A 原话是「`PriceTierName` 扩为三值」，实现改用它旁边现成的 `ProviderPriceTierName`（同为 `peak | offPeak | flat`，`/state` 已使用）：`tierAt` 永不返回 `flat`，把 `flat` 塞进计价域会让「计费档」多一枚永不出现的值；route 域拿到三值、与 `/state` 同口径的目标不变。
② 扩面到 `packages/dsh-cost-panel/README.md:124`（工具契约「tier 回显」一行）——不加会留下与实现相反的唯一说法；只改这一行并由 oxfmt 对齐表格。
③ `cost_route_pick` 的 `tier` enum 增 `flat` 属必需：`INVALID_TOOL_OUTPUT` 白名单会拒收枚举外取值。
