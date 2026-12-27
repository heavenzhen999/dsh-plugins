---
VERDICT: APPROVED
TASK: 2.2
RC: 0
REVIEWER: 独立任务评审者（kiro-review 协议）
---

# review-2.2 · 打开路由 OpenEditorRoute

## 事实来源

自行读取，未采信实现者回执：

- `git status --porcelain` / `git log`：2.2 新增两文件为 untracked —— `packages/dsh-open-in-editor/src/routes/open-editor.ts`（111 行全文已读）、`tests/routes/open-editor.spec.ts`（258 行全文已读）；`editors.ts` / `editors.spec.ts` 属 2.1 面，`behaviors/core/editors.ts` 属已提交的 1.3（`cb648f9`）。
- spec 片段：design.md 133-161、188-257、300-322；requirements.md 41-48；research.md 67-73、80-84；tasks.md 29-33。
- 既有件全文：`src/routes/run.ts`（1-43）、`src/routes/index.ts`、`src/shared/protocol.ts`、`src/behaviors/core/editors.ts`、`tests/behaviors/editors-core.spec.ts`（92-146）、`packages/dsh-plugin-shared/src/host/routes/http.ts`（20-64）。
- 宿主侧：`@deepseek-ai/dsh-host-webserver@0.1.1-rc.2` 的 `lib/index.js` 路由表按 pathname 匹配（`exact` Map，无 method 字段）。

## 机械检查

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 测试 | `pnpm -C packages/dsh-open-in-editor test` | RC=0，`Test Files 26 passed (26)` / `Tests 409 passed (409)` |
| 类型 | `pnpm -C packages/dsh-open-in-editor typecheck` | RC=0，`tsc --noEmit` 无输出 |
| 仓门禁 | `node scripts/check-repo.mjs` | RC=1，恰 2 处 `R-2-CM-PKG-7`（`editors.ts`、`open-editor.ts`），无第 3 处 |
| 占位标记 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 两文件 | 无命中（rc=1） |
| 密钥 | `grep -niE 'secret\|token\|password\|api_key\|sk-'` 两文件 | 无命中（rc=1） |
| RED 证据 | `task-back/impl-2.2.log` 第 42-54 行 | 真实：`Cannot find module '../../src/routes/open-editor.ts'`、`Test Files 1 failed \| 25 passed`；GREEN 段 `26 passed` |
| 边界 | 2.2 面 | 仅在 `_Boundary: OpenEditorRoute_`（动作文件 + 其 spec）；`routes/index.ts`、`src/index.ts`、protocol、client 未动 |

## 逐条核查

### 1. 校验序列完整且顺序正确（重点：编辑器在表内）

`open-editor.ts:63-108` 五段与 design.md:254 的「loopback → JSON body → 两字段非空 → 目录存在 → 编辑器在表内且已解析 → 启动」逐段同序：`isLoopbackRequest`(65) → `readJsonBody({objectOnly:true})`(71) → 两字段非空 string(79) → `deps.dirExists(cwd)`(85) → `editorRuntime.launch(editorId, cwd)`(93)。

「编辑器在表内」这一步不在路由文件内，而在 `behaviors/core/editors.ts:98-99`（1.3 已提交）：

```
const entry = BUILTIN_EDITORS.find((candidate) => candidate.id === editorId)
if (entry === undefined) throw new EditorLaunchError('entry-not-found', { name: editorId })
```

该判断位于 `isSsh()`(101)、`probe(entry.command)`(102)、`launch(...)`(104) **之前**——任何探测与 spawn 都不可能发生在未知 id 被拒之前。断言证据：`tests/behaviors/editors-core.spec.ts:113-118`（L2「未知编辑器：entry-not-found，detail.name = editorId，不探测不启动」）显式断言 `expect(probes).toHaveLength(0)`、`expect(launched).toHaveLength(0)`；L3 对 SSH 同样断言二者为 0。

路由侧映射：`STATUS_BY_CODE['entry-not-found'] = 400`（open-editor.ts:48），测试 `open-editor.spec.ts:200-207` 断言 400 + `detail:{name:'cursor'}`——不是 502。因此「未知/非法 editorId 在任何探测或 spawn 之前被拒、映射为 400」成立，且「未触碰探测/启动」有测试硬断言（在 1.3 的运行时段，属本任务校验链的必需一环，已随 409 例全绿）。

### 2. 状态码映射与 run.ts 逐键一致

机械比对（`sed` 取两处 `STATUS_BY_CODE` 块后 `diff`）：文本级完全一致，各 9 键，`diff` 无差异；两处均为满键 `Record<OpenErrorCode, number>`，`protocol.ts:92-101` 的 `OpenErrorCode` 恰 9 值——无新码、无缺键、无 `?? 500` 兜底。design.md:252（错误「403、400、500、502」）与 311-321 错误处理表四种状态全部可达。

### 3. 已裁决事项 1：目录不存在 → 400 `dir-missing`

成立。design.md:317「目录不存在 → 400 `dir-missing`」；`run.ts:48` 与 `open-editor.ts:46` 同为 400；500 仅 `spawn-failed`（design.md:319），502 为 `launch-failed`（318/320）。实现者按 design 落 400，非契约异常防御归一到 500 `spawn-failed`(100-103)，与 `run.ts:101-105` 同形。任务卡「500 目录不存在」被 design 覆盖，结论与两处逐键一致。

### 4. 已裁决事项 2：打开路由不做 405 方法围栏

核实「无围栏但不会误成功」：宿主路由表按 pathname 匹配（`lib/index.js:271-272` 的 `exact` Map），无 method 维度——与既有 `POST /run` 同形。无 body 的 GET 走到 `readJsonBody` → `text === ''` → `null`（`shared/host/http.ts:44`）→ 400 `body-invalid`，落不到 spawn。唯一余量：带合法 JSON body 的 GET 仍会走完整链路（FYI-1）。design.md:252 未列 405，与既有先例一致，不构成缺陷。

### 5. SSH 拒绝（需求 3.4）

`editors.ts:101` 抛 `launch-failed` + `detail.reason='ssh-session'`，先于 probe 与 spawn；L3 断言 `probes`/`launched` 均为 0（不 spawn）；路由映射 502（`STATUS_BY_CODE`）且测试 `open-editor.spec.ts:249-257` 断言 `detail:{reason:'ssh-session'}` 与 `payload.result` 为 `undefined`（不透出 resolved）。符合 requirements.md:46 与 design.md:318、design.md:160「SSH 会话在打开路由内拒绝，不触发 spawn」。

### 6. 成功响应形状与 `OpenEditorResult` 收口

路由不手搓载荷：`launch()` 返回类型即 `Promise<OpenEditorResult>`（`editors.ts:55`、实现在 118 行返回 `{ ok:true, editorId: entry.id, resolved, cwd }`），路由 `writeJson(res, 200, { result })`（open-editor.ts:107）原样透出。形状 = design.md:300-305 与 `protocol.ts:82-89`（`ok/editorId/resolved/cwd`）逐字段一致；测试断言 `toEqual({ok:true, editorId:'qoder', resolved:'/opt/qoder', cwd:'/ws/project'})`。

### 7. 测试判别力

- 403：3 例（两远端 IP + `remoteAddress=null`）各断言 403/`loopback-denied`/`launch` 零调用；另有「非本机 + 非法 JSON → 403」顺序钉点。
- 四类 400 各有独立用例且断言 code：`body-invalid` 6 例（`{`、`not-json`、`[1,2]`、`"str"`、`null`、空串）、`missing-fields` 7 例、`dir-missing` 1 例 + 2 处顺序断言（字段先于目录、目录先于表内）、`entry-not-found`/`command-not-found` 各 1 例。前七例均断言 `launch` 零调用。
- 500：2 例（运行时 `spawn-failed` 透传 detail.reason；非契约 `Error('boom')` 防御归一，显式断言「不落 502」）。
- 502：2 例（观察窗早退 exitCode/stderr；SSH reason）。
- 200：1 例，断言 `{result}` 全形 + `launch` 收到 `('qoder','/ws/project')` + 调用次数 1。
- 路由形状：恰一条 `kind:'exact'`，path 取共享常量并回钉字面量。
- 空壳用例：无。删除实现中任一段（loopback 围栏、body 解析、字段校验、目录判定或状态映射）都会令对应用例转红；顺序断言还能挡住「段间换序」。

### 8. 边界与真实度

动作文件只做「校验 → 委派 → 响应」，不解析可执行文件、不碰进程、不预检 SSH（SSH 属运行时职责）——与 design.md:206（入向关系）及 216「cwd 已由路由校验为存在目录」的前置条件方向一致；无跨边界隐藏耦合，未把下游行为上推。真实生产代码，无桩/假路径/推迟实现。

## 发现

1. **Suggestion（S1）**：`STATUS_BY_CODE`（9 键）与 `writeCodeError` 在 `run.ts` 与 `open-editor.ts` 各存一份，无跨文件一致性测试。满键 `Record` 只在**增删码**时编译报错，**改值**（如把 `dir-missing` 改成 500）两边不同步不会被任何检查捕获。本案改 `run.ts` 会越出 `_Boundary: OpenEditorRoute_`，故本次复制是边界正确的选择；建议 4.1 接入面清单时抽公共映射模块，并补一条「两路由同一 code → 同一 status」的断言。
2. **Suggestion（S2）**：缺「路由 + 真实 `makeEditorRuntime`」的组合用例（未知 id / SSH 经真实运行时由路由回 400 / 502 且零探测零 spawn）。当前两半各有硬断言（路由侧 code→status、运行时段 L2/L3），但组合无证据。1.3 评审 S1 已把该证据的兜底路径判给「2.1/2.2 路由集成测试或 4.1 组合根装配测试」，故选 4.1 兜住可接受——**4.1 必须落地**，否则 1.3 S1 与 2.2 S2 同时悬空。
3. **Suggestion（S3）**：`open-editor.spec.ts:200-207` 的 entry-not-found 夹具不自洽——请求体用 `editorId:'qoder'`（合法 id），桩抛 `detail.name='cursor'`。判别力不受影响（200 例已钉死 `editorId` 透传），但读起来易误解，建议请求体改成未知 id 与桩一致。
4. **FYI-1**：带合法 JSON body 的 GET 仍会走完整链路并 spawn（宿主路由表无 method 维度，与 `POST /run` 同形；design.md:252 未列 405）。已按裁决 2 接受。
5. **FYI-2**：非契约异常把 `error.message` 放进 `detail.reason` 回给 client（open-editor.ts:100-103），与 `run.ts:101-105` 同形——内部错误文案外泄面与既有路由持平，非本任务新增风险。
6. **FYI-3**：工作区里 `tasks.md` 有未提交改动（勾 2.1、追加 2.1/2.2 记账两条），不含 2.2 的 `[x]`，属 2.1 批/控制器的记账，不计入 2.2 边界违约。

## 结论

校验序列完整同序、表内判定早于任何探测与 spawn 且有硬断言、9 码映射与 `run.ts` 逐键一致、SSH 502 不 spawn、成功载荷原型收口、四类 400 + 403 + 500 + 502 判别力充分、边界干净、RED/GREEN 证据真实。三条 Suggestion 均为非阻塞，2 与 3 已挂在 4.1。
