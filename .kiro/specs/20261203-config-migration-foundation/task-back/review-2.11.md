---
STATUS: DONE
VERDICT: APPROVED
TASK: 2.11 open-design 测试探测按草稿值（服务端半区）
RC: 0
EVIDENCE: task-back/review-2.11.md
---

## 结论

2.11 的核心判据（9.3 用草稿探测、9.4 失败不改配置）在服务端半区真的落地了：我自造「已保存 = A、草稿 = B」的两份条目，在不保存的前提下发 `POST /test`，探测桩收到的是 B；把路由改回读已保存配置（M1）即红。无请求体回退、四类草稿不可解析各回 400 且探测零调用、413 先于草稿解析，均以我自己的用例与变异复核过。**阻断项 0**；四条 CONCERNS 全部给出裁决，另发现一条客户端侧承接项（400 的呈现）与若干非阻断建议。

## 1. 机械读数

| 检查 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-open-design-mcp test` | RC=0，**21 files / 277 tests 全绿**（与实现者自报一致；四次变异复原后复跑同值） |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | RC=0（`$ tsc --noEmit` 无输出） |
| `pnpm exec oxlint --deny-warnings packages/dsh-open-design-mcp` | RC=0，51 files / 0 warning / 0 error |
| `node scripts/check-repo.mjs routes` | RC=0（`check:repo通过`，R-1-HS-ROUTE-2/4/5 零命中） |
| `.only` / `.skip` / `it.todo` | 0 命中（src + tests，50 个 ts/tsx） |
| `TBD|TODO|FIXME|HACK|XXX` | 0 命中（src + tests） |
| 密钥形态（`sk-*` / `ghp_` / `AKIA` / `BEGIN PRIVATE`） | 0 命中 |
| 边界 | 改动全在 `packages/dsh-open-design-mcp/**` + `design.md`；`route-face.ts` / `shared/routes.ts` / `README.md` 在包内、但超出 `_Boundary` 字面清单（见 §7） |
| RED 证据 | `logs/impl-2.11-red.log` 存在，5 failed / 272 passed（277），失败项逐条对应 9.3/9.4 判据；`logs/impl-2.11-mutation-red.log` 12 failed / 265 passed（277）；`impl-2.11-green.log` 277 全绿；`impl-2.11-typecheck.log` 空输出。**与回执逐字相符** |

## 2. 判据 → 实现位 → 用例

| 判据 | 实现位（读码确认） | 用例（我复核过判别力） |
| --- | --- | --- |
| 有请求体时按草稿值探测（9.3） | `src/routes/test.ts:150-155`：`parsePastedConfig(JSON.stringify(draft))` → `deps.probe(parsed.server)` | `tests/routes/index.spec.ts:432`（saved=`SERVER`、draft=`DRAFT_SERVER`，命令/args/env 三项不同）；`register.spec.tsx:302`（客户端 body === draft） |
| 配置未保存时也能测草稿 | `:150-155`（不读 `readers`） | `index.spec.ts:449`（`parsed: null` + 草稿体） |
| 无请求体回退已保存配置 | `:101-103` `declaresBody`；`:141-149` | `index.spec.ts:459`（`seen[0]` 全等 `SERVER`）；装配层 `:297` |
| 草稿不可解析 → 400 `draft-invalid`、探测零调用 | `:141-146`（声明存在但读不出对象）、`:150-153`（四类解析失败，`draftFailureText` 只给缺什么、不带取值） | `index.spec.ts:478`（非法 JSON）、`:496`（缺 servers / 缺条目 / 字段非法三支）、装配层 `:307` |
| 探测失败仍 `200 + ok:false`（既有 4.2） | `:155` 原样 `writeJson(res,200,…)` | `index.spec.ts:423`、`:469` |
| 413 围栏保留且先于草稿解析 | `:112-117`，仍是 handler 第 3 段（围栏之后、读体之前） | `index.spec.ts:285`（64 KiB+1 的非法 JSON 得 413） |
| 探测路径零写入 | `OpenDesignRouteDeps` 只有 `readers` / `probe` / `detect`（`src/shared/routes.ts:38-42`），无写通道 | `index.spec.ts:307`、`:516`；`register.spec.tsx:302` 断言 `ops === []` 且 `scope.getSnapshot().value` 不变 |
| 顺带：两行渲染 `state.field(f).text`、删卡内草稿副本 | 卡 `:137-138` 取 `rawField` / `enabledField`；`:267-280` 与 `:294-305` 传 `value={saved.*}` + `text={field.text}` + `invalid`；`editRaw` / `resetRaw` / `editEnabled` / `resetEnabled` 只走 `actions.edit` / `actions.reset`（`:188-210`）；`card-model.ts:56-61` `EMPTY_MODEL` 无 `draft` | `settings-card.spec.tsx:264`（textarea 值 = 草稿 ≠ 已保存）、`:273`（switch 取草稿 true）、`:279`（编辑只经 `actions.edit`）、`:307`（空草稿不发 body）；`card-model.spec.ts:99`（快照键恰 `busy/detect/probe/status`） |

**我自造的独立场景**（临时 spec，跑完已删，`tests/routes/` 复归只剩 `index.spec.ts`）：不 import 实现者任何夹具，直接 `makeRoutes(deps)` + 真实 HTTP。

| 场景 | 结果 |
| --- | --- |
| saved=A、draft=B，不保存发测试 | 200；探测桩收到 `command=/draft/B/bin/open-design`、`args=[/draft/B/daemon.mjs, serve]`、`env={OD_DATA_DIR:/draft/B/data}`（另带派生 `scriptPath` / `dataDir`），`command !== A` |
| 已保存配置解析失败（`parsed` 为失败支） | 仍按草稿探测，200 |
| 不带 body | 探测桩收到 A |
| 非法 JSON | 400 + 探测零调用 |
| `[]`（合法 JSON、非对象） | 400 + 探测零调用 |
| `{}` / `{"servers":{}}` / `command:""` | 各 400 + 探测零调用 |
| 70 KiB 非法 JSON | 413 + 探测零调用（围栏先于解析） |

## 3. 变异自证（只在本包内；`cp → 改 → 跑 → cp 回 → md5`）

基线 md5：`src/routes/test.ts = 67f72e08bdfbca957ead0fe7069c7405`（每次复原后复比，逐次相同）。

| # | 变异 | 读数 | 复原 |
| --- | --- | --- | --- |
| M1 | `:155` 改回 `probeSaved(deps)`（忽略草稿，读已保存配置） | RC=1，**4 failed**：我的 2 条草稿场景 + `index.spec.ts` 的 2 条草稿用例 | md5 相同 |
| M2 | 删掉 `:143-146` 的「声明存在但读不出对象」400 支 | RC=1，**4 failed**：非法 JSON（我的 + 他们的）、`[]`、装配层 400 用例；三支解析失败仍绿（判别力互不重叠） | md5 相同 |
| M3 | `declaresBody` 恒真（把无体当有体） | RC=1，**6 failed**：无请求体回退、未保存且无体、探测成功/失败 200、500 信封、我的无体场景 | md5 相同 |
| M4 | 摘掉 413 围栏（`if (true) return false`） | RC=1，**2 failed**：test/detect 超长 body 413、我的 413 先于解析 | md5 相同 |

复原后 `pnpm -C packages/dsh-open-design-mcp test` → **RC=0，21 files / 277 tests**；`git status --porcelain -- packages/dsh-open-design-mcp` 无新增/残留文件。未对未提交改动使用 `git checkout --`，未改共享包。

## 4. 请求体契约对齐核对（两边代码逐字读，不采信回执）

| 维度 | 客户端（`card-api.ts:124-138`，2.6 既有、本票未改） | 服务端（`routes/test.ts`，本票） | 判定 |
| --- | --- | --- | --- |
| 何时带体 | `body !== undefined && body !== ''` | — | 一致 |
| 体内容 | `state.field('rawConfig').text` 原文，无信封；`content-type: application/json` | `readJsonBody({objectOnly:true})` → `JSON.stringify` → `parsePastedConfig` | **语义等价**：`parsePastedConfig` 只读结构与字符串叶值（command/args/env/cwd），`JSON.parse→stringify` 不改变这些值的判定结果（重复键两侧都取末值，数字/布尔两侧都落 `invalid-field`） |
| 无体 | 不发 body（Node 与浏览器都发 `content-length: 0`，已实测） | `declaresBody` 假 → 回退已保存 | 一致 |
| 空草稿 | `''` → 不发体 | 同上，回退已保存 | 一致（design 已写明「空草稿 = 无草稿」） |
| 非 2xx | `!response.ok` 抛 `Error('<url> → HTTP <n>')` → `transportFailure` → `ProbeOutcome{stage:'connect'}` | 400 `draft-invalid` / 413 | **状态码对齐，呈现不对齐**（见承接 1） |
| 超限 | 无客户端预判 | `content-length > 64 KiB` → 413 | 一致 |

## 5. 四条 CONCERNS 的裁决

**① 「连不上仍 200 + ok:false」——不构成偏差，但任务措辞须改。**
任务原文「请求体不可解析或不可用（无法连上）回 4xx」按字面读会与仍生效的已批准契约冲突：`.kiro/specs/20261116-open-design-mcp/design.md:563`「探测与探测失败一律 200，只有围栏类返回 4xx」、`:663`「探测失败仍返回 200 且 `ok:false`（4.2）」，其需求 4.2「失败只报原因不改状态」。本 spec 的需求 9.3/9.4 只要求「用草稿」与「不改配置」，未要求 4xx；`requirements.md` 里没有「连不上回 4xx」的条目。再加客户端侧：`requestJson` 对非 2xx 抛错，4xx 会把阶段与超时信息抹成一句 HTTP 错误，直接破坏 9.2/9.5–9.7 依赖的结果区三态。故实现者按「请求体侧才 4xx」解释是**唯一与已批准语料自洽的读法**，且已在 design.md 的就地契约里写死、在回执里披露，不是静默改口径。结论：不驳回；任务措辞由控制器收口（承接 2）。

**② 「声明面区分」——可靠，误判面只有一处且实机不可达。**
已读共享包：`readJsonBody` 把「空体 / 非法 JSON / 非对象 / 超限」一并归 `null`（`packages/dsh-plugin-shared/src/host/routes/http.ts:35-58`），无原文出口；自写流读取被 R-1-HS-ROUTE-5 机械禁止。`declaresBody` 用 `content-length > 0 || transfer-encoding` 区分两支，实测：Node 的无体 POST 发 `content-length: 0`（不是 chunked），浏览器 `fetch` 对无体 POST 同为 `Content-Length: 0`，客户端本身在空草稿时干脆不发体——**不会把「空体」误判成「非法 JSON」**。唯一误判面是「chunked + 空体」（声明为真、读成 null → 400），`fetch` 发字符串体不会产生该形态；连带「chunked 超限体回 400 而非 413」同源，且 design 的 413 只承诺 `content-length` 超限，未违契约。建议共享包补 `readBodyText` 后收敛（承接 4）。

**③ `route-face.ts` 超出 `_Boundary` 字面清单——不越界，是 `_Boundary` 写得过窄。**
R-1-HS-ROUTE-4 要求信封与状态映射走面内闭集，新增 400 码必须进 `RouteErrorCode` + 满键表（`route-face.ts:25,32`）；替代方案只有「复用 `internal` 得 500（语义错）」或「绕过信封（违 ROUTE-4/5）」，都更差。文件仍在 `packages/dsh-open-design-mcp/**`，正是该路由面的共用助手。同一问题也覆盖 `src/shared/routes.ts`（路由面 doc 就地改，原句已失真）与包 `README.md`（三条路由段就地改）：三者都是「本票改了事实、原文必须跟着改」的就地修正。判为可接受；建议后续票把 `_Boundary` 写成 `routes/** 与 client/settings/**`（承接 5）。

**④ `docs/todo` 两行旧口径——确认由控制器登记，实现者不得改。**
`docs/todo/20261026-规范落地差距.md:187`、`docs/todo/20261126-配置聚合待迁移.md:54` 仍写「`postTest()` 无入参、路由侧排空请求体、草稿不参与测试」，与本票落地相反。`docs/**` 不在边界（AGENTS 还要求规则面单独立项），实现者不改是对的（承接 3）。

## 6. 顺带项核对

- `rawConfig` 行：`value={saved.rawConfig}`（回退位）+ `text={rawField.text}` + `invalid={rawField.invalid}`，编辑只 `actions.edit`、复位只 `actions.reset`——**已按任务要求改到位**，且 `saved.rawConfig` 不再占控件取值位。
- `enabled` 行：同上（`text={enabledField.text}`、`value={saved.enabled}`）。
- 本地草稿副本：卡内 `useState` 只剩 `transportError`；`CardModel` / `EMPTY_MODEL` 无 `draft`（`card-model.ts:56-61`）；`grep draft src/client/components/settings/card-model.ts` 零命中；`card-model.spec.ts:99` 以「快照键集合」锁死。
- `field` 夹具：`grep -rn "field: (" tests/client/settings` → **1 处**（`probe-result.spec.tsx:112`）+ `draft-harness.tsx:73` 一处共享实现；2.7 的五处内联 `ConfigCardState` 有四处（`parameters-section` ×2、`settings-card`、`parse-preview`）收敛到 `CardHarness`，**没有与 2.7 重复添加**，也没有同一字面量里出现两个 `field`（typecheck 通过亦印证）。

## 7. 边界

改动面全在 `packages/dsh-open-design-mcp/**` 与 `design.md`；未碰共享包、`docs/**`、`scripts/**`、其它包、`tasks.md`（其 `M` 是控制器开工前写入）。超出 `_Boundary` 字面清单的三个包内文件见 §5③，判为可接受。

## 8. 必修项

**阻断：无。**

**承接（不计入本票，须在特性级 GO 前登记/落其一）**

1. **[Important] 400 的客户端呈现未接住。** 服务端新增 `400 draft-invalid`，但客户端 `card-api.ts:124` 的 `requestJson` 对非 2xx 抛 `Error('/api/dsh-open-design-mcp/test → HTTP 400')`，经 `card-model.ts:223-225` 的 `transportFailure` 落进结果区，用户看到的是原始 URL + 状态码（字典里没有这条）。触发场景很日常：编辑区粘了半截 JSON、或只敲了空白字符（`body === ''` 只挡空串，`' '` 会发出去 → 400）。建议在 open-design 客户端半区补一条 400 → 字典键的映射（如 `KEY.testDraftInvalid`），并加一条组件级断言；属 2.6 的边界，另票。
2. **[Important] 任务措辞与已批准契约冲突需 spec 层收口。** `tasks.md` 2.11 的「不可用（无法连上）回 4xx」应改为「请求体不可解析、或请求体里的配置不可用（解析不出条目）回 4xx；探测连不上仍 `200 + ok:false`（4.2 不变）」，与 design.md 新增契约逐字一致，避免后续读者按旧措辞重开。
3. **[Important] `docs/todo` 两行旧口径登记结论。** 按 AGENTS「修补完成后在条目后追加结论、不删条目」在 `20261026-规范落地差距.md:187` 与 `20261126-配置聚合待迁移.md:54` 各追加一行「已由 2.11 修复（草稿进请求体、路由按草稿探测）」。
4. **[Suggestion] 共享包补 `readBodyText(req, { maxBytes })`。** 补上后可同时收敛三件事：400 的「非法 JSON 具体原因」（现在只能给通用文案）、chunked 超限体回 413 而非 400、请求体逐字而非 JSON 往返。属共享包边界，另票。
5. **[Suggestion] `_Boundary` 措辞。** 本票实际动到的 `routes/shared/route-face.ts`、`shared/routes.ts`、包 `README.md` 都是「改了事实就要跟着改」的包内文件；后续票把边界写成 `routes/** 与 client/settings/**`，免得每次都要在回执里解释一次。
6. **[Suggestion] `draftFailureText` 的 `invalid-json` 支不可达。** body 先被 `readJsonBody` 解析过，`JSON.stringify(draft)` 恒为合法 JSON，`ParseFailure.invalid-json` 永远到不了这里；保留是为穷尽性，但建议加一行注释说明不可达，否则读者会以为「非法 JSON 有专门文案」。
7. **[Suggestion] 两处测试判别力偏弱。** ① `index.spec.ts:516`「已保存配置逐字段未被改写」用的是 `getResolved()` 每次新造对象的桩，无法侦测改写；零写入的真凭据是依赖面结构（无写通道）+ 装配层 `:307` 的 volatile 桩读数。② 「合法 JSON 但不是对象」（`[]` / `null`）这一支无用例，只被我的一次性 spec 覆盖过；建议补一条，锁住 `objectOnly` 的行为。

## 9. 事实清单

读了：`tasks.md` 2.11 段、`requirements.md` 需求 9、`design.md` 配置卡段与 Modified Files、`impl-2.11.md`、`impl-2.6.md`、`review-2.6.md`、`impl-1.7.md`、`.kiro/specs/20261116-open-design-mcp/design.md` 的 4.x 契约、`src/routes/{test.ts,index.ts,shared/route-face.ts}`、`src/shared/{routes.ts,paste.ts}`、`src/client/components/settings/{card-api.ts,card-model.ts,open-design-mcp-settings-card.tsx}`、`packages/dsh-plugin-shared/src/host/routes/http.ts`、以及本票全部相关 spec。

跑了：本包 test（4 次变异前后各一次）、typecheck、oxlint、`check-repo.mjs routes`、自造 7 场景临时 spec（已删）、4 个变异（M1–M4，全部红、全部复原、md5 逐次比对）、Node 无体 POST 头实测（`content-length: 0`）。未跑根级 `pnpm test` / `check:all`（cost-panel 并行整改中）。
