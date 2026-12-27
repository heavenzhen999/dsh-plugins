STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.log
---

## 变更摘要

- **F1 已修**：`store.spec.ts` 源码扫描改为 `dirname(fileURLToPath(import.meta.url))` + `resolve` 锚定仓库内文件，不依赖 cwd。**不能照搬** `protocol-instances.spec.ts` 的 `new URL(相对路径, import.meta.url)`：本文件是 `@vitest-environment jsdom`，vite 会把该字面量当资源重写为 `http://localhost:3000/...`，`fileURLToPath` 抛「The URL must be of scheme file」（探针实测已记入日志）。仓库根跑 `store.spec.ts` 由 ROOT_CWD_RC=1 → **0（25 passed）**。
- **F2 已改**：`deleteInstance` → `removeInstance`（按 `design.md:141`）。接口声明、实现、`api.spec.ts` 5 处、`store.spec.ts` 假 client 1 处共 7 处一并改；`grep -rn deleteInstance src tests` → NONE，无旧名别名。
- **非阻塞 1**：`isInstanceStateView` 补 `isQuotaThresholds`（三键均在且为有限数），缺键 / 缺窗口 / NaN / 非数值的行丢弃且不补默认；新增 1 条判别用例（4 行输入只留合法行）。
- **非阻塞 2**：`store.ts` 头注释写明实例写面三方法不在本模块落 state、「写后刷新由 7.2 / 10.x 承接」，未新增写后回填通道（按裁决）。
- 五条验收全 RC=0；`test` 1014 passed（较上轮 +1）；仓库根跑 `store.spec` 25 / `api.spec` 18 全绿。
- 三次变异复验（漏 id / 归一丢 `[]` / 去 thresholds 校验）分别 1 红 / 5 红 / 1 红，均原样还原，`git diff --stat HEAD -- packages/dsh-cost-panel/src` 无残留。
- 边界不变：未触碰 `settings/**`、`panels/**`、`routes/**`、`tools/**`、`behaviors/**`、`shared/**`；未改 `tasks.md`、未提交。

## 证据明细

### F1 · 路径脆弱 → 位置锚定

```diff
- const source = readFileSync(resolve(process.cwd(), 'src/client/behaviors/store.ts'), 'utf8')
+ const here = dirname(fileURLToPath(import.meta.url))
+ const source = readFileSync(resolve(here, '../../../src/client/behaviors/store.ts'), 'utf8')
```

为什么不是 `new URL(…, import.meta.url)`（评审建议的另一形态）：本 spec 首行是
`// @vitest-environment jsdom`，探针实测

```
LITERAL_URL= http://localhost:3000/src/client/behaviors/store.ts   protocol=http
VAR_URL=     file:///…/packages/dsh-cost-panel/src/client/behaviors/store.ts
```

vite 把 `new URL` 的**字面量**相对路径当资源引用重写，故 `fileURLToPath` 必拒收；
`dirname` + `resolve` 是纯路径拼接，不经宿主 URL 解析，两种 cwd 都成立。

验证（评审给的复现口径）：

| 命令 | 整改前 | 整改后 |
| --- | --- | --- |
| `node_modules/.bin/vitest run --root . packages/dsh-cost-panel/tests/client/behaviors/store.spec.ts` | RC=1，`ENOENT: open '<repo>/src/client/behaviors/store.ts'` | **RC=0，Tests 25 passed** |
| 同上换成 `api.spec.ts` | — | RC=0，18 passed |
| `pnpm -C packages/dsh-cost-panel test`（包内 cwd） | RC=0 | RC=0，1014 passed |

### F2 · 方法名与 design 对齐

| 位置 | 改动 |
| --- | --- |
| `src/client/behaviors/api.ts` | `ApiClient.removeInstance(id)` 声明 + `createApiClient` 实现 |
| `tests/client/behaviors/api.spec.ts` | 调用 2 处 + 用例名 2 条 |
| `tests/client/behaviors/store.spec.ts` | 假 `ApiClient` 1 处 |

`grep -rn 'deleteInstance' src tests` → 无命中（不留别名、不并名）。

### 非阻塞 1 · thresholds 校验

```ts
const THRESHOLD_KEYS = [
  'rollingMinAvailablePercent',
  'weeklyMinAvailablePercent',
  'monthlyMinAvailablePercent',
] as const

function isQuotaThresholds(value: unknown): value is ProviderQuotaConfig {
  const row = asObject(value)
  return THRESHOLD_KEYS.every((key) => typeof row[key] === 'number' && Number.isFinite(row[key]))
}
```

`isInstanceStateView` 增 `isQuotaThresholds(row.thresholds) &&`。判别用例
`normalizeStateView: 实例行缺 thresholds / 阈值非有限数 → 丢弃（不补默认值）` 投 5 行
（合法 / 缺键 / 缺两窗口 / NaN / 字符串），只留 `inst-ok` 且 `thresholds` 逐项等于原值。
**变异 C**（删掉该行校验）→ 该条转红 `MUT_C_RC=1`。

### 非阻塞 2 · 写后刷新归属（只写注释，不加实现）

`store.ts` 头注释新增：

> 实例的写面（`api.createInstance` / `updateInstance` / `removeInstance`）**不**在本模块落
> state：写后如何刷新由需求 7.2 的「一次刷新内反映增删」承接，落点属后续设置卡与一致性
> 任务（10.x），此处只提供单一实例数据源，不新增写后回填通道。

### 变异复验（改名后重跑，均原样还原）

| 变异 | 结果 |
| --- | --- |
| A：`removeInstance` 用 `PATH_INSTANCES` 取代 `instancePath(id)` | RC=1，1 红：`× removeInstance: DELETE instancePath(id)，不带请求体`；`expected '/api/dsh-cost-panel/instances' to be '/api/dsh-cost-panel/instances/inst-a'` |
| B：`normalizeStateView` 的 `instances` 改回 `[]` | RC=1，**5 红**（缺 instances 兜底条 / thresholds 条 / 快照逐项比对条 / 三处同源条 / 一次刷新条） |
| C：删掉 `isQuotaThresholds(row.thresholds) &&` | RC=1，1 红（thresholds 判别条） |

还原核对：`git diff --stat HEAD -- packages/dsh-cost-panel/src` = api.ts +90/−4、store.ts +17/−2（本票正常实现），无变异残留。

### 五条验收 + 仓库根跑

| 命令 | RC | 证据 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | `/tmp/t41c-tc.log` |
| `pnpm -C packages/dsh-cost-panel test` | 0 | `/tmp/t41c-test.log`（41 files / 1014 passed） |
| `pnpm -C packages/dsh-cost-panel build` | 0 | `/tmp/t41c-build.log` |
| `pnpm lint` | 0 | `/tmp/t41c-lint.log` |
| `pnpm fmt:check` | 0 | `/tmp/t41c-fmt.log` |
| 仓库根跑 `vitest run --root . …/store.spec.ts` | 0 | `/tmp/t41c-rootcwd.log`（25 passed） |
| 仓库根跑 `vitest run --root . …/api.spec.ts` | 0 | `/tmp/t41c-rootcwd-api.log`（18 passed） |

### 改动面

`src/client/behaviors/api.ts`、`src/client/behaviors/store.ts`、
`tests/client/behaviors/api.spec.ts`、`tests/client/behaviors/store.spec.ts`。

### CONCERNS

1. 保留 O3（评审意见）：`fetchInstanceList` 复用 `isInstanceStateView`，形状不全的返回行被静默丢弃；若后续要求写端点强一致，此处应改抛 `invalid-response`。
2. `isQuotaThresholds` 放在 `api.ts` 私有区（`/state` 与三方法共用同一谓词）；2.2 的 host 侧投影不读它，故未动 `shared/**`。
