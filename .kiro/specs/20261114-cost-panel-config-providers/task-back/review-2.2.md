---
VERDICT: REJECTED
TASK: 2.2
RC: 1
EVIDENCE: task-back/review-2.2.log
---

## 结论摘要

1. 门禁自跑全绿：TC / BUILD / TEST（924 passed，35 files）/ LINT 均 RC=0；FMT 未跑（本仓无 prettier 依赖，见日志）。
2. 四次变异全部转红（MUT-1/2/3/4 各 RC=1），补测 MUT-5 亦红：E3/E4/E5/E8/R1 确有鉴别力，不是恒真断言。
3. **但首要判据被别的来源冒充**：实例 `credentialRef` 填了不可解析的名字时，标记仍可能为「已配置」——实测两条通路（见 F1）。
4. 现有测试对该冒充**零鉴别力**：两套 spec 的 `settings` / `amrProfile` 一律不可用，场内没有任何用例构造「ref 不可解析 + 发现级/AMR 可解析」，把实现改成「发现级也算」照样全绿。
5. 边界干净：只动票面声明的 5 个 src 文件 + 2 个新 spec；未碰 `src/client/**`、`src/tools/**`、`balance*` / `harness-providers` / `config` / `shared/{config,types}`。
6. 红线通过：`InstanceStateView` 无值字段，`buildInstanceState` 只透传实例字段 + 布尔，`index.ts` 只回 `resolution.configured`；E9 / R1 双断言无明文、无 `apiKey`。
7. 无实例形状通过：E1 断言 `instances === []` 且为数组（键恒在）。
8. 另需控制器裁决两点：`instances` 可选性的取舍（F2）、票面引述的 design 原文与 design.md 实际文本不符（F3）。
9. 无 TBD/TODO/FIXME 新增；无硬编码真实密钥（测试内 `sk-…` 为替身假值）。

## 证据明细

### F1（Critical）标记被 provider 级发现与 AMR 冒充，违反任务 2.2「标记只由凭据引用是否可解析决定」

机制：`src/index.ts:392-412` 的 `getInstanceCredentialConfigured` 直接 `await resolveInstanceCredential(...)`，
而 `src/behaviors/credentials.ts:455` 的该入口把 `explicitRefs:[ref]` 交给 `runChain`——`runChain` 在步骤 1
（实例自己的 ref）未命中后**继续走步骤 2 路由发现（`llm-deepseek.apiKeyEnv` 等）与步骤 3 AMR**，任一级命中即
`configured:true`。于是「引用解析不了」并不等于「标记为未配置」。

临时探针实测（spec 写完即删，`git status` 已核无残留）：

| 探针 | 构造 | 实测 |
| --- | --- | --- |
| P1 | 实例 ref=`KEY_MISSING`（缝里无）+ 宿主 `llm-deepseek.apiKeyEnv=KEY_ROUTED`（缝里有） | `credentialConfigured = true`，`credentialRef = KEY_MISSING` |
| P2b | 实例 ref=`KEY_MISSING` + AMR `controlKey` 存在（open-design） | `resolveInstanceCredential` → `configured=true, source=amr-profile, ref=null` |
| P3 | 实例 ref 为空 + 路由发现可解析 | `false`（语法前置门兜住，需求 2.4 不漏报） |

P1 是真实可达路径：组合根 `settings: () => settingsService()` 读的就是宿主 `ctx.get('settings')`，用户只要在
DSH 侧配过 `apiKeyEnv`，一张**填错参考名**的实例卡就会显示「已配置凭据」，需求 2.4 的警示语义被掩盖，
而取数届时仍会失败（余额空 + 损坏态叙述矛盾）。这同时使「每条实例标记反映它自己的凭据」失效——
P2b 里命中的 ref 是 `null`，与实例填的名字毫无关系。

为什么测试抓不到：`tests/routes/state-instances.spec.ts:97-99` 与 `tests/behaviors/state-instance-credentials.spec.ts:87-94`
都把 `settings()` 置为 `undefined`、`amrProfile()` 置为 `null`，链路被人为截断成「只剩实例自己的 ref」。
E3/E4/E5 因此只证明了「缝里有没有这个名字」，没证明「标记只取这个名字」。判定面任何**更宽**的实现
（当前这版即是）在场内都是绿的。

整改方向（二选一，须控制器裁 spec）：① 判定面只认该实例 ref 的解析结果（步骤 1 命中才算已配置，
`resolveInstanceCredential` 另出一个 `onlyOwnRef` 语义，或判定面改用窄口径入口）；② 若产品上确实要
「回落也算已配置」，则任务 2.2 的「只由引用是否可解析决定」需要改口径，并补一条钉死回落优先级的用例。
无论哪条，都必须补一条**场内容鉴别力**用例：ref 不可解析 + 发现级/AMR 可解析 → 断言具体期望值。

### F2（Important，交控制器裁决）`instances` 可选性

`src/shared/protocol.ts` 把 `StateResponse.instances` 声明为 `instances?: InstanceStateView[]`，
理由是 `normalizeStateView` 声明必填会 TS2741。host 组装点恒下发（E1 已证），故运行时契约不弱；
但**类型面**上 client 侧读 `state.instances` 需处处 `?? []`，与「状态视图固定包含实例集合」的意图不一致。
建议：`StateResponse` 保持可选（旧 host 兼容），`StateView`（extends 之）覆盖为必填 `instances: InstanceStateView[]`，
`normalizeStateView` 用 `?? []` 兜底——这样 host 类型面是硬的、兼容面留在归一函数。评审者未改代码，请控制器裁决。

### F3（Important，票面与文档不符，需控制器确认）「design 说状态视图固定包含实例集合」

`design.md` 全文无此句。查证结果：`design.md:104` 只写 `store.ts`「state 增 `instances`」；
「固定包含」这一措辞出现在 `tasks.md:49`，且其主语是**任务 3.2 的 provider 候选列表**，不是实例集合。
故 F2 的取舍不能引 design 作为硬约束——design 对 `instances` 的必填/可选未表态。规格缺口在此，
由控制器决定是否补一句到 design。

### 变异结果表（每条实做、改完即还原；还原后 `git diff -- src | shasum` 与基线逐字相同）

| 变异 | 改法 | RC | 转红用例 | 判定 |
| --- | --- | --- | --- | --- |
| MUT-1 | 标记 = 「ref 非空即为已配置」（跳过判定面） | 1 | E3 E4 E5 E7 E8 R1（6 failed / 4 passed） | 有鉴别力 |
| MUT-2 | 标记改从余额快照反推（`status==='ok'` 即已配置） | 1 | E3 E4 E5 E8 E9 R1（6 failed / 4 passed） | 有鉴别力 |
| MUT-3 | 组合根不接线（删 `getInstanceCredentialConfigured` 注入 → 全 false） | 1 | R1（1 failed / 9 passed） | 有鉴别力，但仅单点依赖 |
| MUT-4 | 去掉单实例 try/catch（一失败污染全批） | 1 | E8（1 failed / 9 passed） | 有鉴别力 |
| MUT-5（补） | 删组装点语法前置门 | 1 | E6（1 failed / 9 passed） | 有鉴别力 |

无「零鉴别力的断言」：票面点名的四条变异全部转红。F1 的问题不是断言恒真，而是**断言覆盖面**缺一条
（判定面更宽时无处可红）。

### 机械检查

- 门禁：`pnpm -C packages/dsh-cost-panel typecheck` RC=0；`build` RC=0；`test` RC=0（35 files / 924 tests）；
  `oxlint --config .oxlintrc.json src tests` RC=0（0 warnings / 0 errors / 90 files）。FMT 未跑：仓内无 prettier
  依赖，`npx prettier` 因 `~/.npm` 缓存权限失败（本机已知），故「FMT RC=0」这一项**本评审未复核**。
- 占位标记：diff 内 `TBD|TODO|FIXME|HACK|XXX` 零命中。
- 密钥：`src` 侧 `sk-[a-z0-9-]{12}` 零命中；两套 spec 的 `sk-instance-*` 是替身假值，用于反证不外流。
- 边界：`git status --porcelain -uall` 只列 5 个 src 改动 + 2 个新 spec + `impl-2.2.md`，全部在票面声明面内；
  `src/client/**`、`src/tools/**`、`src/behaviors/{balance*,harness-providers,config}.ts`、
  `src/shared/{config,types}.ts` 均未出现在改动面。
- 红线（人工核）：`InstanceStateView` 字段集 = id/label/sourceProviderId/kind/credentialRef/thresholds/credentialConfigured，
  无值字段；`buildInstanceState` 只搬实例字段 + 布尔；`route-face.ts` 的缝签名是 `boolean | Promise<boolean>`；
  `index.ts` 只回 `resolution.configured`，`value` 未出链。E9 与 R1 各自断言 `not.toContain(明文)` 且 `not.toMatch(/apiKey/i)`。
- 无实例形状：E1 `Array.isArray(state.instances)` + `toEqual([])`，键恒在（`config.configProviders ?? []`）。
- RED 阶段：回执 `impl-2.2.md:20` 有 RED 节（实现被摘除后新 spec 失败），与验收标准相关 → VERIFIED。

### 一句话

机制与接线都在位、变异可红、红线干净，但「已配置」标记实际由三级链的回落级决定而非实例自己的 ref，
且现有测试对该冒充零覆盖——按 Critical 拒收。
