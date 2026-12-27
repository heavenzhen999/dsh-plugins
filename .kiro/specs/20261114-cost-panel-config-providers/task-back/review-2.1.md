---
VERDICT: REJECTED
TASK: 2.1
RC: 0
EVIDENCE: task-back/review-2.1.log
---

## 结论摘要

- 门禁实测：TC_RC=0 / TEST_RC=0（33 文件 913 用例）/ BUILD_RC=0 / LINT_RC=0 / FMT_RC=0，与控制器报数一致。
- 零调用成立：`resolveInstanceCredential` 先 `isCredentialRefName` 后 `runChain`（credentials.ts:426-429），空/空白/非法 ref 在取缝之前返回；I1–I3 用 spy 断言 `resolve`/`get`/`amrProfile` 零调用，不是只断返回形状。
- provider 级行为保持：`observeServices()` 仍在步骤 0 之前且每次 resolve 都调（runChain:370）；「apiKey → 路由发现 → AMR」顺序与三处短路未变；`?? []` 对五个 id 恒不触发（表内恒有行，含两处 `[]`）；`serviceAvailability` 去强转后语义等价。
- 实例链口径一致：两级共用同一 `runChain`；第二级用实例 `sourceProviderId`（非写死 provider）；非 open-design 的 AMR 零调用由 I9 有效断言。
- 不回落 apiKey：确为类型层硬约束——`CredentialSourceDeps`（:324）无 `config`，文件内唯一 `deps.config` 在只被 `resolve()` 调用的 `readProviderRow` 里，实例链无运行时路径可达。
- 边界与既有用例：只改 credentials.ts + 新增 spec；credentials.spec.ts / credential-chain.spec.ts 原样未改。
- **驳回点**：I10「不回落 provider 级 apiKey」用的是**空 ref**，走早返回，`config` 在结构上不可能被调用，该断言恒真；对「合法 ref 未命中后不回落」这条明示降级口径零鉴别力（impl 回执却把它列为该口径的证据），属 kiro-review 检查 11 失败。

## 证据明细

### 1 零调用（评审重点 1）— 成立，附一处说明
- `credentials.ts:426` 取 `instance.credentialRef.trim()`，`:427` 非法/空即 `return { ...NO_CREDENTIAL }`，`runChain` 未进入，故三个缝的惰性 getter 都不被取。
- 测试鉴别力实测推演（I1，`settings` 有路由表）：若删掉 :427 的早返回，`readDiscoveredCredentialRef` 会调用 `settings.get` → `expect(get).not.toHaveBeenCalled()` 立即红。可见 I1–I3 对「不读 settings」有真鉴别力。
- 但 I1–I3 实例均为 `deepseek`，AMR 门控本就不进，`amrProfile` 零调用断言恒真、无鉴别力；真正的门控零调用由 I9（deepseek + 提供 amrProfile 替身）覆盖，有效。
- `credentials()` / `settings()` 两个 getter 未被 spy：若实现把取 getter 提前到判空之前，三条断言仍会全过。getter 不构成网络请求，不违反任务卡原文，故不计缺陷，列为 FYI。

### 2 provider 级无位移（评审重点 2）— 成立，三处微位移
逐点比对 diff 删除行与 runChain：
- 步骤 0 仍是 `row.apiKey`（trim 后判空）+ `source:'explicit-key'`，未在它之前插入任何一级。
- `observeServices()` 从 `readProviderRow` 之后、步骤 1 之前 → 移到 `runChain:370`（仍是步骤 0 之前），且 `resolve` 每次都传 `observeServices`，时机不变。
- 步骤 2/3 的短路条件逐字相同：`discovered===null || tried.has(...)` → continue；AMR 仍 `providerId==='open-design'` 门控。
- 微位移 A：`routesOf` 的 `?? []` 在注入 `discoveryRoutes` 返回 `undefined` 时，把改造前的 `for...of undefined` 抛 `TypeError` 变成静默空表。五个 id 恒有行，正常路径零影响。FYI。
- 微位移 B：`deps.discoveryRoutes`/`deps.amrProfile` 从构造时求值改为每次 `runChain` 现取（:349、:355）。现仓内 src 无这两项注入点，运行时无差异，且更贴合「惰性现取」。FYI。
- 微位移 C：`serviceAvailability` 去 `as CredentialResolverDeps` 后，`Pick<'credentials'|'settings'>` 结构可赋给 `Pick<'credentials'>`，语义未变。确认无位移。

### 3 实例链降级口径（评审重点 3）— 成立
- 第二级用 `run.providerId = instance.sourceProviderId`（:429），不是写死的 provider；实例只记 `sourceProviderId`，与 design「内部仍走三级链」一致。I6 用 `sourceProviderId:'openrouter'` + openrouter 路由表证伪了「沿用 deepseek」。
- 第三级门控对非 `open-design` 零调用：I9 有效（提供 amrProfile 替身 + 断言 `not.toHaveBeenCalled()`）。
- I7 名不副实：「发现面与实例引用同名」用例里第一级就命中，走的是短路，`tried` 跨级去重分支（实例 ref 未命中 + 发现面同名）无覆盖。Suggestion。

### 4 不回落 apiKey（评审重点 4）— 类型层成立
- `CredentialSourceDeps`（:324-327）只 Pick `credentials|settings|discoveryRoutes|amrProfile`，`resolveInstanceCredential` 与 `runChain` 形参都是它，函数体内无 `deps.config` 访问。
- 全文件 `deps.config` 仅出现在 `readProviderRow`（形参完整 `CredentialResolverDeps`），其唯一调用点 :291 在 `resolve()` 内，实例链不可达。不是靠注释。
- 结构类型下调用方可传超集对象（I10 即用 `deps as CredentialSourceDeps` 传了含 `config` 的对象），运行时防线只能靠断言——而这条断言失效（见驳回点）。

### 5 边界（评审重点 5）— WITHIN
`git status --porcelain -uall` 只有 `M src/behaviors/credentials.ts` 与 `?? tests/behaviors/credentials-instance.spec.ts`；未碰 client/routes/tools/balance/harness-providers/config/shared，也未改 `credential-state.ts`（本任务不需要）。

### 6 既有用例（评审重点 6）— 未削弱
`git status` 对 `credentials.spec.ts` / `credential-chain.spec.ts` 为空；二者在 913 用例里全绿（18 + 12）。

### FINDINGS
1. **Important**｜`tests/behaviors/credentials-instance.spec.ts:219-231`（I10）：`makeInstance({ credentialRef: '' })` 走 `:427` 早返回，`config` 结构上不可能被调用，`expect(config).not.toHaveBeenCalled()` 恒真。目标口径「合法 ref 未命中后不回落 provider 级 apiKey」在本套件无任何可证伪证据；**实测（reviewer 亲自注入）**：在 `resolveInstanceCredential` 里 `source==='none'` 时经 `as any` 读 `config().providers[sourceProviderId].apiKey` 并回落，`pnpm exec vitest run` 仍 `913 passed (913)`、RC=0（注入后已恢复，文件指纹与注入前一致）。即：整条「明示降级」口径在现有套件里零鉴别力，违反 kiro-review 检查 11。
2. **Suggestion**｜I7（:172-183）标题称「同名不重复问同一个键」，实际断言是第一级短路；`tried` 的跨级去重（:378 集合在步骤 1 与步骤 2 间复用）无覆盖。
3. **Suggestion**｜I1–I3 的 `amrProfile` 零调用断言在 deepseek 实例上恒真；建议把无鉴别力断言移到提供 AMR 替身的非 open-design 用例（I9 已覆盖，可删冗余或在注释里标注）。
4. **Suggestion**｜`:412` 注释「**永不抛错**」过强：`instance` 为 null 时 `instance.credentialRef` 抛 `TypeError`，与既有 `resolve()` 口径并不等价；建议收窄为「缝抛错不冒泡」。
5. **Suggestion**｜I11 标题与 spec 头注释写「四个缝」，实例级依赖面只有三个缝（credentials/settings/amrProfile）。
6. **FYI**｜实例级 `explicit-key` 命中时 `ref` 为该实例键，provider 级 `explicit-key` 的 `ref` 恒为 `null`；`credential-state.ts:29` 注释口径（「explicit-key = 无 ref」）在 2.2 接线时需同步。
7. **FYI**｜实例级不传 `observeServices`：若后续实例级取代 provider 级成为唯一调用方，`onServiceAvailable` 一次性就绪钩子将永不触发；2.2 接线时需保留一条 provider 级或显式补调。

### REMEDIATION（必需的只有第 1 条）
把 I10 的实例改为**合法但未命中的 ref**（如 `credentialRef: 'UNSET_OWN_KEY'`，`values` 不含该键，`config` 仍提供 `providers.deepseek.apiKey`），断言 `res` 为 `{ref:null,value:null,source:'none',configured:false}` 且 `expect(config).not.toHaveBeenCalled()`；空 ref 那一半可另留一条同形用例。改完后重跑上面的注入实验，该用例必须转红才算合格。其余为 Suggestion/FYI，可在本任务内顺手修注释（第 4、5 条）或留给 2.2。
