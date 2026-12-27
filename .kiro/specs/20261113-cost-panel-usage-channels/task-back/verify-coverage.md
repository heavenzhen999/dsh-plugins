---
STATUS: DONE
TASK: verify-coverage
RC: 0
EVIDENCE: task-back/verify-coverage.md
---

## 覆盖统计

- 判定总数 **37** 条（requirements.md 实际 37 条；派发单写「30 条」与文件不符，此处以文件为准：需求 1=4、2=8、3=6、4=8、5=4、6=3、7=4）。
- **COVERED 37 / PARTIAL 0 / GAP 0**。
- GAP 清单：无。
- 边际说明（判定仍为 COVERED，但证据是机制级而非逐例，建议后续补测）：1.1 的 UI 抽验只渲染了 `command-code` 卡（`open-design` 由 `PANEL_PROVIDERS`/`PROVIDER_LABELS` 同机制覆盖）；4.4 只实测「仅周窗」，「仅 5 小时窗」走同一 `percentByWindow` 部分键路径未单测；3.6 的「不 spawn / 不读 cookie」是结构证据（`amr-config.ts` 只 import `node:fs`/`node:os`/`node:path`）；7.2 无单测可度量，证据为依赖清单 diff + 仓库门禁。
- 新鲜证据：`pnpm -C packages/dsh-cost-panel test` RC=0（30 文件 / 857 用例）；`pnpm check:all` RC=0（9 项全绿，含 check:repo / check:standards / typecheck）。

## 需求覆盖矩阵

| 需求编号 | 验收要点 | 实现位 | 测试位 | 判定 |
| --- | --- | --- | --- | --- |
| 1.1 | 两家各一张独立通道卡 | `src/client/components/panels/view.ts:98`（成员=全部可用 provider）+ `src/shared/types.ts:22-28` | `tests/client/components/panels/panels.spec.tsx:786`；`tests/behaviors/balance/balance.spec.ts:85` | COVERED |
| 1.2 | 既有三家顺序不变、新增追加 | `src/shared/types.ts:20-28`（`PANEL_PROVIDERS` / `PROVIDER_LABELS:39-45`） | `balance.spec.ts:85-91`；`tests/behaviors/scaffold.spec.ts:83` | COVERED |
| 1.3 | 五家各自独立快照、互不影响 | `registry.ts:169-180`（`Promise.allSettled`） | `balance.spec.ts:440-455`；`tests/behaviors/scheduler.spec.ts:126-146` | COVERED |
| 1.4 | 无凭据 → 既有「未配置凭据」形态 | `registry.ts:142-145`；`credentials.ts:307-315` | `tests/behaviors/credential-chain.spec.ts:475`（零请求+未配置凭据）；`panels.spec.tsx:1221` | COVERED |
| 2.1 | 5h/周窗百分比与重置时间 | `command-code.ts:43-75`（`percentByWindow`/`resetsAt`） | `command-code.spec.ts:94,213` | COVERED |
| 2.2 | 解 `data` 信封 | `command-code.ts:81-86` | `command-code.spec.ts:123` | COVERED |
| 2.3 | cap 非正、值不可解析 → 省窗 | `command-code.ts:89-98` | `command-code.spec.ts:176` | COVERED |
| 2.4 | 部分窗可解析只显示部分 | `command-code.ts:52-56` | `command-code.spec.ts:164,176` | COVERED |
| 2.5 | 全窗无效 → 请求失败 + 既有原因 | `command-code.ts:59-61`（`no-usage-windows`） | `command-code.spec.ts:255,270` | COVERED |
| 2.6 | 恒不显示月窗 | `command-code.ts:34-37`（`WINDOW_KEYS` 无 monthly） | `command-code.spec.ts:213` | COVERED |
| 2.7 | 401/403 → 凭据无效 | `http.ts`（`BalanceHttpError`）+ `adapter.ts:68-71` | `command-code.spec.ts:288,303` | COVERED |
| 2.8 | 5xx/超时/网络 → 请求失败且下轮重试 | `adapter.ts:68-71`；失败视图 `fetchedAt:0` | `command-code.spec.ts:308,317,326`；`scheduler.spec.ts:164,197` | COVERED |
| 3.1 | prod 档案作凭据 | `amr-config.ts:119-140`；`credentials.ts:307-313` | `tests/behaviors/amr-config.spec.ts:71`；`credential-chain.spec.ts:319` | COVERED |
| 3.2 | 文件缺失/非 JSON/无 prod → 未配凭据且零请求 | `amr-config.ts:119-140`（归一 null）；`credentials.ts:309-313` | `amr-config.spec.ts:137-151`；`credential-chain.spec.ts:475` | COVERED |
| 3.3 | 多档无 prod 不任选 | `amr-config.ts:126`（只取 `profiles.prod`） | `amr-config.spec.ts:169` | COVERED |
| 3.4 | `AMR_HOME` 覆盖目录 | `amr-config.ts:72-76`（`resolveAmrHome`） | `amr-config.spec.ts:212,218,227,231,241,249` | COVERED |
| 3.5 | 运行期更新下轮重读 | `amr-config.ts` 无缓存；`credentials.ts:262,310` 每周期现调 | `amr-config.spec.ts:260-313`；`credential-chain.spec.ts:377` | COVERED |
| 3.6 | 只读两字段、不 spawn、不读 cookie | `amr-config.ts:19-21`（仅三内建模块）、`:128-129`（字段白名单） | `amr-config.spec.ts:71,316` | COVERED |
| 4.1 | 先工作区后取窗、同一控制密钥 | `open-design.ts:62-79` | `open-design.spec.ts:143,163,175` | COVERED |
| 4.2 | 按 `durationSeconds` 认窗 | `open-design.ts:36-39,161-165` | `open-design.spec.ts:190` | COVERED |
| 4.3 | 重复时长 → 请求失败 | `open-design.ts:166-167,91-93` | `open-design.spec.ts:250,271` | COVERED |
| 4.4 | 只显示实际存在的窗 | `open-design.ts:96-112` | `open-design.spec.ts:215`；`panels.spec.tsx:786` | COVERED |
| 4.5 | 上限非正/额度非整数 → 省窗 | `open-design.ts:180-197`（`parseCredits`） | `open-design.spec.ts:289,302,313` | COVERED |
| 4.6 | `workspaceId` 不等 → 失败且不展示窗口 | `open-design.ts:82-85` | `open-design.spec.ts:383,397` | COVERED |
| 4.7 | 不显示月窗与钱包余额 | `open-design.ts:30,143-148`（不读 `balanceUsd`） | `open-design.spec.ts:127-128` | COVERED |
| 4.8 | 无币种形态（只显示百分比） | `open-design.ts:113`（`okView(id, null, …)`） | `open-design.spec.ts:127`；`panels.spec.tsx:786` | COVERED |
| 5.1 | 单家失败只影响该卡 | `registry.ts:169-180` | `balance.spec.ts:440`；`scheduler.spec.ts:126` | COVERED |
| 5.2 | 不显示推测百分比 | `command-code.ts:59-61`；`open-design.ts:96-98` | `command-code.spec.ts:255`；`open-design.spec.ts:446` | COVERED |
| 5.3 | 密钥不明文出日志/错误/面板 | `amr-config.ts:136-139`；`credentials.ts:307-313`；`adapter.ts:67-71` | `balance.spec.ts:473`；`command-code.spec.ts:288`；`credential-chain.spec.ts:417` | COVERED |
| 5.4 | 密钥只用于当轮鉴权、不持久化 | `credentials.ts:307-313`（只入 `value`）；`amr-config.ts` 不落盘 | `amr-config.spec.ts:316`；`credential-chain.spec.ts:319,417` | COVERED |
| 6.1 | 设置卡项目集合与 Open Code Go 一致 | `provider-panel.tsx:176-181,248-262` | `settings.spec.tsx:576`（P3b）、`:553`（quota 仅 opencode-go） | COVERED |
| 6.2 | 按类别判定、不按 provider 名特判 | `provider-panel.tsx:176`（`PROVIDER_KINDS[id] === 'percent'`） | `settings.spec.tsx:576`；`balance.spec.ts:122-126` | COVERED |
| 6.3 | 低额提示同一套样式 | `view.ts:188-198,392-400`（零改动，剩余<阈值即标橙） | `panels.spec.tsx:786`（`data-low=true`） | COVERED |
| 7.1 | 已知限制登记（私有端点+未真机验证） | `docs/limits/cost-panel.md:15,33` | `scripts/check-repo.mjs:1076-1086`（`R-2-CM-PKG-6` 节存在性；check:repo RC=0） | COVERED |
| 7.2 | 零新增第三方运行时依赖 | `package.json` `dependencies` 仅 `@deepseek-ai/schemastery`（未变） | `git show e479298 -- packages/dsh-cost-panel/package.json`（仅 version 行）；`check-repo.mjs:150-155`（`R-1-CM-RT-9`）；`pricing-table.spec.ts:25` | COVERED |
| 7.3 | 测试目录镜像源码目录 | `tests/behaviors/amr-config.spec.ts`、`tests/behaviors/balance/command-code.spec.ts`、`tests/behaviors/balance/open-design.spec.ts` | 三份文件均存在且随包全量通过（857 用例 RC=0） | COVERED |
| 7.4 | 版本 lockstep 五处 + README 通道数量 | `package.json:3` / `src/version.ts:12` / `README.md:3` / `docs/limits/cost-panel.md:3` 均 `0.7.0`；`README.md:6,56-63` 五家口径 | `tests/version.spec.ts:17-28`（含 `'0.7.0'` 字面量回归）；`check-repo.mjs:920-921`（`R-2-CM-DEP-2`） | COVERED |

## 跨任务集成一致性

### 1. `PROVIDER_KINDS`（1.1）→ registry `kind`（4.1）→ `isPercentChannel`（4.3）：CONSISTENT（同源，无字面量漂移）

- 唯一真源 `src/shared/types.ts:67-73`：`command-code`/`open-design` 均为 `'percent'`，键集 `Record<PanelProviderId, ProviderKind>` 全键强制。
- registry 五项 `kind` 全部写 `PROVIDER_KINDS.<id>`（`registry.ts:44,50,56,62,68`），本文件零 `'percent'` 字面量；`ChannelSpec.kind` 类型为 `ProviderKind`（`:29`）。
- 设置卡 `provider-panel.tsx:176` 读 `PROVIDER_KINDS[id] === 'percent'`，单一使用点覆盖低额阈值与进度维度（`:248` 起一个块）；`isQuotaToolChannel`（`:179`）仍按名字判 `opencode-go`，属 quota 三行的既有专属面，不涉类别漂移。
- 全仓搜索无第二处 `=== 'percent'` 的 provider 名特判（仅 `registry.ts:138` 的 `kind === 'unsupported'` 状态分支）。
- 测试双钉：`balance.spec.ts:122-126`（逐家 `kind === PROVIDER_KINDS[id]`）+ `settings.spec.tsx:576`（按类别出/不出设置项）。
- 备注：design.md:454 写作 `kind: PROVIDER_KINDS[providerId]`，实现用逐键下标形式（`PROVIDER_KINDS['command-code']`），语义等价、同为常量引用，不算偏离。

### 2. `readAmrProfile`（2.1）→ credentials 第三级（4.2）→ open-design 端点回落（3.2）：CONSISTENT（归一化幂等、空值语义一致）

- 归一化：`readAmrProfile` 返回前把 `apiUrl` 去尾斜杠（`amr-config.ts:132`）、`controlKey` trim（`:129`）；`open-design.ts:125,128` 对显式配置与档案地址再 `stripTrailingSlash`（幂等）；`credentials.ts:311` 对 `controlKey` 再 `trim()`（幂等）。三处对「尾斜杠 / 首尾空白」的处置同向且幂等。
- 空值语义：档案要求 `apiUrl` 与 `controlKey` 同时非空，缺一即整体 `null`（`amr-config.ts:130-133`，与 design.md:311 后置条件逐字一致）。于是「只有 key 没端点」不会半可用：credentials 侧读不到 key → `no-credentials` 零请求；适配器侧读不到 `apiUrl` → 回落默认端点。两侧同源于同一个 `null`，不会出现「有 key 却打错端点」。
- 空 `AMR_HOME`（纯空白）视为未设置、不把目录解析到 cwd（`amr-config.ts:74`），单点实现，三处共用。
- 端点优先级实现 = design.md:367 逐字一致：`ctx.spec.baseUrl`（显式配置，去斜杠）→ 档案 `apiUrl` → `ctx.baseUrl`（registry 已归一为默认端点）；`ctx.spec.baseUrl` 为空白时按空处理继续回落（`open-design.ts:124`）。
- 观测项（非矛盾）：凭据链与适配器**各读一次文件**（`credentials.ts:310` 与 `open-design.ts:137`），design.md:195 已明确这是为保持 `KeyResolver`/`AdapterContext` 契约零改动的刻意取舍；极端情形（两次读之间文件被改写）会表现为 key 与端点来自不同代配置，降级为 `unauthorized`/`error`，不崩、不展示错误数值。

### 3. `BalanceView`/`WindowUsage` 形状（3.1 与 3.2 两适配器产出）：CONSISTENT（币种 null、月窗不写、钳位同式）

- 币种：两处都调 `okView(id, null, ctx.now(), fields)`（`command-code.ts:71`、`open-design.ts:113`），`BalanceView.currency === null`（4.8/2.x 的「无币种」口径统一）；测试 `open-design.spec.ts:127` 与 `command-code.spec.ts:228` 双钉。
- 月窗：CC 的窗口映射表只有 `['rolling','fiveHour']`/`['weekly','weekly']`（`command-code.ts:34-37`）；OD 的 `OpenDesignDimension = Extract<WindowDimension,'rolling'|'weekly'>`（`open-design.ts:30`）在类型面就无法写 `monthly`。两者均「不写 monthly 键」（需求 2.6 / 4.7）。
- 单窗形状：两处都只产出 `{ percentUsed }` 或 `{ percentUsed, resetsAt }`（`command-code.ts:97`、`open-design.ts:173`），符合 `WindowUsage`（`types.ts:111-116`）。
- 钳位口径：两处 `clampPercent` 实现逐字同式 `Math.min(100, Math.max(0, v))`（`command-code.ts:101-103`、`open-design.ts:200-202`），百分比统一 `used / limit * 100`。
- 主维度回填：CC `ctx.dimension ?? 'rolling'` 后直接取键（monthly 无键 → 不回填，`command-code.ts:64-70`）；OD 显式排除非 rolling/weekly 的维度并注释「不得误判为 rolling」（`open-design.ts:103-107`），测试 `balance.spec.ts:359-383` 覆盖 `dimension=monthly`。
- 观测项（非矛盾，按需求有意分叉）：数值解析严格度不同——CC 用 `parseAmount`（`parseFloat`，`"12.5abc"` 会读成 12.5，`adapter.ts:53-60`），OD 用 `parseCredits`（仅 `/^\d+$/` 且安全整数，`open-design.ts:191-197`）。需求 2.3 只说「无法解析为数值」，4.5 明确要求「按整数解析」，故属需求级差异；但同一份 `percentByWindow` 在两家的数值可信度口径不同，维护者需知悉。

### 4. `PANEL_DISCOVERY_ROUTES`（4.2 补空数组）与 `PROVIDER_COLORS`（1.1 放宽 `Partial`）：两处「新通道无该能力」声明均被使用点正确兜底

- `PANEL_DISCOVERY_ROUTES`：类型为 `Readonly<Record<PanelProviderId, readonly CredentialDiscoveryTarget[]>>`（`harness-providers.ts:128`，全键强制），两家显式 `[]`（`:135-136`）。使用点只有 `per for (const target of routesOf(providerId))`（`credentials.ts:299`），空数组零迭代、**不存在 undefined 解引用**；即便注入的 `discoveryRoutes` 运行期返回 `undefined` 导致抛错，也会被 registry 的 `try/catch → toFailure`（`registry.ts:158-162`）归一为 `error` 失败视图，插件不崩。测试 `credential-chain.spec.ts:353`（U3 其余四家零调用）、`:475`（I2 零请求）。
- `PROVIDER_COLORS`：键类型放宽为 `Readonly<Partial<Record<PanelProviderId, string>>>`（`view.ts:39`），表内仍只有前三家色值（未自编新色值）。唯一使用点 `balance-footer-card.tsx:323` 直接 `backgroundColor: PROVIDER_COLORS[...]`，缺色得 `undefined`，React 忽略该样式 → **只丢底色、不崩**，与登记 `docs/todo/20261114-cost-panel-rail-colors.md`（含「补色后收回 `Record`」建议）一致。
- 结论：两处放宽都是「声明缺失 + 使用点天然容错」，无 undefined 崩溃风险；无矛盾。

### 5. registry 默认端点与 design 规定值：CONSISTENT（逐字一致，且被测试钉住）

- design.md:157 规定 `https://api.commandcode.ai/alpha/billing` 与 `https://amr-api.open-design.ai`；`registry.ts:63` 与 `:69` 逐字相同（含路径段 `/alpha/billing`，与 CC 适配器拼成 `{base}/credits` 后才等于设计里的完整路由）。
- 同值另在 `docs/limits/cost-panel.md:15` 出现（口径一致），并由 `balance.spec.ts:110-119` 逐家用 `toMatchObject` 钉住 `kind`/`envKey`/`defaultBaseUrl` 三件套。
- 现有三家端点未被本次改动触碰（`git show db01769` 未含这三行漂移）。
- CONFLICT 数：**0**（5 项核对全部 CONSISTENT；另记 3 条观测项：AMR 文件两次读的取舍、两家数值解析严格度差异、design 的 `kind` 写法与实现的等价形式）。
