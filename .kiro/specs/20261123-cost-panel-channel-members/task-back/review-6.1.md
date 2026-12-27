---
VERDICT: APPROVED
TASK: 6.1
---

## 核查摘要

- 边界：仅改 `tests/**`（2 改 + 1 新），`src/**`、`tasks.md` 零改动；无 `any`/`TODO`/`FIXME`、无 `it.skip`/`.only`；文中 `sk-*` 均为测试替身。
- 链路真串联：真实 `apply()` + 真实路由 handler + 真实 scheduler/registry + 真实 client 投影函数（`stripReadoutOf`/`stripReadingOf` 从 `src` import），仅宿主缝（settings/credentials/configEditor）与 `fetch` 为替身；未替换核心装配、未在测试里重算。
- 两可观察项可判别：两通道同方案 `opencode-go`、端点/凭据各自（`alpha.test`/`beta.test`），rolling 30 vs 45、档位 hot vs normal，另有「换阈值才转 hot」交叉判别；删乙后 `requests` 只剩甲一条，乙 `disabled`/`fetchedAt=0`/无 windows。
- 基线核对（失败清单集合比对 `impl-5.3.log` → `impl-6.1.log`）：51→44，消失恰为 apply(2)+credential-chain(5)，新增 0；typecheck 15→15 且逐文件分布相同（`src/index.ts`1、`route.ts`4、`tests/routes/*`10）。
- 7 条红点修在根因：端点改由通道提供（`design.md:261`）、断言锚点改到「通道与方案同名」旧行；无删例、无放宽，B1 反增 `instances[0].quota.status==='ok'` 的断言。
- 剩余 44 条全在 `tests/routes/*` 的「五家固定顺序 / `activePanels` / 旧 provider 前提」面，归 6.3 可接受（`instances(1)`、`state-credential-follow(2)` 略宽于 6.3 票面措辞，建议 7.1 复核）。
- 待裁决 ① 与 ② 均属实（措辞见下），同属旧配置/无实例兼容面 → 归 6.2，7.1 兜底；不属本票（本票只测试面），不影响判定。

## 发现明细

### 链路是否真串联（是）

- 装配：`boot()` 调真实 `apply(ctx, cfg)`；`createWebServerStub` 只承载 apply 注册的真实 handler，`routeFor` 按 URL 取真实 `WebRoute.handler`；scheduler 由 apply 启动、未注入取值器；`fetch` 是唯一网络替身，请求记录同时带 URL 与 `Authorization`，证明端点与凭据各自取自通道。
- 三处装配点均真实经过：① `/state` 单组装点——候选、不可选、实例损坏判定同源（删除通道后候选表只剩甲、乙不在任一表，并集恒等于 `activeChannels`）；② 调度取数——`POST /refresh` 真实触发两请求，删乙后零请求；③ 实例投影——`/state.instances` 的 `quota` / `thresholds` / `broken` 由 host 投影给出，未在测试内重算。
- 卡片面：`stripReadoutOf` + `stripReadingOf` 直接 import 自 `src/client/**`（`instance-strip-card.tsx:229` 同款调用形），tone 判据来自真实渲染函数。
- 替身面仅 4 处且均为宿主缝：settings、credentials（resolve/describe）、configEditor（只把产出的 `configProviders` 写回 `apply()` 在用的配置引用，与 `instances-integration.spec.ts` 同款，文件头已声明该边界）、fetch。

### 两条可观察项（可判别）

- 同方案两通道互不影响：`alpha.rolling=30 < 40 → hot`、`beta.rolling=45 ≥ 10 → normal`，两侧数值与档位都不同；`crossed`（乙读数 + 阈值 50 → hot）钉死「档位不是同一份阈值算两遍」。
- 删一条只它转损坏：`delete routes[CH_BETA]` 后 `requests` 恰为 `[{alpha/usage, Bearer alpha}]`（零请求是本轮可判别结论，非「整轮没跑」），乙 `broken=true` / `disabled` / `fetchedAt=0` / 无 windows、甲 `broken=false` 且读数 30 照旧，乙同时从候选与不可选两表消失。

### 7 条红点逐条核对（修在根因，未放宽）

1. apply「设置区不注册…」：原断言为 `balances every no-credentials`，新链路先撞端点门 → `error/no-endpoint`（`registry.ts:122` 端点判定先于 `:127` 凭据）；只更换失败原因，`fetchMock 零调用` 保留；`no-credentials` 覆盖未丢（`scheduler.spec.ts:443`、`balance.spec.ts:233`、`credentials-by-channel.spec.ts`）。
2. apply「N1+N8」：仅补 `llm-pi-ai.providers.deepseek.baseURL`（端点来源改由通道，`design.md:261`），`fetch ≥1` 与缓存断言原样。
3. B1：改走实例形态（`deepseek-official` + 方案 `deepseek`），断言未减，另加 `instances[0].quota.status==='ok'`。
4. M2 / 5. M3：断言目标由 `deepseek` 旧行改到与方案同名的 `command-code` 旧行，`ref/source/writable/masked/usable` 逐项仍在；这是把 ② 的现状先钉住、待 6.2 裁决，非删断言——② 落地时这两条必须同步改。
6. I1：补 `open-design` 通道端点（方案默认端点已按设计取消）。
7. I2：除 `open-design` 零请求外另备 `openrouter` 证明整轮在跑（`requests.length>0` 仍在），比原用例更严格。

### 重点核其余

- 卡片署名：本票 e2e **未**断言卡片标题显示通道标识（只断言 `label`、quota、thresholds、tone）；实例有 `label` 时 `instanceDisplayName` 走 label 分支，署名逻辑即使坏掉该用例也不会红。署名已由 5.3 的 `tests/client/channel-label-display.spec.tsx`（「同一方案的两条通道标题不同」「不拿方案品牌名顶替」）判别性钉住，且不在本票 `_Requirements: 1.1,1.4,3.1,3.2` 范围内 → Suggestion：e2e 增一行 `instanceDisplayName` 断言以闭合链路末端。
- 待裁决 ①：属实，措辞应改为「无同名通道即 `no-endpoint`」——`balance-scheduler.ts:531` 的 `binding = { channelId, scheme: channelId, baseUrl: channelBaseUrlOf(active, channelId) }`，方案名当通道名查端点；命名恰好相同的通道仍可解析。归属 **6.2**（旧配置/无实例兼容面），7.1 兜底复核。
- 待裁决 ②：属实——`routes/state.ts` 的 `buildProviderState(providerId, …)` 用 `providerId` 当通道 id 进凭据链；它只在「通道与方案同名」的旧配置前提下成立，正与 6.2 票面前提一致 → 归属 **6.2**。不属 6.3（6.3 只对齐下游额度路由契约）。
