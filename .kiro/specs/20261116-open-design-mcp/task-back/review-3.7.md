---
VERDICT: APPROVED
TASK: 3.7
RC: 0
EVIDENCE: /tmp/r37-test.log, /tmp/r37-tc.log, /tmp/r37-build.log, /tmp/r37-fmt.log, /tmp/r37-dict.log, /tmp/r37-mut.log, /tmp/r37-restore.log, /tmp/r37-cssmut.log
---

# 评审 3.7 · 展开态结果区（UI 行为）

评审对象：`src/client/components/settings/probe-result.tsx`（新）、`open-design-mcp-settings-card.tsx`、`.module.css`、`src/client/i18n/index.ts`、`tests/client/components/settings/probe-result.spec.tsx`（新）、`probe-result-css.spec.ts`（新）、`tests/client/i18n/locales.spec.ts`（均未提交）。

评审者自行复核：`git status --porcelain -uall` / `git diff` 全量读过；实现者报告只作上下文。评审期间为验证「测试是否咬得住」曾临时改动 i18n / tsx / probe-result / css 四份文件，**均已复原**（复原后 `git diff --stat` 与评审前逐项一致：i18n +4、css +109、tsx +28−4、locales +1）。

## 发现明细

### 1. 失败态缺设计稿的「本次用到的端点」灰行 — 契约缺口，登记给 4.2（非本票缺陷）

- 设计稿 `design/open-design-mcp/card-testing.html:127` 的失败态有第三行 `<div class="result-text muted">本次用到的端点 …`。
- 契约无此数据：`src/shared/server.ts:74-76` 的 `ProbeOutcome` 失败支为 `{ ok:false; stage; timedOut; message }`，**没有** `endpoint`；`StatusView` 也不携带端点。实现不渲染该行是唯一正确选择（编造端点即造假数据）。
- 佐证「原本预期要渲染」：字典 `KEY.testEndpointFailed`（`i18n/index.ts:111`）、zh `本次用到的端点`（`:205`）、en（`:290`）三处俱在，但全仓 `src/**` 无任何引用——是 3.3 按稿预置、3.7 无法消费的死键。
- 定性：这是「设计稿有、契约无」，不是 3.7 的渲染缺陷。补 `ProbeOutcome.endpoint?` 属改 `shared/*` 类型，超出本票 `_Boundary: SettingsCard（展开态结果区）_`，**不予要求**。
- 处置（必须承接，勿丢）：4.2「设计稿对齐复核」按「稿有实现无」处理——二选一并登记 `docs/todo/<date>-open-design-mcp.md`：① 稿去掉该行（契约不供端点）；② 控制器另开补契约票（`ProbeOutcome` 失败支加 `endpoint`）后回填实现。当前该缺口只写在 `impl-3.7.md` 的「需评审关注（非阻塞）」，建议在 4.2 的 `design-alignment.md` 里显式落一条，避免复核时被当成遗漏。
- 不构成驳回：`tasks.md:190` 只要求失败显示「阶段 / 是否超时 / `message`」，需求 4.2、4.4（端点只在成功支）均不含此项。

### 2. 三态 `role="status"` 只有进行中一支 — Suggestion（4.2 对齐面 + 一处测试脆弱点）

- 稿：`card-testing.html:50,80,121` 与 `card-expanded.html:96` 三支结果块**都**带 `role="status"`（pending 另加 `aria-live="polite"`），且 ok/fail 标题前有图标（✓ / !）。实现在 `probe-result.tsx:65` 只有 pending 带 `role="status"`，ok/fail（`:81`、`:106`）无 role、也无图标。
- 功能无碍（`role="status"` 隐含 polite，全部缺失只是不播报）；`design.md:595` 的「状态文案落 `role="status"` 区域」只指折叠态摘要，未覆盖结果区，故不升级为 Important。
- **注意连带风险**：若 4.2 按稿给 ok/fail 补 `role="status"`，`probe-result.spec.tsx:127-130` 的 `summaryText()`（`getAllByRole('status')[0]`，靠 DOM 顺序取折叠态摘要）会取到结果区而误判——届时必须同步把该 helper 收窄（改按容器/`aria-label` 定位）。实现者报告也自陈了这个顺序假设，此处补一句触发条件。

### 3. CONCERNS ② 的表述不精确，但选型站得住 — FYI

- 宿主 token 里并非「没有语义底色」：`--dsw-alias-state-success-tertiary`（`design-platform.css:293` 亮=green-100、`:445` 暗=green-900）正好是设计稿 `--ok-bg`（`design/tokens.css:14/61`）的对应物；但 `state-error-*` 只有 primary/secondary，**没有** tertiary（全表 13 个 `--dsw-alias-state-*`，无 `error-tertiary`）。
- 因此「三态统一 `bg-layer-2` + 语义色落边框/标题」是自洽选择：只给 ok 支上底色会让成功/失败两支不对称。不算偏离 token 体系，不要求改；若 4.2 硬贴稿，只能接受这个不对称，评审不建议。

### 4. 网络层异常被硬映射成 `stage:'connect'` — FYI（非本票范围）

`card-model.ts:195-197` 的 `transportFailure()` 把任意 `POST /test` 网络失败落成 `{ stage:'connect', timedOut:false }`，于是 fetch 失败时结果区会显示「测试失败 · 启动阶段（spawn）」——实际连进程都没起来。属 3.4 的触达路径既定行为，3.7 只渲染不判定；登记给后续（建议阶段词在服务端 `routes/test.ts` 或新增 `stage:'transport'`，均需动契约）。

### 5. 边界内的两处「越界但有据」改动 — FYI

- `src/client/i18n/index.ts` 加 1 键 `testTimedOut`（zh `等待超时` / en `Timed out`）不在 `SettingsCard` 字面边界内，但 `tasks.md:190` 要求显示「是否超时」而 3.3 未给该词；3.5 补 `parseError*` / `detectFailed*` 是先例，且中英等集、无空值、`locales.spec.ts` 的必填分组已同步登记（不改该键则「没有未登记的键」判据会红）。
- 结果区内 `MIDDLE_DOT = ' · '`（`probe-result.tsx:31`）与 `PATH_SEPARATOR`（`settings-card.tsx:71`）同为分隔符常量，不是文案；文案本身全经 `t()`。

## 逐条核实

| # | 核实项 | 结论 | 证据 |
|---|---|---|---|
| 1 | 三态字段逐项、取自 `ProbeOutcome` 真字段 | **通过** | 成功：`toolCount`→标题 `{count}`（`probe-result.tsx:84`）、`toolNames`→chips 前 5 + `其余 {n} 个`（`:78-97`）、`endpoint`→`testEndpointSuccess` 行（`:98-100`）、`durationMs`→`(ms/1000).toFixed(1)` s（`:52-54,85`）；失败：`stage` 经 `STAGE_KEYS` 映射 `connect`/`list`（`:34,108`）、`timedOut` 追加独立 `<span>`（`:109`）、`message` 插 `testFailedBody`（`:111`）；进行中：`testRunningTitle`+`testRunningHint`（`:66-70`）。四字段/三字段无一项缺失，无一项取自别处；`durationMs=1200`→`1.2` 与稿 `1.2 s` 一致 |
| 2 | 与折叠态共享状态、不另建一份 | **通过** | `ProbeResult` 全部 props（`probe`/`testing`/`t`），无 `useState`/`useRef`/请求；卡上 `probe` 直接解构自 `state.model`（`settings-card.tsx:139`），写入方只有 `store.update({ probe })`（`card-model.ts:229,236`）。三轮临时改实现后 `runTest` 仍只有一处 |
| 3 | 展开态触发入口 | **通过** | 按钮在展开态保存行内、位于「保存」之后 / 启用开关之前（`settings-card.tsx:352-361`），与稿 `card-expanded.html:87-93` 的 `保存并注册 / 测试连接 / spacer / 启用` 顺序一致；`onClick → store.runTest()`、`disabled={busy}`，无自建请求；文案 `testRunning` / `buttonRetest` / `buttonTestConnect` 三支全部取自字典；点击后 `publish({ expanded:true, busy:'testing', probe:null })` → 结果区 `data-state="pending"`（实测断言通过） |
| 4 | 进行中禁用重复触发、不发第二次请求 | **通过** | 双重门：按钮 `disabled={busy}`（`:355`）+ `runTest` 内 `if (busy !== 'idle') return`（`card-model.ts:227`）。实测：删掉 `disabled={busy}` 后 `进行中重复触发被禁用` 与 `展开态自带…` 两例立刻红（`/tmp/r37-mut.log`，4 failed），复原后 13 passed |
| 5 | 「失败后折叠态未被改写」「展开再收起徽标与摘要不变」确有断言 | **通过** | `probe-result.spec.tsx:265-277`（失败后 `badgeText()`/`summaryText()` 仍是「已连接 · 22 个工具」/ `command`，且入口换 `buttonRetest`）；`:279-295`（收起后徽标/摘要不变，再展开结果区仍 `ok`）。断言锚在对齐用的 zh 字典值上，不是自证式字符串 |
| 6 | 改字典两处同时变 | **通过（自跑实验）** | 见下方「字典联动实验」；另有常驻用例 `:297-316` 用 patched-`t`（`⟨key⟩`）证明折叠态徽标与展开态按钮/结果区标题同源取词 |
| 7 | CSS 陷阱：`<h3>`/`<p>` `margin: 0`、容器 `line-height: 1.6` | **通过** | `.result{margin 无、line-height:1.6}`、`.resultHead{margin:0;line-height:1.6}`、`.resultText{margin:0;line-height:1.6}`（`module.css` 新增段）。仓内无全局 reset（与本仓既有教训一致），未依赖宿主 body |
| 8 | `probe-result-css.spec.ts` 是否真能咬住 | **通过（自跑实验）** | 只有 3 条源码正则，但确实咬住：删掉 `.resultHead` 的 `margin: 0` 后该例红（`/tmp/r37-cssmut.log`，1 failed / 2 passed），复原转绿。**局限**（不构成驳回）：只校验 CSS 文本，不校验 DOM 是否真用这些类、也不覆盖 `.chip`/`.mono` 等其余文本位；仓内已有同类先例 `packages/dsh-git-worktree/tests/select-css.spec.ts`，属既有写法 |
| 9 | CONCERNS ①（失败态端点） | **核实为真，处置见发现 1** | `shared/server.ts:74-76` 失败支确无 `endpoint`；`testEndpointFailed` 三处定义、零引用 |
| 10 | CONCERNS ②（token） | **核实为部分误述，选型可留** | 见发现 3 |
| 11 | 边界：不改折叠态 / 3.5、3.6 区块 / `shared/*` / `design/**` | **通过** | tsx diff 只有 4 处：头注释改写、`probe` 解构、`testLabel`、展开态新增按钮 + `<ProbeResult>`；折叠态按钮与展开开关**一字未动**。`git status` 无 `src/shared/**`、无 `design/**`、无 3.5/3.6 组件改动 |
| 12 | 验收命令（自跑，非采信报告） | **通过** | `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → RC=0，19 文件 / **218 passed**（`/tmp/r37-test.log`）；`typecheck` RC=0；`build` RC=0（`Build complete`）；`node_modules/.bin/oxfmt --check packages` RC=0，602 files 零命中 |
| 13 | 占位标记 / 密钥 | **CLEAN** | 7 个改动文件 `TBD|TODO|FIXME|HACK|XXX` 零命中；`sk-…|Bearer|password|secret` 零命中 |
| 14 | RED 阶段证据 | **VERIFIED** | `task-back/logs/impl-3.7-red2.log` 实测 2 files failed / **12 failed, 1 passed**，失败项即三态行为与入口断言；`red.log` 为模块不存在（收集失败）。实现者日志真实存在且与自述数量一致 |

### 字典联动实验（本次评审自跑）

1. 备份 `src/client/i18n/index.ts`，把 `zh[statusConnected]` 改成 `已连接X · {count} 个工具`、`zh[testSuccessTitle]` 改成 `连接成功Y · …`。
2. 临时 spec（渲染真卡 + 真容器，只替身 fetch）：断言折叠态出现 `已连接X · 22 个工具`、点折叠态「测试」后展开态出现 `连接成功Y · 6 个工具 · 1.2 s`。
3. 结果 **RC=0**（`/tmp/r37-dict.log`）——一次字典改动同时反映在折叠态徽标与展开态结果区标题上，两处同源。
4. 复原（`cp` 备份回位，不用 `git checkout` 以免抹掉本票未提交改动），临时 spec 删除；复核 `git diff --stat` 与评审前一致。

### 一处口径说明（供控制器参考，不影响结论）

本票「折叠态与展开态的词句都来自 3.3 的字典」无法按字面「改**同一条**字典两处同时变」演示：折叠态徽标取 `statusConnected*`、摘要取 `StatusView.command`（真值，不经字典），展开态取 `testSuccess*` 系列，两态在版式上没有共用键。能证明且已证明的是「两处同源取词、改字典即变」（实验 + patched-`t` 用例）。若控制器要求严格字面口径，需新增一条跨态共用的键（会改动版式语义），评审不建议为此扩票。

### 判定

3.7 的三态渲染、共享状态、展开态入口、进行中门控、字典取词、样式纪律均按票面落地，测试真实咬住实现，门禁四项自跑全绿。发现 1 属「设计稿有、契约无」的跨票缺口（不渲染为正确选择），**登记给 4.2 / 控制器裁决**；发现 2–5 为 Suggestion / FYI。据此 APPROVED。
