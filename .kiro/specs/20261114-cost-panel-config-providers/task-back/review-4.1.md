---
VERDICT: REJECTED
TASK: 4.1
RC: 0
EVIDENCE: task-back/review-4.1.log
---

## 结论摘要

1. 主体成立：`instances` 只落 `CostPanelState` 一个字段，`api.ts` 无状态、不存副本；`freezeState` 冻结重建，三条 `renderHook` 读到同一引用（实测同源）。三方法失败面复用既有信封解码，缺 `instances` 走 `invalid-response`（我自构造 4 例缺字段 / 非数组 / `null` 体探针全绿）。
2. 两次变异均自行复现转红：A（`deleteInstance` 漏 id）1 红；B（`normalizeStateView` 丢 `[]`）4 红；另加 C（client 裸写字面量）被散落扫描测试抓住，证明扫描覆盖 `src/client`；D（缺字段静默 `return []`）1 红。所有变异已原样还原，`md5` 比对一致，`git status` 零残留。
3. 驳回项一（Important）：`store.spec.ts:515` 的「字段唯一（源码结构断言）」用 `resolve(process.cwd(), …)` 读源文件，**从仓库根跑同一文件即 ENOENT 转红**（`ROOT_CWD_RC=1`）；同仓既有的同类扫描测试（`tests/shared/protocol-instances.spec.ts`）用的是 `import.meta.url`。该用例检测力弱（只断言字面量出现一次）却引入路径脆弱性。
4. 驳回项二（Important）：`deleteInstance` 与 `design.md:141` 追溯表点名的 `api.removeInstance` 不一致，属未经裁决的静默改名。
5. 边界合规：未触碰 `settings/**`、`panels/**`、`routes/**`、`tools/**`、`behaviors/**`、`shared/**`；无设置卡 / 额度条 / 弹窗组件代码；TC / TEST(1013) / BUILD / LINT / FMT 全 RC=0。
6. 非阻塞观察两条：`isInstanceStateView` 不校验 `thresholds`（缺字段行以 `undefined` 进入「唯一数据源」）；store 无「写结果落 state」入口，需求 7.2 的「一次刷新内」目前依赖下一轮轮询（默认 300s），须由后续任务承接。

## 证据明细

### 1. 机械检查

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 |
| test | `pnpm -C packages/dsh-cost-panel test` | RC=0，41 files / 1013 tests |
| build | `pnpm -C packages/dsh-cost-panel build` | RC=0 |
| lint（变更面） | `oxlint --deny-warnings src/client/behaviors tests/client/behaviors` | RC=0，0 warning |
| fmt（变更面） | `oxfmt --check` 同上两目录 | RC=0 |
| 占位标记 | `grep -n 'TBD\|TODO\|FIXME\|HACK\|XXX'` 四个改动文件 | 0 命中 |
| 密钥 | 改动面无凭据字面量；`InstanceStateView` 无承载凭据值的字段（`protocol.ts:173-200`） | CLEAN |
| 边界 | `git status --porcelain -uall` | 仅 api.ts / store.ts + 两个 spec；无越界 |
| RED 阶段 | 实现者 receipt 给出 `12 failed` 明细，与用例一一对应 | VERIFIED |

### 2. 评审重点逐条核实

**① 唯一数据源**：`normalizeStateView` 产出的 `instances`（`api.ts:287`）经 `pollBalances` 只写进 `CostPanelState.instances`（`store.ts:184`）；`freezeState` 以 `[...state.instances]` 重建并冻结（`store.ts:124`）；`api.ts` 为纯函数式 client，无模块级缓存。`grep -rn instances src/client` 除这两个文件外零命中 —— 不存在第二条读取通路，也不存在「三处各自 fetch」。

**② 失败语义**：非 2xx 走 `fetchJson` 的 `readErrorEnvelope` → `ApiError(code, {detail, status})`（`api.ts:337-343`），未吞错。缺字段闸门（`api.ts:360-367`）自构造验证：

```
createInstance + {ok:true}          → invalid-response  ✓
updateInstance + {ok:true}          → invalid-response  ✓
deleteInstance + {items:[]}         → invalid-response  ✓
createInstance + {instances:'x'}    → invalid-response  ✓
createInstance + null 体            → invalid-response（非 TypeError）✓
```
（临时 spec 5 例全绿后即删，仓库无残留。）

**③ 路径无字面量**：三方法分别用 `PATH_INSTANCES` / `instancePath(id)`；`grep -n '/instances' api.ts` 仅命中 JSDoc。散落扫描测试确覆盖 client：变异 C 把 `api.ts` 改成裸写 `'/api/dsh-cost-panel/instances'` → `src/** 除定义处外无裸写 /instances 字面量` 转红（MUT_C_RC=1）。

**④ 两次变异（自行复现）**

```
变异 A：deleteInstance 用 PATH_INSTANCES 取代 instancePath(id)
  → × deleteInstance: DELETE instancePath(id)，不带请求体
  → Tests 1 failed | 17 passed        MUT_A_RC=1

变异 B：normalizeStateView 的 instances 改回 []
  → × normalizeStateView: 旧 host 缺 instances → []
  → × start 后快照 instances 与 /state 归一结果逐项相等（非空源）
  → × 三处消费面经 useCostPanelState 读到同一份实例集合（无第二份缓存）
  → × 一次刷新内反映新增/删除，旧快照不被就地改写
  → Tests 4 failed | 20 passed        MUT_B_RC=1
```
附加：变异 D（缺字段 `return { instances: [] }`）→ 闸门用例 1 红，证明「静默返回空数组」不会被放过。
还原核对：`md5 -q api.ts store.ts` 与变异前基线 diff 为空（`RESTORE_OK`）。

**⑤ 失败用例错误码具体性**：`incompatible-kind`(400) / `immutable-field`(400) / `instance-not-found`(404) 均以 `rejects.toMatchObject({code, status})` 断言到具体字符串，无 `instanceof ApiError`、无 `ok === false` 兜底断言。错误码与 host 侧实现逐字一致（`src/routes/shared/instance-ops.ts:178,216`、`src/routes/instance-item.ts:57`）。

**⑥ 边界**：`git status --porcelain -uall` 仅四项预期改动 + 实现者 receipt；`src/client/components/settings/**`、`src/client/components/panels/**`、`src/routes/**`、`src/tools/**`、`src/behaviors/**`、`src/shared/**` 零改动。

**⑦ 是否越界做后续票**：无。改动仅 `ApiClient` 接口扩三方法、`CostPanelState` 加字段、`pollBalances` 落字段，未出现设置卡 / 额度条 / 详情弹窗组件代码。

### 3. 驳回项（必须整改）

**F1 · Important — `tests/client/behaviors/store.spec.ts:515` 路径脆弱**

```ts
const source = readFileSync(resolve(process.cwd(), 'src/client/behaviors/store.ts'), 'utf8')
```
实测：`vitest run --root packages/dsh-cost-panel store.spec`（等价于任何以仓库根为 cwd 的调用，如 IDE 的 Vitest 扩展）
→ `Error: ENOENT: no such file or directory, open '<repo>/src/client/behaviors/store.ts'`，`ROOT_CWD_RC=1`。
同一任务内的同类源码扫描（`tests/shared/protocol-instances.spec.ts:70`）已用 `fileURLToPath(new URL('../../src', import.meta.url))`，本用例未沿用。
整改（二选一）：改为 `import.meta.url` 锚定；或删掉该源码结构断言，改以运行期行为证明字段唯一（例如对 `Object.keys(getState())` 里 `instances` 唯一、且写两次后无第二个实例字段可得）。
说明：该用例并非恒真/自我验证（变异 B 下它不红，但另三条行为用例已覆盖），问题在「检测力低 + 引入路径脆弱」，不是「假绿」。

**F2 · Important — 方法名与 design 追溯表不一致**

`design.md:141`（需求 3.1–3.3 落点）点名 `api.removeInstance`，实现为 `deleteInstance`；`接口契约` 段只固化 HTTP 方法与错误信封，未固化 client 方法名，故属追溯表与代码的静默分歧。
整改（二选一）：改 `api.ts` 与两个 spec 的调用点为 `removeInstance`（仓内无其他消费者，改动 3 处）；或由控制器做规格修订裁决，把 `design.md:141` 的 `api.removeInstance` 就地改为 `api.deleteInstance`（按「就地改写」口径，不留新旧并存）。

### 4. 非阻塞观察（记录，不阻塞本票）

- **O1**：`isInstanceStateView` 不校验 `thresholds` —— 实测缺 `thresholds` 的行被放行，`normalizeStateView(raw).instances[0].thresholds === undefined`，而类型声明为必需 `ProviderQuotaConfig`。当前 host 恒填（`instance-ops.ts` 走 `normalizeThresholds`），仅在协议漂移时咬手；修复位在 2.2 的谓词，非本票。
- **O2**：store 无「写结果落 state」入口，`createInstance` / `deleteInstance` 的返回值目前不进入快照；需求 7.2「一次刷新内」依赖下一轮轮询（`DEFAULT_REFRESH_MS = 300_000`，即最长 5 分钟）。本票任务文本只要求「提供数据与接口方法」，故不在本票判负，但 5.2 / 10.1 / 10.3 必须显式承接「写后立即反映」的落 state 路径，否则 7.2 无法满足。
- **O3**：`fetchInstanceList` 对形状不全的返回行静默丢弃（实现者 CONCERNS#1 已自陈），与 `/state` 归一同一口径；写端点若静默丢行，调用方看到的列表可能短于 host 实际配置。当前阶段一致即可，后续若要强一致应改抛 `invalid-response`。

### 5. 与需求 / 设计的对照

| 项 | 结论 |
| --- | --- |
| 需求 7.1（三面同一结论） | 数据面成立：单字段 + 单引用（同源用例覆盖）。渲染面属 5–8 票。 |
| 需求 7.2（一次刷新内反映增删） | 数据面成立；触发面见 O2，交由 10.1 验证。 |
| design「刷新一致性」（`design.md:131-133`） | 「三处读同一份 store state，不各自缓存」已落实；scheduler 按实例取数属 9.1。 |
| design `接口契约`（`design.md:174-178`） | 三方法路径 / 方法 / 载荷 / 错误信封逐条对齐；唯方法命名见 F2。 |

### 6. 复现命令

```
pnpm -C packages/dsh-cost-panel typecheck   # RC=0
pnpm -C packages/dsh-cost-panel test        # RC=0, 1013 passed
pnpm -C packages/dsh-cost-panel build       # RC=0
node_modules/.bin/oxlint --deny-warnings packages/dsh-cost-panel/{src,tests}/client/behaviors   # RC=0
node_modules/.bin/oxfmt --check 同目录       # RC=0
node_modules/.bin/vitest run --root packages/dsh-cost-panel store.spec   # RC=1（F1 复现）
```
