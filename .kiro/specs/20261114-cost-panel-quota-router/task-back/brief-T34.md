# Task Brief · T34（3.4 工具切换与旧入口下线）

## 旧工具名清单

| 名称 | 现行位置 | 处置 |
| ---- | -------- | ---- |
| `opencode_go_quota`（工具名）/ `opencode-go-quota.ts`（动作文件）/ `registerQuotaTool` / `QuotaToolDeps` | `src/tools/opencode-go-quota.ts`、`src/tools/index.ts`、`src/index.ts`、`tests/tools/opencode-go-quota.spec.ts`、包 README、`docs/limits/cost-panel.md` | 删除；旧名只留「已下线」语境 |
| `evaluateOpencodeGoQuota`（具名判定薄委托） | `src/behaviors/quota.ts:245`、`tests/behaviors/quota.spec.ts` | 删除；用例改走通用 `evaluateWindowQuota` |

## 版本号前后值

- 前：`0.9.0` → 后：`0.10.0`（feature 级新能力：额度路由判定与取用入口）

## 五处 lockstep 位置（改前 grep 已确认）

1. `packages/dsh-cost-panel/package.json:3`
2. `packages/dsh-cost-panel/src/version.ts:13`
3. `packages/dsh-cost-panel/tests/version.spec.ts:27`
4. `packages/dsh-cost-panel/README.md:3`
5. `docs/limits/cost-panel.md:3`

根 `README.md` 无本包版本条目（仅包索引行写 `session_usage`，非版本位），不参与 lockstep。

## 新工具契约（design.md:402-418）

- 名：`cost_route_pick`，文件 `src/tools/cost-route-pick.ts`，无入参、只读（不刷新、不落盘）。
- 出参 = `RouteVerdict` 四字段白名单：`tier` / `entriesEmpty` / `recommended?` / `skipped[]`。
- 结论缺失（store 尚未重算）→ `tier` 取注入的当前档位、`entriesEmpty: true`、`skipped: []`，不抛错。
- 组合根工具注册段最终恰为两个：`session_usage` + `cost_route_pick`。
