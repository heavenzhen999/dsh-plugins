---
VERDICT: APPROVED
TASK: 2.2
RC: 0
EVIDENCE: task-back/review-2.2b.log
---

## 结论摘要

1. 门禁自跑全绿：TC / TEST（933 passed，36 files）/ BUILD / LINT 均 RC=0；与控制器实测一致。
2. **F1 已按窄口径真正收口**：`resolveInstanceOwnCredential`（`credentials.ts:451-461`）只做「语法前置门 → `resolveViaSeam(seamOf(deps), ref)`」，**不进入 `runChain`**，函数体内对 `settingsOf` / `routesOf` / `profileOf` 零引用（这三者的定义分别在 212 / 348 / 354 行，均未被调用）——不是「复用 runChain 后再过滤」。
3. **组合根已改接窄口径**：`index.ts:401-412` 的 `getInstanceCredentialConfigured` → `resolveInstanceOwnCredential`；宽口径 `resolveInstanceCredential`（`credentials.ts:476-485`）语义未变、仍被取数面经 `createCredentialResolver`（`index.ts:227`）→ `balance-scheduler.ts:316` / `credential-state.ts:72` 使用，未被删或改语义。
4. **新用例有真鉴别力且链路未被截断**：settings / amrProfile 在场内均给出可命中的实现（`state-instance-credentials.spec.ts:42-45, 254-258`；`state-instances.spec.ts:104-118`；`credentials-instance-own.spec.ts:57-73`），四条要求场景全被覆盖并实跑绿。
5. 四次变异全部转红（MUT-A 2 红 / MUT-B 5 红 / MUT-C TS2741 / MUT-D 6 红），每次改完原样还原，`shasum -c` 7 个 src 文件全 OK、`git diff --stat HEAD -- src` 与基线逐字相同、`git status --porcelain -uall` 零新增残留（只有本轮 review-2.2b 两个回执文件）。
6. **F2 已按裁决落地**：`types.ts:223` `StateView.instances: InstanceStateView[]` 必填，`protocol.ts:190` `StateResponse.instances?` 仍可选；`api.ts:245` `normalizeStateView` 用 `?? []` 兜底（MUT-C 删掉即 TS2741，证明必填是硬的）。
7. client 侧 fixture 只补 `instances: []` 与一条新的 normalize 用例，**无删除行**（`git diff | grep '^-[^-]'` 空），既有断言未削弱。
8. 无新增 TBD/TODO/FIXME/HACK/XXX；无硬编码真实密钥（测试内 `sk-…` 为替身假值）。
9. 残留一处 FYI：`index.ts:406-409` 仍向 `CredentialSourceDeps` 传 `settings` / `amrProfile`，窄口径入口不读它们（多余但无害，非缺陷）。
10. F1、F2 两项均成立，本轮无阻断项。

## 证据明细

### 要点 1：窄口径确实只走步骤 1

`src/behaviors/credentials.ts:451-461`：

```ts
export async function resolveInstanceOwnCredential(instance, deps): Promise<CredentialResolution> {
  const ref = readInstanceRef(instance)
  if (!isCredentialRefName(ref)) return { ...NO_CREDENTIAL }

  const value = await resolveViaSeam(seamOf(deps), ref)
  if (value === null) return { ...NO_CREDENTIAL }
  return { ref, value, source: 'explicit-key', configured: true }
}
```

- 只调 `seamOf` + `resolveViaSeam`（两者都只碰 `deps.credentials`）。
- `settingsOf`（212 行）/ `routesOf`（348 行）/ `profileOf`（354 行）/ `readDiscoveredCredentialRef`（391 行，仅步骤 2 内）在窄入口体内零出现。
- 实现形态是「另立入口」，不是 `runChain(...)` 后再过滤——`grep resolveInstanceOwnCredential` 全仓只在定义处与两处调用点（`src/index.ts:407`、两份测试）出现。

### 要点 2：组合根改接与宽口径未被顺手改坏

| 位置 | 语义 | 证据 |
| --- | --- | --- |
| `src/index.ts:401-412` | `/state` 标记 → 窄口径 | `await resolveInstanceOwnCredential(instance, sourceDeps)`，只回 `resolution.configured` |
| `src/index.ts:227` | 取数面构造宽口径解析器 | `createCredentialResolver({...})` |
| `src/index.ts:328,337` | 取数面消费 | `keyResolver: createCredentialKeyResolver(credentialResolver)` / `credentialState({ resolver: credentialResolver })` |
| `src/behaviors/credential-state.ts:72` | 取数面实调宽口径 | `await deps.resolver.resolve(providerId)` |
| `src/behaviors/credentials.ts:476-485` | 宽口径签名与行为 | 仍 `runChain(..., explicitRefs:[ref])`，未改语义 |

`git grep -n resolveInstanceCredential HEAD -- src` 显示 HEAD 上该符号已存在且仅作为导出；本轮 diff 只在 `credentials.ts` 内把 `typeof instance.credentialRef === 'string' ? ... : ''` 抽成 `readInstanceRef`（两处共用），行为逐字相同。

### 要点 3：新用例的鉴别力（链路未截断）

| 场景 | 用例 | settings / amrProfile 可命中 | 断言 | 基线 |
| --- | --- | --- | --- | --- |
| ref 不可解析 + 路由发现可解析 → false | N2 `credentials-instance-own.spec.ts:94-108` | settings 下发 `KEY_ROUTED`（57-65 行）且缝内可解析 | `configured=false`，且 `settingsGet` 零调用 | 绿 |
| 同上，组合根真实装配 | R2 `state-instance-credentials.spec.ts:212-246` | `settingsWithRoutedRef`（42-45 行），`llm-pi-ai.providers.deepseek-official.apiKeyEnv=KEY_ROUTED` | `inst-a`(KEY_MISSING)=false，`inst-b`(KEY_ROUTED)=true；先断言 provider 级 configured=true（前提非空场） | 绿 |
| ref 不可解析 + AMR 有 controlKey → false | N3 `credentials-instance-own.spec.ts:110-131` | `amrProfile` 返回 `controlKey`（66 行） | 窄口径 false 且 AMR 调用数 0；同一实例走宽口径得 `configured=true / source=amr-profile`（反证口径差真实存在） | 绿 |
| 同上，组合根真实装配 | R3 `state-instance-credentials.spec.ts:248-292` | 真实写 `AMR_HOME/config.json`（254-258 行） | `openDesign.credential.configured=true` 前提下，实例标记仍 false | 绿 |
| ref 可解析 + 路由发现亦可解析 → true 且取自己的 ref | N5 `:145-152`、N1 `:76-92`、E10 `inst-own` `state-instances.spec.ts:341-377` | settings 同时下发 `KEY_ROUTED` | `ref='KEY_OWN'`、`value=OWN_SECRET`、`expect(res.value).not.toBe(ROUTED_SECRET)`；N1 另断言 `seamResolve` 只被问一次 | 绿 |
| 空 ref + 路由发现可解析 → false | N4 `:133-143`、E6 `state-instances.spec.ts:288-315` | settings / AMR 均可解析 | 三形态 false；`seamResolve`/`settingsGet`/`amrProfile` 全零调用 | 绿 |

基线实跑：`tests/behaviors/credentials-instance-own.spec.ts (5 tests)` / `tests/behaviors/state-instance-credentials.spec.ts (3 tests)` / `tests/routes/state-instances.spec.ts (10 tests)` 全绿，合计 933 passed。

### 变异红/绿表（每条实做、改完即还原）

| 变异 | 改法 | RC | 转红用例 | 判定 |
| --- | --- | --- | --- | --- |
| 基线 | 无 | 0 | — | 933 passed |
| MUT-A | 组合根改回宽口径：`index.ts` 的 import 与调用点 `resolveInstanceOwnCredential` → `resolveInstanceCredential` | 1 | R2、R3（2 failed \| 931 passed） | 鉴别力成立 |
| MUT-B | 窄口径内部退回 `runChain`：`resolveInstanceOwnCredential` 函数体替换为 `return runChain(deps, {providerId, explicitValue:'', explicitRefs:[ref]})` | 1 | N2、N3、E10、R2、R3（5 failed \| 928 passed） | 鉴别力成立（本轮核心判据） |
| MUT-C | 删 `api.ts:245` 的 `instances: (...?? []).filter(...)` 一行 | TC=2 | `api.ts(242,3) error TS2741: Property 'instances' is missing … but required in type 'StateView'` | F2 必填是硬的 |
| MUT-D | 窄入口改为「先取路由发现、再取自己的 ref」 | 1 | N1、N2、N4、N5、E10、R2（6 failed \| 927 passed） | 「取自己的 ref」鉴别力成立 |
| 还原后 | `python3` 反向替换 + `shasum -c` | TC=0 / TEST=0 / BUILD=0 | 933 passed | 零残留 |

补充：MUT-A 只有 R2/R3 转红而 N2/N3 仍绿，正说明两层各自钉住自己的面——N 套锁入口语义、R 套锁组合根接线；MUT-B 两层同时红，说明两层都真的走了窄口径实现（不是各自 mock 一个假的窄函数）。

### 还原证明

```
shasum -c /tmp/r22b-baseline.sha
src/index.ts: OK
src/behaviors/credentials.ts: OK
src/routes/state.ts: OK
src/shared/protocol.ts: OK
src/shared/types.ts: OK
src/client/behaviors/api.ts: OK
src/routes/shared/route-face.ts: OK
```

```
git diff --stat HEAD -- packages/dsh-cost-panel/src
 credentials.ts    | 56 +++++++++++++++-
 client/behaviors/api.ts | 22 +++++++
 index.ts          | 26 +++++++-
 routes/shared/route-face.ts | 12 +++-
 routes/state.ts   | 76 +++++++++++++++++++++-
 shared/protocol.ts | 40 +++++++++++-
 shared/types.ts   |  9 ++-
 7 files changed, 233 insertions(+), 8 deletions(-)
```

（与第一次记录的基线逐字相同：233 insertions / 8 deletions / 7 files。）

`git status --porcelain -uall`（还原后、本轮尚未写回执时）：

```
 M .kiro/specs/.../tasks.md
 M packages/dsh-cost-panel/src/{behaviors/credentials,client/behaviors/api,index,routes/shared/route-face,routes/state,shared/protocol,shared/types}.ts
 M packages/dsh-cost-panel/tests/client/behaviors/{api,store}.spec.ts
?? .kiro/specs/.../task-back/{impl-2.2.md,review-2.2.md}
?? packages/dsh-cost-panel/tests/behaviors/{credentials-instance-own,state-instance-credentials}.spec.ts
?? packages/dsh-cost-panel/tests/routes/state-instances.spec.ts
```

无任何变异残留（无临时探针文件、无 `.orig`、无未跟踪的变异脚本）。

### 要点 4：F2 落地与 fixture 未被削弱

- `src/shared/types.ts:223`：`StateView` 中 `instances: InstanceStateView[]`（**必填**，覆盖基类可选声明）。
- `src/shared/protocol.ts:190`：`StateResponse.instances?: InstanceStateView[]`（**仍可选**，旧 host 兼容）。
- `src/client/behaviors/api.ts:245`：`instances: (Array.isArray(value.instances) ? value.instances : []).filter(isInstanceStateView)` ——`?? []` 兜底在此；MUT-C 实测删掉即 TS2741。
- `tests/client/behaviors/api.spec.ts:40`、`store.spec.ts:33`：各只 +1 行 `instances: []`；`git diff HEAD -- <两文件> | grep -E '^-[^-]'` 输出为空 → **零删除行**，既有断言未削弱。
- `store.spec.ts:302-325`：新增一条 `normalizeStateView` 用例（旧 host 缺键 → `[]`；合法项透传；空 id / 未知 provider / 标记非布尔 / 非对象四项丢弃），属新增覆盖，不改旧断言。

### 门禁实测（本轮自跑，非采信控制器）

```
pnpm -C packages/dsh-cost-panel typecheck  → TC_RC=0
pnpm -C packages/dsh-cost-panel test       → TEST_RC=0  (Test Files 36 passed / Tests 933 passed)
pnpm -C packages/dsh-cost-panel build      → BUILD_RC=0
node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-cost-panel/{src,tests} → LINT_RC=0 (0 warnings, 0 errors, 91 files)
```

FMT 未跑：本仓无 prettier 依赖（见 `review-2.2.md` 同一结论）。

### 未重验项（按控制器指示）

- 上一轮已判成立的「四次变异转红 / 边界 / 红线 / 无实例形状」本轮不重验。
- F3（tasks.md 引述 design 原文）不属本轮范围；控制器已同步改 tasks.md 为窄口径，本轮仅核对改动文本与实现一致（`tasks.md:38-39` 已写明「只认实例 ref 这一级命中…也不因路由发现或 AMR 命中而改判」）。

### FYI（非阻断）

1. `src/index.ts:406-409` 给 `CredentialSourceDeps` 仍填了 `settings` / `amrProfile`，而 `resolveInstanceOwnCredential` 只读 `credentials`。类型上合法（`CredentialSourceDeps` 是四字段 Pick），行为无影响；若要更彻底地表达口径，可考虑窄入口改收 `Pick<CredentialSourceDeps,'credentials'>`，但那会波及测试构造，属可选清理。
2. `resolveCredentialMarks`（`state.ts:89-106`）仍有语法层前置门 + 入口内早返回的双重判据，但两处共用 `readInstanceRef` / `isCredentialRefName`（`credentials.ts:417,431`），无漂移风险；E6 也已钉住「前置门短路时判定面零调用」。
