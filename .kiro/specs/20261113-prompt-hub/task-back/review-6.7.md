---
TASK: 6.7
VERDICT: APPROVED
REVIEWER: rev-6-7
ROUND: 1（首评）
PROTOCOL: ~/.agents/skills/kiro-review/SKILL.md
---

# 6.7 client 取数适配与降级 — 首评

## 一、范围与证据面

- 票面：`tasks.md:218–226`（标签 chip、五端点同源相对路径 `fetch`、错误归一四类可读分类、缺文件/损坏的面板提示带路径、可观察完成 = `tests/client/behaviors/api.spec.ts` 覆盖 200/400/403/404/500 + 网络异常、`RC=0`）；承接一（6.5 裁决：chip 走 `toggleTag`）与承接二（6.6 评审 Suggestion 5：`onSave` 异步 + in-flight）已写明在票面与 `review-6.6.md:63–67`、`:95`。
- 必核章节：`requirements.md:105–106`（需求 8.3 缺文件不报错 / 8.4 损坏保留原文件并提示路径）、`:108`（8.6 写失败可读反馈且不丢编辑内容）、`:109`（8.7 浏览器侧不经文件系统）、`:33`（需求 2.2 标签过滤）；`design.md:426–436`（§Routes：`GET` 200 载荷 `{ entries, degraded?: 'missing'|'corrupt', path? }`）、`:437–479`（§Client：面板只经 `client/behaviors/api.ts` 读写）、`:542–554`（Physical Data Model 的 `corrupt` 判定与 Data Contracts「只多一个 `degraded` 分类字段」）、`:556–565`（§Error Strategy 四条降级与错误码）。
- 契约真源：`src/shared/protocol.ts:30–35`（`PROMPT_HUB_API`）、`:46–48`（`promptByIdPath` 走 `encodeURIComponent`）、`:62–115`（错误码封闭联合 + 满键状态表）、`:122–134`（`PromptDegradeReason` / `ListPromptsResponse`）。
- 服务端形状：`src/routes/prompts.ts:167–176`（`listPrompts` 在 `snapshot.kind === 'ok'` 时只回 `{ entries }`，否则 `{ entries, degraded: snapshot.kind, path: snapshot.path }`）——与 client 解码逐字段对得上。
- 证据：回执 `task-back/impl-6.7.md`；日志 `impl-6.7.log`（507 行）、`impl-6.7-red.log`（671 行）、`impl-6.7-mut1..3.log`。
- 改动面（`git status --porcelain`）：新增 `src/client/behaviors/api.ts`（356 行）、`tests/client/behaviors/api.spec.ts`（332 行 / 26 例）+ 回执；修改 `prompt-hub-panel.tsx`（+69）、`prompt-hub-panel.module.css`（+33）、`entry-form.tsx`（+49）与两份对应用例。三份 spec 文档零改动，`tasks.md` 亦未动。

## 二、机械检查

| 检查 | 结果 |
|---|---|
| Tests | PASS。定向自跑 `vitest run api.spec.ts + prompt-hub-panel.spec.tsx + entry-form.spec.tsx --maxWorkers=1` → 3 files / 85 passed / `RC=0`；全量读落盘 `impl-6.7.log:55–60`（18 files / 591 passed / `RC=0`），未重跑全量。**新鲜度成立**：`find src tests -newer impl-6.7.log` 为空，证据产生于最后一次代码改动之后 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（api.ts / api.spec.ts / 面板 / 表单四个文件 0 命中） |
| Secrets | CLEAN（同四文件 `api[_-]?key|password|Bearer |secret|sk-…` 0 命中） |
| 静态检查 | PASS，全部**自跑**不引用回执：`oxfmt --check` 7 个改动文件 `RC=0`；`oxlint --config .oxlintrc.json packages/dsh-prompt-hub` 43 files / 0 warnings / 0 errors / `RC=0`；`tsc -b packages/dsh-prompt-hub` `RC=0`；`node scripts/check-repo.mjs` `RC=0`（扫描 18 段 / 10 包） |
| 裸 `§数字` | CLEAN（四个改动文件 `§` 0 命中，含 `describe`/`it` 标题） |
| 中文字面量 | PASS。`src/client/` 除 `i18n/` 外新增中文只在三处 JSX 注释（`prompt-hub-panel.tsx:477`、`:492`、`entry-form.tsx:266`），无中文字符串字面量；渲染面全走 `t(KEY.*)` |
| 路径字面量 | CLEAN。`api.ts` 与 `api.spec.ts` 内 `/api/dsh-prompt-hub` 零出现（全走常量），且 `tests/routes/prompts.spec.ts:353–367` 的 `src/` 全树扫描（去注释后比对）与 `check:repo` routes 段双双通过；无手拼查询串（本包端点不带 query） |
| Boundary | WITHIN。7 个文件恰落在票面点名的三处：`client/behaviors/api`（新）+ 面板的 chip 与降级区（承接一）+ 表单的异步（承接二）；`entry-form.spec.tsx` 的 `makeSave`/三处用例调整是 6.6 Suggestion 明文要求 |
| Boundary audit | CLEAN。`api.ts` 只依赖 `shared/protocol.ts` + `i18n`，不 import 面板/表单/存储；面板只 import `PromptHubDegrade` 一个**类型**，不取 `createPromptHubApi`，取数实例化仍留给 9.1；表单不 import `behaviors/api`（依赖方向未反向） |
| RED phase | VERIFIED（28 FAIL = 23 AssertionError + 1 用例的 `TypeError`，见核实点 7） |

## 三、七项独立核实

### 1. 归一分类闭合、互斥、可读 — PASS（唯一真源 + 满键表，两处硬证据）

- **闭合**：族是封闭联合 `PromptHubApiErrorKind`（`api.ts:59–66`，七族）；码 → 族取 `Readonly<Record<PromptHubErrorCode, …>>`（`:111–125`）——13 个协议码一个不缺，协议侧增删码会**编译期缺键报错**，不会悄悄落兜底。码的合法性用 `PROMPT_HUB_STATUS_BY_CODE` 的键集判（`:155–157`），不另抄码名单。
- **互斥**：满键表 + `failure(code)` 单构造点（`:150–152`）意味着一个码只可能落到一个族，无优先级链、无双重归类。
- **六类响应各落一族**（`api.spec.ts:142–213` 逐条钉住）：200 → `ok`；400 `body-invalid` → `guard`；403 `loopback-denied` → `guard`；404 `not-found` → `not-found`；500 `store-write-failed` → `write-failed`；500 `internal` / 解不出契约 → `failed`；fetch 抛错 → `network`（`:274–285` 的 `try/catch` 出口）。400/403 同属 `guard` 不是冲突：设计 §Routes 的守卫流水线正是「loopback 围栏 403 → body 形状 400 → 业务」，票面的「守卫」一类即有此二码。
- **`invalid` 与 `write-failed` 的触发面**：`invalid` ← `invalid-entry`(400)、`empty-draft`(400)，即 `normalizeEntry` 语义不合格与空草稿（前端已拦，但码存在）；`write-failed` ← `store-write-failed`(500)，即落盘失败（需求 8.6）。二者与「守卫」互不重叠。
- **无状态码位**：归一对象只有 `kind`/`code`/`key`（`:69–76`），状态码只出现在**内部** `CODE_BY_STATUS`（`:139–147`，供反代 502/504 这类无信封响应归类），不进结果；用例 `api.spec.ts:206–212` 用 `Object.keys(error).sort()` 逐字钉住 `['code','key','kind']`——码泄漏到 UI 层这条会被直接打红。
- **可读**：`key` 由 `ERROR_KEY_BY_CODE` 取得，UI 不需要认识码；降级另有 `empty.*` 文案键（`:128–131`）。
- **模型侧折叠**：`model-unavailable` / `auth` / `rate-limited` / `timeout` 四码同归 `unavailable` 且各取自己的文案键（`api.spec.ts:215–234` 另有 `expect(kind).not.toBe('failed')`），证明确实是折叠而非码原样透传。

### 2. 路径常量零字面量 — PASS（实现、用例、门禁三处同口径）

- `api.ts:321–350` 五个函数的路径只来自 `PROMPT_HUB_API.prompts` / `PROMPT_HUB_API.polish` / `promptByIdPath(id)`；文件内 `/api/` 零出现。
- `api.spec.ts:93`/`:103`/`:114`/`:125`/`:135` 断 URL 时也取常量与 `promptByIdPath`，不存在测试自抄一份字面量的情形；`:112` 还用 `'a b/c'` 钉住 id 编码后进路径段。
- 独立复核：`check:repo`（routes 段）`RC=0`，包内 `tests/routes/prompts.spec.ts:353–367` 的 `src/` 全树扫描同样通过。无手拼查询串（本包无 query 端点）。

### 3. 降级语义自洽 — PASS（200 载荷，服务端与 client 逐字段对齐）

- 链路：`routes/prompts.ts:171–175` 在 `kind !== 'ok'` 时回 `{ entries, degraded: snapshot.kind, path: snapshot.path }` → `api.ts:205–210` `decodeLibrary` → `:194–203` `degradeOf` 只认 `missing` / `corrupt`，不认识的标记不当降级（`api.spec.ts:277–283`）→ 面板 `degraded` prop → `prompt-hub-panel.tsx:463` + `:499–509` 渲染。
- **与 6.4 的 `resolveListState` 三值不冲突**：`:510` 的降级区是**先判的兄弟分支**（`degradeNotice !== null ? null : listState.empty === 'no-match' ? … : 'no-entries' ? … : 列表`），`resolveListState` 本身未改动、仍返回 `'no-match' | 'no-entries' | null`。降级时两种空态都被短路 → 无「降级 + 空态」双渲染；宿主在降级时 `entries` 恒为 `[]`，故也不会出现「降级 + 列表」并置。用例 `prompt-hub-panel.spec.tsx` 的「损坏：…不叠空态」断言两个空态 testid 都为 `null`，「无降级时零条仍给引导态」反向钉住短路只在降级时生效。
- **文案可区分且都带路径**：`empty.missing`（引导态，不含占位）→ 另给一行 `prompt-hub-degraded-path`；`empty.corrupt`（只读提示，自带 `{path}`）→ 就地插值、不重复一行（`degradeNoticeOf:296–306`）。两条文案语义不同（`src/client/i18n/index.ts:235–236` / `:317–318`），不是同一句换皮。
- 缺 `path` 的兜底（`api.ts:200` 给空串）有单调用例（`api.spec.ts:285–293`），不因缺路径丢掉原因与文案键。

### 4. chip 契约 — PASS（只写筛选、再点取消、按 `entry.tags` 渲染）

- 渲染源是 `entry.tags`（`prompt-hub-panel.tsx:535–552`），不解析标题、不读 `filter` 派生标签。
- 点击只调 `state.toggleTag(tag)`（`:546`），不碰 `inputActions`、不关浮层、不写条目；`toggleTag` 的语义（`panel-state.ts:104–108`）是「未选中则并入、已选中则移除」，即再点取消。
- 用例双向钉住：`prompt-hub-panel.spec.tsx` 的「点击切标签筛选、再点取消，条目数据保持原样」断言 `filter.tags` 由 `[]` → `['中文']` → `[]`，且 `entries` 前后深比较一致；「点 chip 后列表按标签过滤」断言行数 2 → 1 → 2（筛选与列表同源）。
- 可访问性：chip 是 `<button type="button">` 且带 `aria-pressed={filter.tags.includes(tag)}`（`:543`），选中态另有 CSS（`prompt-hub-panel.module.css` 的 `.tag[aria-pressed='true']`），与选中态同步。设计未强制此标记，属加固，不越界。

### 5. `onSave` 异步化 — PASS（失败路径也 resolve；在途能挡住二次提交且用例能转红）

- 签名 `(draft) => Promise<EntrySaveResult>`（`entry-form.tsx:86`）；`submit` 改为 `setSaving(true)` + `void (async () => { … })()`，`await onSave(...)` 之后才 `setSaveIssues` / `onSaved`，`finally` 复位 `saving`（`:198–218`）——6.6 那句「未兑现的 Promise 被当结果用」的缺陷正是本票修掉的东西（RED 里那条 `TypeError: saveIssues is not iterable` 就是它的现场）。
- **不抛到 React 边界**：`onSave` 的实现面（`api.ts`）是 async 函数且五个分支都 `return` 结果对象，`transport` 把 `fetch` 抛错收成 `failure('network')`——失败一律兑现为 `{ ok: false, error }`，不存在 reject 路径，因此表单里没有 reject 会冒到渲染相。
- **在途禁用拦得住**：`:200` 先判 `saving`（按钮 `disabled` 挡不住直接派发的 `form.submit`，所以入口再判一次），`:289` 按钮 `disabled={!canSave || saving}`。用例 `entry-form.spec.tsx` 的「进行中禁用保存按钮、挡住二次提交，兑现后回传落库条目」用一个手动 resolve 的 pending Promise：点一次 → `onSave` 1 次 + 按钮 `disabled === true`；再 `submitForm()` → 仍 1 次；兑现后 `onSaved` 1 次且按钮复位。去掉任一层的 `saving` 判据，该用例都会红。
- **6.6 的调用点全部跟上**：`src/` 内 `EntryForm` 尚无消费者（9.1 才挂到面板），唯一调用面是 `entry-form.spec.tsx`——其 `makeSave` 夹具与三处既有用例已同步改成 `Promise.resolve(回结果)` + `settle()`；`tsc -b` 通过即证明没有遗留同步调用点。

### 6. 裁决正确性：「损坏」走 `degraded` 而非错误通道 — 裁决成立，不是把错误吞了

- 设计**逐字**这么定：§Routes 的 `GET` 行响应为 `{ entries, degraded?: 'missing' | 'corrupt', path?: string }`，错误列只有 `403, 500`（`design.md:428`）；§Data Contracts 明说「只多一个列表响应的 `degraded` 分类字段」（`:554`）；§Error Strategy 把缺文件/损坏并列写成「空列表 + 引导态」「空列表 + 只读提示带 `path`，不覆盖原文件」（`:560–561`）；Physical Data Model 甚至规定未知 `version` 也按 `corrupt` 降级并带 `path`（`:549`）。需求 8.3「以空词库启动并显示引导态，**不报错**」、8.4「保留原文件不覆盖…提示文件路径」同向。
- 故「损坏」是 200 数据面的并列分支，不是被吞掉的 5xx：`4xx/5xx` 仍全部落族且可读（核实点 1），降级另走 `PromptHubDegrade`（`api.ts:79–88`）。把可读态塞进错误通道反而会让「空词库引导态」与「请求失败」在 UI 上共用一条通道，与 8.3/8.4 的「不报错」相悖。
- 服务端实现与之一致（`routes/prompts.ts:171–175`，`load()` 永不抛错、降级只经返回值表达），client 解码与之逐字段对齐。**未发现设计强制项被静默替换**。

### 7. 边界与门禁 — PASS（含 RED 强度的判定与三次变异的独立还原）

- 越界：恰为票面点名的三处（核实点 2/4/5 的落点）；`src/client/index.tsx`、按钮（7.x）、剪藏（8.x）、设置卡均未被触碰；三份 spec 文档 `git status` 零改动。
- 门禁独复核（不引用回执）：`oxfmt` / `oxlint` / `tsc -b` / `check:repo` 四项自跑全 `RC=0`；四文件 `§` 0 命中；`src/client/` 除 `i18n/` 外无中文字面量。
- **RED 强度**：`impl-6.7-red.log` 28 条 FAIL = 23 条 `AssertionError` + 1 条用例失败（`entry-form` 在途用例）导致 6 行 `TypeError: saveIssues is not iterable` 堆栈（同一失败重复计）。按「断言级 / 类型级」口径判：27 条为断言级，那 1 条是**票面要修的缺陷本身**（同步实现把未兑现 Promise 当结果对象）在用例上暴露为运行时类型错，落点指向 `entry-form.tsx:167`，实现后转绿——属 RED 成立的正常形态，不判弱证据。RED 期实现面只放类型桩（不发请求、无 chip/降级区、表单仍同步）这一前提与失败分面吻合（200 一例、正常文件 `degraded: null`、不认识的标记、无降级三例被桩恰好满足而未红，回执 `:37` 已自报）。
- **三次变异独立还原**：`impl-6.7-mut1.log`（403→网络族）2 failed、`mut2`（丢 `degraded`/`path`）3 failed、`mut3`（chip 不调 `toggleTag`）2 failed，各 `MUTANT_RC=1`，且**每份日志自带** `RESTORED` + 591 passed + `RESTORED_RC=0` + `RESTORED_OK`；失败用例名与变异点一一对应（如 mut1 的两条都是 403 守卫族用例，含「403 且响应体不是 JSON」这条）。
- 复原态实证：当前工作区 `KIND_BY_CODE['loopback-denied'] === 'guard'`（`api.ts:112`）、`degradedOf` 透传完好，我另跑 85 例全绿——变异未残留在树里。

## 四、发现

| # | 级别 | 发现 | 位置 |
|---|---|---|---|
| 1 | Suggestion（**须在 9.1 落地，勿丢**） | `EntrySaveResult` 的失败分支只有 `errors: readonly PromptFieldError[]`，没有「非字段级失败」槽位；`api` 的 `write-failed`（进而 `network`/`failed`）没有可表达的字段错误，若 9.1 直接映射成 `{ ok: false, errors: [] }`，表单只渲染字段问题行（`entry-form.tsx:175` 合并 `issues`，空数组即不渲染），用户在写失败时**看不到任何提示**——需求 8.6 的「可读错误反馈」半条落空（「不丢编辑内容」已满足）。本票边界只含「异步 + in-flight」，故不阻塞；9.1 接线时须给表单加一行通用错误（或让面板承载），并有用例 | `entry-form.tsx:77`（失败分支只有 `errors`）、`:175`；`api.ts:121` |
| 2 | Suggestion | `decodeLibrary` 用 `row.entries.filter(isEntry)` 静默丢弃缺字段的行（缺 `id`/`title`/`body`/`tags` 任一项）。单行丢弃有注释与用例辩护（`api.spec.ts:324–331`），但若**全部**行都被丢，结果仍是 `ok: true` + 空数组，UI 表现为「空词库 + 引导态」，把契约漂移伪装成「用户没有数据」，与需求 8 系「不伪造数据」的取向有张力。建议：全丢时归 `failed`（或对丢弃计数给可读提示） | `api.ts:171–180`、`:205–210` |
| 3 | Suggestion | `void (async () => { … })()` 无 `catch`：`onSave` 若 reject（当前 `api.ts` 不会，但签名允许），会变成未处理的 Promise 拒绝——`saving` 仍由 `finally` 复位，界面不挂，但失败无声。加一层 `catch` 落到一行通用提示或 `console` 级记录即可 | `entry-form.tsx:203–218` |
| 4 | Suggestion（测试面） | `invalid` 族（`invalid-entry` / `empty-draft`）与 `guard` 族的**区分**无任何用例覆盖：`api.spec.ts` 里 `invalid-entry`/`empty-draft` 零出现。若有人把这两个码改归 `guard`，现有 26 例不会红，而「互斥」的这条边就失去了机械保护 | `api.spec.ts`（缺一例）、`api.ts:114–115` |
| 5 | FYI | `api.ts:90–94` 有一段悬空 JSDoc（写「一次调用的结果」却紧贴 `PromptHubApiFailure` 展开），是 `PromptHubApiResult` 的文档错位；无功能影响，`oxlint` 不报 | `api.ts:90–99` |
| 6 | FYI | 降级区先于两种空态判断：若将来出现「`degraded` 非空 + `entries` 非空」（当前宿主在降级时 `entries` 恒为 `[]`），会同时渲染降级区与列表——是提示叠加而非互斥破坏，届时按需要再收 | `prompt-hub-panel.tsx:499–530` |
| 7 | FYI | 降级但宿主未给 `path` 时 `path` 为 `''`，缺文件分支会渲染一行空的 `prompt-hub-degraded-path`。当前 `store.load()` 的降级快照恒带 `path`，属防御分支的观感问题 | `api.ts:200`、`prompt-hub-panel.tsx:503–507` |
| 8 | FYI | 面板 chip 的 `key={tag}` 依赖标签去重不变式（`normalizeEntry` 保证去重保序）；若上游数据不去重会出现 React key 冲突。当前真源成立，仅备查 | `prompt-hub-panel.tsx:540` |

## 五、结论

空值/降级/错误三条通道各自封闭且与服务端形状逐字段对齐；归一分类以协议满键表为唯一真源，状态码没有外泄位；chip 与 `onSave` 两处承接都按票面契约落地并且用例能转红；「损坏走 200 `degraded`」的裁决由 design §Routes/§Data Contracts/§Error Strategy 与需求 8.3/8.4 双重支撑，不是吞错。四项建议（尤其第 1 条）应在 9.1 接线时消化，不构成对 6.7 的阻塞。

**VERDICT: APPROVED**
