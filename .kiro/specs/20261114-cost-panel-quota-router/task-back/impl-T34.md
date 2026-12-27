STATUS: READY_FOR_REVIEW
TASK: T34（3.4 工具切换与旧入口下线）
RC: 0
EVIDENCE: task-back/impl-T34.log
---

## 变更摘要

1. 新增 `src/tools/cost-route-pick.ts`：无入参只读工具 `cost_route_pick`，出参 = `RouteVerdict` 四字段白名单投影（复用 `route-store.ts` 的 `projectRouteVerdict`，不另写剔除逻辑）；结论缺失回 `entriesEmpty: true` + 空 `skipped` + 注入的当前档位，不抛错。
2. 删旧入口：`src/tools/opencode-go-quota.ts`、`tests/tools/opencode-go-quota.spec.ts`、`behaviors/quota.ts` 的具名薄委托 `evaluateOpencodeGoQuota`；面清单 `TOOL_UNITS` 改为 `session_usage` + `cost_route_pick`。
3. 组合根工具注册段（`src/index.ts`）改为「会话用量 + 结论取用」两工具，注入 `getVerdict: () => routeStore.current()`（只读、不重算）与 `currentTier: () => resolveRouteTier(...)`（复用 3.1 既有档位真源，不自建峰谷表）。
4. 旧专属用例按 design 移除：`quota.spec.ts` 中经具名入口的判定用例改走通用 `evaluateWindowQuota`（语义覆盖未减），删掉「与旧具名入口同结论」的自比较用例（被比对象已不存在，属移除理由）。
5. 文档：包 README 工具章节改写为 `cost_route_pick`（含出参白名单表、阈值不回显、按实例配置），旧名只留「已下线」段；`docs/limits/cost-panel.md` 的旧工具条目改写为「已下线口径 + 新口径」并声明阈值能力转每实例配置；源码 5 处过期注释（阈值消费方）同步为新口径。
6. 版本 lockstep 一次性对齐：`0.9.0` → `0.10.0`（五处逐字一致，见下）。

## 证据明细

### ① 包内不再注册旧工具 + 全仓 typecheck 通过

- `src/tools/index.ts:24-25`：`{ tool: 'session_usage' }` / `{ tool: 'cost_route_pick' }`——面清单恰两条；`ToolUnit['tool']` 联合类型同步收窄为这两个字面量。
- `src/index.ts:478-479`：注册段注入 `getVerdict` / `currentTier`，不再有 `getBalances`/`getConfig`（后两者仍由 `makeRoutes` 使用，非注册段）。旧工具与旧具名判定在两处源码零命中（用例 `组合根工具注册段只剩两个工具名…` 反向断言守住）。
- `pnpm -C packages/dsh-cost-panel typecheck` → RC=0；`pnpm typecheck`（根脚本 `pnpm -r typecheck`，9 个 workspace 项目）→ RC=0。
- `pnpm -C packages/dsh-cost-panel test --maxWorkers=1` → RC=0，`Test Files 69 passed (69)` / `Tests 1759 passed (1759)`；新增 `tests/tools/cost-route-pick.spec.ts` 18 例先红（模块不存在）后绿。
- `pnpm fmt:check` → RC=0；`pnpm lint`（`oxlint --deny-warnings`）→ RC=0。

### ② 旧工具名检索：全部处于「已下线」语境

`grep -rn 'opencode_go_quota\|evaluateOpencodeGoQuota' packages docs README.md --include=*.ts --include=*.tsx --include=*.md`（排除 `lib/`、`历史计划归档`）共 3 命中：

| 位置 | 语境 |
| ---- | ---- |
| `packages/dsh-cost-panel/README.md:134` | 「**已下线**：本包在 v0.10.0 之前暴露过单 provider 的 `opencode_go_quota`…」 |
| `packages/dsh-cost-panel/README.md:136` | 同上已下线段：「`evaluateOpencodeGoQuota` 与其专属用例均已删除」 |
| `docs/limits/cost-panel.md:25` | 「…（已下线口径，v0.10.0 起不修）…该工具已在 v0.10.0 由 `cost_route_pick` 取代」 |

`src/**` 与 `tests/**` 零命中（反向断言用例里的旧名用拼接构造，避免污染零残留基线）。

### ③ 版本号五处逐字一致（0.9.0 → 0.10.0）

| # | 位置 | 现值 |
| - | ---- | ---- |
| 1 | `packages/dsh-cost-panel/package.json:3` | `"version": "0.10.0"` |
| 2 | `packages/dsh-cost-panel/src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.10.0')` |
| 3 | `packages/dsh-cost-panel/tests/version.spec.ts:27` | `toBe('0.10.0')` |
| 4 | `packages/dsh-cost-panel/README.md:3` | `> 当前版本：**v0.10.0**` |
| 5 | `docs/limits/cost-panel.md:3` | `> 对应当前版本：**v0.10.0**` |

根 `README.md` 无本包版本条目（仅包索引行），不参与 lockstep；`docs/limits/cost-panel.md` 其余 `v0.9.0` 字样是沿革括注（如「v0.9.0 收口」），按本仓惯例不得同步改。

### 需求落点

- 6.1 取用入口 → `cost_route_pick`；6.2 推荐含实例名/模型/思考等级 → `recommended.{entryId, instanceLabel, model, reasoningEffort?}`；6.3 无可用条目 → `recommended` 键缺席 + `skipped[]` 各有原因；6.5 列表为空 → `entriesEmpty: true` 与「全被跳过」可区分（用例两向断言）。
- 7.1 移除单 provider 额度工具 ✔；7.4/7.5 取用入口改写、旧名只留已下线语境 ✔。

### 未完成 / 交接项（不越界）

- 4.3（P）承接「旧入口残留扫描」的脚本化用例与单 provider 阈值渲染分支零残留的全仓扫描（本票只做到源码/文档两侧零残留）。
- `README.md` 的端点计数「（2 读 + 3 写）」在 3.1 增三条路由后已落后，属 3.1 文档面，未在本票改动。
