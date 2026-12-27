STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- `src/shared/protocol.ts`：新增 `PATH_INSTANCES = \`${API_PREFIX}/instances\``（集合路径，常驻声明唯一处）与构造函数 `instancePath(id)`（按 id 的更新/删除路径，`encodeURIComponent` 编码，杜绝散落模板串）。
- 新增 `CreateInstancePayload`（`sourceProviderId` / `kind` 必填 + `label` / `credentialRef` / `thresholds` 可选）、`UpdateInstancePayload`（`Omit<CreateInstancePayload, 'sourceProviderId' | 'kind'>`，越权写入编译期不可表达）、`DeleteInstancePayload`（`Record<string, never>`，id 只走路径参数，无 body）、`InstanceListResponse`（`instances: InstanceStateView[]`，复用状态视图投影，不另造展示类型）。
- 载荷校验器**未新增**：形状由类型承担；`sourceProviderId` × `kind` 兼容性归 3.3，故此处只用 1.1 已定枚举（`PanelProviderId` / `ConfigProviderKind`），零第二份枚举。
- 未改 `src/client/**`、`src/tools/**`、`src/behaviors/**`、`src/routes/*.ts`、`shared/{config,types}.ts`；未新增端点（归 3.3）。未改 tasks.md，未提交。

## 证据明细

新增测试 `tests/shared/protocol-instances.spec.ts`（11 例）。判别力落在两处「非同义反复」的断言上：

1. **散落检测**（不停留在「常量等于某串」）：`findInstancesPathLiterals` 扫描 `src/**` 全部 `.ts/.tsx`，凡字符串/模板字面量里裸写 `/instances` 即记行号，除 `shared/protocol.ts` 外必须为空。扫描器自带两条自检——已知散落样本（绝对串与 `` `${API_PREFIX}/instances` ``）必命中，`/state` 路径与 import 语句必不命中，且**真实定义文件**必须命中（证明扫描器不是恒假）。
2. **类型层钉死共用声明**：`UPDATE_FIELDS` 的 `Record<keyof UpdateInstancePayload, true>` 成员矩阵（少键/多键即编译失败）+ 两条 `@ts-expect-error`（写入 `sourceProviderId` / `kind`）+ 一条 `@ts-expect-error`（删除载荷带 `id`）+ `expectTypeOf<InstanceListResponse['instances'][number]>().toEqualTypeOf<InstanceStateView>()`。

自证变异（实做、已还原）：
| 变异 | 结果 |
| --- | --- |
| F1 `src/routes/refresh.ts` 追加 `const SCATTER_PROBE = "/api/dsh-cost-panel/instances"` | RC=1，散落用例转红（`expected [ 'routes/refresh.ts:50' ] to deeply equal []`） |
| F2 `UpdateInstancePayload` 退回 `= CreateInstancePayload` | typecheck RC=2，`TS2739` 报 `UPDATE_FIELDS` 缺 `sourceProviderId`/`kind` |

RED（实现未落盘前，`/tmp/t31-red.log`）：`3 failed | 941 passed` —— `PATH_INSTANCES` undefined、`instancePath is not a function`、定义文件扫描 0 命中。

五条验收全 RC=0：typecheck / test（944 passed，37 files）/ build / lint / fmt:check。详见 `task-back/impl-3.1.log`。
