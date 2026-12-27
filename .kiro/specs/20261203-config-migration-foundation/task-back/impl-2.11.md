# impl-2.11 · open-design 测试探测按草稿值（服务端半区）+ 草稿面统一

任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 2.11
边界：`packages/dsh-open-design-mcp/**` + `design.md` 的该路由段
依赖：2.6（APPROVED）、2.7（四夹具 `field` 已补）、1.7（`state.field(field).text`）

## 1. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求） | 实现位 | 用例（全绿） |
| --- | --- | --- |
| 路由按请求体的草稿值探测（9.3） | `src/routes/test.ts`：`readJsonBody(req, { objectOnly: true })` 取到请求体后 `parsePastedConfig(JSON.stringify(draft))` → `deps.probe(parsed.server)` | `tests/routes/index.spec.ts`「有请求体时按草稿值探测：探测桩读到的条目来自请求体，不是已保存配置」；`tests/client/components/settings/register.spec.tsx`「测试以编辑区草稿发起：请求体等于草稿」 |
| 配置未保存时用草稿值发起测试，探测读到的是草稿值（可观察完成） | 同上：探测桩记录收到的条目，逐项对照草稿的命令 / 参数 / env | 同文件「配置尚未保存（无可探测的已保存配置）时仍按草稿值探测」（`getResolved().parsed === null` + 草稿体 → 探测桩收到草稿条目） |
| 无请求体时回退已保存配置（旧行为保留） | `declaresBody(req)` 为假 → `probeSaved(deps)`（原 `probeOrFallback` 改名，语义未动） | 「无请求体时回退已保存配置：探测桩收到的是已保存条目（全等 `SERVER`）」；装配层「未保存配置且无请求体时 POST /test 仍回 200 且 ok:false」 |
| 请求体不可解析回 4xx 且不改配置（9.4） | `draft === null` 且有声明 → `400 draft-invalid`；`parsed.ok === false` 四类各给一行原因 | 「草稿不是合法 JSON：回 400 draft-invalid，探测零调用」「草稿是合法 JSON 但不是可解析的配置：三支都回 400（缺 servers / 缺条目 / 字段非法）」「草稿不可解析时已保存配置逐字段未被改写」；装配层「草稿不可解析时回 400，且已保存配置逐字段不变」 |
| 探测失败仍是 `200 + ok:false`（4.2 不变；「连不上」不是请求体错误） | 探测结论原样 `writeJson(res, 200, …)`；只有请求体侧 4xx | 「草稿探测连不上仍回 200 + ok:false：请求体侧才回 4xx」；既有「探测失败仍回 200…（4.2）」保持绿 |
| `content-length` 上限与 413 围栏保留 | `rejectOversizeBody` 仍是 handler 第 3 段（围栏之后、读体之前），阈值仍取 `JSON_BODY_MAX_BYTES` | 既有「test / detect 的超长 body 回 413」保持绿（body 超限先于草稿解析） |
| 探测路径不得写配置 | 路由依赖面只有 `readers` / `probe` / `detect`，没有写通道；`commit` 只在 client 卡 | 「草稿不可解析时已保存配置逐字段未被改写」（读后逐字段相等），装配层同判据读 volatile 配置桩 |
| `design.md` 就地补该路由契约（请求体形态、缺省回退、错误面），不新增第二套探测入口 | `design.md`「dsh-open-design-mcp 配置卡」节新增「`POST /test` 的请求体契约」五条；Modified Files 补 `src/routes/test.ts` | 文档判据（读回） |
| 顺带：两行改渲染 `state.field(f).text`，只走 `actions.edit` / `actions.reset`，删卡内本地草稿副本 | 卡：`rawField` / `enabledField`；行 `value={saved.*}` + `text={field.text}` + `invalid={field.invalid}`；自动填充回填只 `actions.edit`；`CardModel` 删 `draft`、`EMPTY_MODEL` 删 `draft` | `settings-card.spec.tsx`「原文行渲染草稿文本（state.field），不是已保存取值」「启用行渲染草稿文本（state.field），不是已保存取值」「编辑原文只经 actions.edit 交回草稿：卡内不另存一份」；`card-model.spec.ts`「快照里没有本地草稿副本」 |
| 本包 `ConfigCardState` 夹具的 `field` 成员：**2.7 已补，勿二次添加** | 未新增第二份 `field`：开工 `grep` 见 5 处（`parameters-section.spec` ×2、`settings-card.spec`、`parse-preview.spec`、`probe-result.spec`，均 2.7 既有）。本票把其中 4 处换成单一 `draft-harness`（它会随编辑更新 `field().text`，是草稿面判据的前提），`probe-result.spec` 原样保留 | `grep -rn "field: () =>" tests/client/settings` → 1 处（probe-result）；`draft-harness.tsx:73` 一处 |

### 用例表（本票新增 10 条）

| 文件 | 新增用例 | 判据 |
| --- | --- | --- |
| `tests/routes/index.spec.ts` | 有请求体按草稿探测 | 9.3 |
| 同 | 配置未保存仍按草稿探测 | 9.3 |
| 同 | 无请求体回退已保存 | 旧行为 |
| 同 | 草稿探测连不上仍 200 | 4.2 / 9.4 |
| 同 | 草稿非法 JSON → 400 且探测零调用 | 9.4 |
| 同 | 草稿是 JSON 但不是可解析配置（三支）→ 400 | 9.4 |
| 同 | 草稿不可解析时已保存配置未改写 | 9.4 |
| 同（装配层） | 草稿不可解析 → 400 且 volatile 配置逐字段不变 | 9.4 |
| `tests/client/components/settings/settings-card.spec.tsx` | 原文行渲染草稿文本 | 顺带 |
| 同 | 启用行渲染草稿文本 | 顺带 |
| 同 | 编辑只经 `actions.edit`，卡内不另存 | 顺带 |
| 同 | 草稿为空时不发请求体 | 9.3 的缺省支 |
| `tests/client/components/settings/card-model.spec.ts` | 快照里没有本地草稿副本 | 顺带 |

（上表 13 条里含 3 条改写自既有用例的判据口径：`点测试把…` / `草稿为空` / `update 唯一入口`；净 +10。）

## 2. 请求体契约（与客户端既有 body 逐字对齐，客户端未改）

**客户端（2.6 既有，本票未改动）** `src/client/components/settings/card-api.ts` 的 `postTest(body?)`：

- 有草稿（`body` 非空串）：`{ method: 'POST', headers: { accept, 'content-type': 'application/json' }, body }`，
  其中 `body` = 卡的 `state.field('rawConfig').text`（编辑区草稿**原文**），**不包信封**；
- 无草稿 / 空草稿：`{ method: 'POST', headers: { accept } }`，**不发请求体**。

**服务端（本票新增）**：请求体按 `objectOnly` 读成对象后 `JSON.stringify` 交 `parsePastedConfig`（与逐字读原文语义等价——本包解析只看结构）：

| 请求体 | 判定 | 响应 |
| --- | --- | --- |
| 不声明（无 `content-length > 0` 且无 `transfer-encoding`） | 无草稿 | `200` + 已保存配置的 `ProbeOutcome`（缺配置 / 不可解析给 `200 + ok:false`，同现状） |
| 声明存在、读成对象 | 草稿 | `200` + `deps.probe(草稿条目)`；探测失败仍 `200 + ok:false` |
| 声明存在、读不出对象（非法 JSON / 非对象） | 草稿不可解析 | `400 { error: { code: 'draft-invalid' } }` |
| 读成对象但不是可解析的配置（缺 `servers` / 缺条目 / 字段非法） | 同上 | 同上（`detail` 逐类点名，不含任何取值） |
| `content-length > 64 KiB` | 围栏 | `413 { error: { code: 'body-too-large' } }`（先于读体与解析） |

错误码 `draft-invalid` → 400 加进 `src/routes/shared/route-face.ts` 的满键表（R-1-HS-ROUTE-4：信封与状态映射都必须走面内闭集，不得手写响应）。

## 3. RED（先红后绿）

**(a) 服务端半区**：把 `src/routes/test.ts` 回退成 HEAD 版本（即「请求体不参与判定」），只留本票测试 → `logs/impl-2.11-red.log`：

```
 RED_RC=1
 × 草稿不可解析时回 400，且已保存配置逐字段不变（9.4）
 × 有请求体时按草稿值探测：探测桩读到的条目来自请求体，不是已保存配置（9.3）
 × 配置尚未保存（无可探测的已保存配置）时仍按草稿值探测（9.3）
 × 草稿不是合法 JSON：回 400 draft-invalid，探测零调用
 × 草稿是合法 JSON 但不是可解析的配置：三支都回 400 draft-invalid，探测零调用
 Test Files  1 failed | 20 passed (21)
      Tests  5 failed | 272 passed (277)
```

首次（实现前、同一状态）读数与上面逐条一致：`5 failed | 18 passed (23)`（当时 routes 文件共 23 条，本票新增 5 条）。

**(b) 客户端顺带项**：`settings-card.spec.tsx` 换成「草稿由 `state.field` 给、已保存取值另给」的夹具后、实现未动时：

```
 × 原文行渲染草稿文本（state.field），不是已保存取值
   AssertionError: expected '/tmp/saved-raw' to be '{\n  "servers": { "open-design": { "c…'
 × 启用行渲染草稿文本（state.field），不是已保存取值
   AssertionError: expected 'false' to be 'true'
 × 点测试把编辑区当前草稿（state.field 草稿文本）作为请求体发出去，不是已保存取值
 × 草稿为空时不发请求体（服务端据此回退已保存配置）
   AssertionError: expected '/tmp/saved-raw' to be undefined
      Tests  4 failed | 26 passed (30)
```

（首次跑还多 1 红：同一文件末尾「换一份字典」用例仍直接渲染旧 props，属夹具迁移未完成的 import 错误，改走夹具后消失。）

**(c) `card-model.spec.ts`**（实现未动时）：

```
 × 快照里没有本地草稿副本：草稿只由宿主字段面提供（state.field）
   AssertionError: expected [ 'busy', 'detect', 'draft', …(2) ] to deeply equal [ 'busy', 'detect', 'probe', 'status' ]
      Tests  1 failed | 10 passed (11)
```

**(d) 变异自证（复核「判据真咬住」）**：把服务端改回「一律用已保存配置探测」、卡改回「控件与测试都取 `saved.rawConfig`」，`logs/impl-2.11-mutation-red.log`：

```
 Test Files  4 failed | 17 passed (21)
      Tests  12 failed | 265 passed (277)
```

红点覆盖 routes（4）、settings-card（4）、parameters-section（3）、register（1），说明服务端与客户端两侧判据都不是空断言。复原后 `md5` 与变异前逐字相同（`routes/test.ts 67f72e08…`、`open-design-mcp-settings-card.tsx 12c32b3e…`）。

## 4. GREEN 读数

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-open-design-mcp test` | **RC=0，21 files / 277 tests 全绿**（`logs/impl-2.11-green.log`；开工基线 21 files / 267 tests，brief 的 264 是 2.6 读数、2.7 落地后 +3） |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | **RC=0**（`logs/impl-2.11-typecheck.log`） |
| `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-open-design-mcp` | RC=0（58 files，0 problem；含 `dsh(loopback-first)`） |
| `pnpm exec oxfmt packages/dsh-open-design-mcp` | 已格式化（58 files，`--check` 通过） |
| `node scripts/check-repo.mjs routes` | `check:repo通过（扫描 1 段 / 9 包）`——`R-1-HS-ROUTE-2/4/5` 机械判据零命中（本票新增的读体走共享 `readJsonBody`，无自写流读取） |

未跑根级 `pnpm test` / `check:all`（cost-panel 正被并行评审做变异），只跑本包 test / typecheck / lint / format 与 `check:repo` 的 routes 段。

## 5. 改动文件与 diffstat

**实现**

- `src/routes/test.ts`（+95/−37 对 HEAD，本票实为整段重写判据）——请求体草稿支、缺省回退、400 错误面；依赖面不变（零写入）。
- `src/routes/shared/route-face.ts`（+4/−2）——错误码闭集与满键表加 `draft-invalid` → 400。
- `src/shared/routes.ts`（+3/−1）——路由面 doc 的「测试是空请求体」就地改为「测试的请求体是草稿原文（可为空）」。
- `src/client/components/settings/open-design-mcp-settings-card.tsx`——两行渲染 `state.field`、删本地草稿副本；`runTest` 取字段面草稿；自动填充 / 清除不再写容器草稿；模块 doc 增「草稿面」一节。
- `src/client/components/settings/card-model.ts`——`CardModel` / `EMPTY_MODEL` 删 `draft`，`update` doc 改口径。
- `README.md`（+2/−1）——三条路由段就地把 `POST /test` 的草稿契约写明。

**测试**

- `tests/routes/index.spec.ts`（+165/−? 含本票 5 条新用例与夹具参数化）。
- `tests/client/components/settings/settings-card.spec.tsx`——夹具换成「宿主草稿面」，新增草稿面 3 条 + 空草稿不发表 1 条。
- `tests/client/components/settings/card-model.spec.ts`——删 `draft` 断言，新增「快照无本地草稿副本」。
- `tests/client/components/settings/parse-preview.spec.tsx`——夹具换 `CardHarness`（预览读 `state.field` 草稿）。
- `tests/client/components/settings/draft-harness.tsx`（新，97 行）——宿主草稿面夹具（编辑更新草稿、复位回默认值、`state.value` 恒为已保存取值）；`parameters-section` / `settings-card` / `parse-preview` 三个 spec 原先各自造 `ConfigCardState`（2.7 的 `field` 副本）的写法改为经它渲染，`probe-result.spec` 的 `field` 原样保留。
- `tests/behaviors/cross-component.spec.ts`（+2/−1）——「探测失败不改注册状态」用例的 `POST /test` 改为不带请求体（原 `body: '{}'` 在新契约下是 400）。

**文档**

- `.kiro/specs/20261203-config-migration-foundation/design.md`——「dsh-open-design-mcp 配置卡」节就地补 `POST /test` 请求体契约（形态 / 缺省回退 / 错误面 / 单一入口与零写入）；Modified Files 补 `src/routes/test.ts`，并把 `card-model.ts` 一条改为「容器不持草稿副本」。

```
 packages/dsh-open-design-mcp/src/routes/test.ts                          |  95 +++--
 packages/dsh-open-design-mcp/src/routes/shared/route-face.ts            |   4 +-
 packages/dsh-open-design-mcp/src/shared/routes.ts                       |   3 +-
 packages/dsh-open-design-mcp/README.md                                  |  14 +-
 packages/dsh-open-design-mcp/src/client/components/settings/card-model.ts          | 198 ++---   ← 含 2.5–2.7 前序改动
 packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx | 444 ++---  ← 同上
 packages/dsh-open-design-mcp/tests/routes/index.spec.ts                  | 165 ++-
 packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx | 610 ++---  ← 同上
 packages/dsh-open-design-mcp/tests/client/components/settings/card-model.spec.ts   | 123 +-
 packages/dsh-open-design-mcp/tests/client/components/settings/parse-preview.spec.tsx |  57 +-
 packages/dsh-open-design-mcp/tests/behaviors/cross-component.spec.ts     |   3 +-
 .kiro/specs/20261203-config-migration-foundation/design.md               |  58 ++-   ← 含 2.1–2.9 既有改动
?? packages/dsh-open-design-mcp/tests/client/components/settings/draft-harness.tsx（新）
```

注：`card-model.ts` / 卡 tsx / `settings-card.spec` / `design.md` 的 stat 是**对 HEAD 的累计值**，含 2.5–2.7 前序任务的未提交改动；本票的语义增量见本节清单。

## 6. 边界核对

- 只改 `packages/dsh-open-design-mcp/**` 与 `design.md` 该路由段：✅（其余包与 `dsh-plugin-shared/**` 的 `M` 是并行/前序任务的改动，本票未碰）。
- 未改共享包：✅（`packages/dsh-plugin-shared` 的改动来自 1.6/1.7，开工前已存在；共享面缺口见 CONCERNS 2）。
- 未改 `docs/**`、`scripts/**`、`tasks.md`：✅（`git status -- docs scripts` 空；`tasks.md` 的 2.11 段是控制器开工前写入的未提交改动，非本票）。
- 未创建提交：✅（未 `git add` / `git commit`）。
- 禁留标记：`TBD|TODO|FIXME|HACK|XXX`、`.only|.skip|it.todo|describe.todo|test.todo` 在 `src` + `tests` 均 0 命中。
- 无桩 / 假路径：探测的草稿支走真实 `parsePastedConfig` 与真实探测依赖（桩只用于「探测收到哪份条目」的观测，属依赖面的正常注入）；客户端草稿面走真实 `state.field` 投影（`draft-harness` 只镜像宿主模型的编辑/复位语义，不替代被测行为）。

## 7. CONCERNS

1. **「请求体不可用（连不上）回 4xx」按请求体侧解释。** 本票把 4xx 限定在「请求体声明存在但读不出可解析的配置」；**探测连不上 / 列工具失败 / 超时仍 `200 + ok:false`**——这是既有 4.2 契约，也是结果区三态与需求 9.4（「测试在保存之前失败」要能呈现）的前提；把它改成 4xx 会让「测试连接」按钮在连不上时拿不到阶段与超时信息，并与 `ProbeResult` 的三态渲染面冲突。若裁决要求连不上也回 4xx，需要客户端同步改结果区契约，属另票，不在本票边界。
2. **共享面缺口（未改，按边界上报）**：共享包没有「读请求体原文」的出口。`readJsonBody` 把「空体」与「非法 JSON」一并归成 `null`，而 `R-1-HS-ROUTE-5` 的机械判据禁止自写流读取，故本票用**请求体声明面**（`content-length > 0` 或 chunked 的 `transfer-encoding`）区分「没有草稿」与「草稿读不出来」。副作用：① 声明存在但读取结果为 null 时统一按 400（含 chunked 空体这一边缘，浏览器 `fetch` 发字符串体一定带 `content-length`，实机不可达）；② 请求体原文只能经 `JSON.parse` → `JSON.stringify` 回流（本包解析只看结构，语义等价，但不是逐字）。建议共享包补一个 `readBodyText(req, { maxBytes })`，本票不改共享包。
3. **`route-face.ts` 超出 `_Boundary` 的字面清单。** 新增 400 需要错误码进面内闭集（R-1-HS-ROUTE-4 的满键映射；手写响应被 ROUTE-5 禁止），故改了同包的 `routes/shared/route-face.ts`（仍在 `packages/dsh-open-design-mcp/**` 内）。若评审认为必须严守「只有 routes/test.ts」，替代做法是复用 `internal`（语义错，500）或绕过信封（违 ROUTE-4/5），两者都更差。
4. **`docs/todo` 两行已成旧口径。** `docs/todo/20261026-规范落地差距.md:187` 与 `docs/todo/20261126-配置聚合待迁移.md:54` 仍写「草稿不参与测试 / 路由侧排空请求体」。`docs/**` 不在本票边界，未改；建议控制器按「差异已修」登记结论（AGENTS 要求修补完成后在条目后追加结论、不删条目）。
5. **空草稿 = 无草稿。** 编辑区清空后点测试会回退已保存配置（HTTP 上「空体」与「缺失体」不可区分）。design 已写明；若产品要求「草稿为空时报错而非回退」，需另定判据。
6. **`CardModel` 删 `draft` 是顺带项的连带。** 容器里的 `draft` 也是第二份草稿副本，留着就仍会与宿主模型漂移；本包内无其它消费方（`grep` 仅卡与 spec）。若评审认为容器字段应保留容错，回退点只在该文件 + 卡的三处取值。
7. **服务端按 `JSON.stringify(body)` 解析。** 请求体里若含重复键或数字字面量，重放文本与原文不逐字相同；本包解析只取 `servers.<name>` 的字符串字段，判定结果不受影响（测试覆盖四类失败与成功支）。

## 8. Status Report

```
STATUS: DONE_WITH_CONCERNS
TASK: 2.11 open-design 测试探测按草稿值（服务端半区）+ 草稿面统一
TASK_BRIEF: POST /test 按请求体的草稿值探测、无请求体回退已保存配置、草稿不可解析回 4xx 且不改配置；413 围栏与零写入保留；design.md 补齐该路由契约；顺带把 rawConfig/enabled 两行改为 state.field(f).text 并删卡内草稿副本
FILES_CHANGED:
  - packages/dsh-open-design-mcp/src/routes/test.ts
  - packages/dsh-open-design-mcp/src/routes/shared/route-face.ts
  - packages/dsh-open-design-mcp/src/shared/routes.ts
  - packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx
  - packages/dsh-open-design-mcp/src/client/components/settings/card-model.ts
  - packages/dsh-open-design-mcp/README.md
  - packages/dsh-open-design-mcp/tests/routes/index.spec.ts
  - packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx
  - packages/dsh-open-design-mcp/tests/client/components/settings/card-model.spec.ts
  - packages/dsh-open-design-mcp/tests/client/components/settings/parse-preview.spec.tsx
  - packages/dsh-open-design-mcp/tests/client/components/settings/draft-harness.tsx（新）
  - packages/dsh-open-design-mcp/tests/behaviors/cross-component.spec.ts
  - .kiro/specs/20261203-config-migration-foundation/design.md
REQUIREMENTS_CHECKED: 9.3, 9.4
DESIGN_CHECKED: 「dsh-open-design-mcp 配置卡」（就地补 POST /test 请求体契约：形态 / 缺省回退 / 错误面 / 单一入口与零写入）；Modified Files（补 routes/test.ts、card-model 口径改「容器不持草稿副本」）；Requirements Traceability 9.1–9.8；1.7 的「state.field(f).text 草稿面」与 4.3/6.1 的草稿口径
RED_PHASE_OUTPUT: 服务端（routes/test.ts 回退成 HEAD 版）RC=1，1 failed file / 5 failed tests / 272 passed（277），logs/impl-2.11-red.log；客户端 settings-card 4 failed / 26 passed（30）+ card-model 1 failed / 10 passed（11）；变异自证 4 failed files / 12 failed tests（logs/impl-2.11-mutation-red.log）
TESTS_RUN:
  - pnpm -C packages/dsh-open-design-mcp test → RC=0，21 files / 277 tests 全绿（基线 21 files / 267）
  - pnpm -C packages/dsh-open-design-mcp typecheck → RC=0
  - pnpm exec oxlint --deny-warnings packages/dsh-open-design-mcp → RC=0（0 problem）
  - pnpm exec oxfmt packages/dsh-open-design-mcp → 58 files 已格式化，--check 通过
  - node scripts/check-repo.mjs routes → check:repo通过（R-1-HS-ROUTE-2/4/5 零命中）
CONCERNS:
  - 「连不上回 4xx」按请求体侧解释：探测连不上仍 200 + ok:false（4.2 契约 + 结果区三态的前提）；若要求连不上也 4xx，需另票并同步客户端
  - 共享包缺「读请求体原文」出口（readJsonBody 把空体与非法 JSON 并成 null，自写流读取被 ROUTE-5 禁止）→ 用声明面区分；建议共享包补 readBodyText
  - route-face.ts 超出 _Boundary 字面清单：新增 400 必须走面内错误码闭集（R-1-HS-ROUTE-4）
  - docs/todo 两行仍写「草稿不参与测试」（docs/** 不在边界，未改）
  - 空草稿 = 无草稿 → 回退已保存配置（已写入 design 契约）
  - CardModel 删 draft 是「删本地草稿副本」的连带，包内无其它消费方
EVIDENCE:
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.11-red.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.11-mutation-red.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.11-green.log
  - .kiro/specs/20261203-config-migration-foundation/logs/impl-2.11-typecheck.log
```
