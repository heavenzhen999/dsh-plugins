---
STATUS: READY_FOR_REVIEW
TASK: 6.7
RC: 0
EVIDENCE: .kiro/specs/20261113-prompt-hub/task-back/impl-6.7.log / impl-6.7-red.log / impl-6.7-mut1.log / impl-6.7-mut2.log / impl-6.7-mut3.log
---

# 票 6.7 证据 · client 取数适配与降级

## 变更摘要

- 新增 `src/client/behaviors/api.ts`：五个薄函数（列 / 建 / 改 / 删 / 润色），路径一律取 `PROMPT_HUB_API` 与 `promptByIdPath`，本文件零路径字面量；入参出参全取 `shared/protocol.ts` 的 DTO。
- 错误归一成封闭分类 `PromptHubApiErrorKind`（network / guard / write-failed / invalid / not-found / unavailable / failed），码→族走满键表、码→文案键复用 `ERROR_KEY_BY_CODE`；归一结果只有 `kind` / `code` / `key` 三个字段，**没有状态码位**。
- 数据面降级：200 响应里的 `degraded` + `path` 原样透成 `PromptHubDegrade`（含 `empty.*` 文案键），失败通道与降级通道分开——见「裁决与偏差登记」第 1 条。
- 新增 `tests/client/behaviors/api.spec.ts`（26 例）：五个端点的 URL / 方法 / 请求体、六类响应各自落族、模型侧四码折叠、降级透传、解码兜底。
- `prompt-hub-panel.tsx`：条目标签渲染为可点 chip（点击只调 `panel-state` 的 `toggleTag`，再点取消，条目数据零改动）；新增降级区（`.degradedPath` + `data-testid="prompt-hub-degraded[-path]"`），降级时不再叠两种空态。
- `entry-form.tsx`：`onSave` 改异步 `Promise<EntrySaveResult>` + 在途 `saving`（禁用保存按钮，并在提交入口再挡一次直接派发的 `submit`）；9.1 按此签名接线即可，不留半截。
- 测试增量 32 例（api 26 / 面板 chip 2 + 降级 3 / 表单在途 1），整包 591 例全绿；不引新依赖、无重试 / 缓存 / 乐观更新、未接按钮（7.x）与剪藏（8.x）。

## 证据明细

### RED（断言级）

`impl-6.7-red.log`：`$ pnpm -C packages/dsh-prompt-hub test` → `RED_RC=1`，`Test Files 3 failed | 15 passed (18)`、`Tests 28 failed | 563 passed (591)`。RED 期实现面只放类型桩（`createPromptHubApi` 不发请求、面板无 chip / 降级区、表单仍同步），失败均为断言不符：

```text
 FAIL  tests/client/behaviors/api.spec.ts > 归一 · 六类响应各自落族 > 403 loopback-denied：守卫族，文案取 error.loopbackDenied
AssertionError: expected true to be false // Object.is equality

 FAIL  tests/client/behaviors/api.spec.ts > 降级 · 缺文件与损坏原样透到上层 > missing：给引导态文案键，带上文件路径
AssertionError: expected { ok: true, value: [], degraded: null } to deeply equal { ok: true, value: [], …(1) }

 FAIL  tests/client/components/panels/prompt-hub-panel.spec.tsx > 标签 chip > 每个标签一个 chip；点击切标签筛选、再点取消，条目数据保持原样
AssertionError: expected [] to deeply equal [ '中文', '写作' ]
```

28 条失败的分面：api 23（6 类里的 200 一例与「正常文件 degraded 为 null」「不认识的标记不当降级」三例被桩恰好满足，不计入）、面板 chip 2 + 降级 2（无降级那条被桩满足）、表单在途 1。

唯一一条**非**断言级的是表单用例：`TypeError: saveIssues is not iterable`（`entry-form.tsx:167`）——同步实现把未兑现的 Promise 当结果对象用，正是本票要修的缺陷本身，故照实留档而不改写。

### 变异自检（各 `MUTANT_RC=1` + 独立 `RESTORED_OK`）

| 日志 | 变异 | 结果 |
|---|---|---|
| `impl-6.7-mut1.log` | 403 归一成网络族（`KIND_BY_CODE` 的 `loopback-denied` 改成 `network`） | `MUTANT_RC=1`（2 failed：`403 loopback-denied：守卫族…`、`403 且响应体不是 JSON → 仍按状态码落守卫族`）；复原后 `RESTORED_RC=0` + `RESTORED_OK` |
| `impl-6.7-mut2.log` | 丢掉 `degraded` / `path` 透传（list 成功分支固定 `degraded: null`） | `MUTANT_RC=1`（3 failed：missing / corrupt / 宿主没给路径三条透传用例）；复原后 `RESTORED_RC=0` + `RESTORED_OK` |
| `impl-6.7-mut3.log` | chip 点击不调 `toggleTag`（`onClick` 里只读标签名） | `MUTANT_RC=1`（2 failed：chip 切筛选、chip 过滤两条）；复原后 `RESTORED_RC=0` + `RESTORED_OK` |

三份日志共用形态：首行变异描述 → `MUTANT_APPLIED` → 变异体用例输出（含失败用例名）→ `MUTANT_RC=` → `RESTORED` → 复原后用例输出 → `RESTORED_RC=` → `RESTORED_OK`。

### 六类响应各自的归一结果

| 服务端返回 | 归一后 | 文案键 |
|---|---|---|
| 200 `{ entries }` | `ok: true`，`value` 为条目数组，`degraded: null` | — |
| 400 `body-invalid` | `kind: 'guard'`（守卫族） | `error.bodyInvalid` |
| 403 `loopback-denied` | `kind: 'guard'`（守卫族） | `error.loopbackDenied` |
| 404 `not-found` | `kind: 'not-found'` | `error.notFound` |
| 500 `store-write-failed` | `kind: 'write-failed'`（写失败族） | `error.storeWriteFailed` |
| 500 `internal` / 解不出契约 | `kind: 'failed'`（兜底族） | `error.internal` / `error.unknown` |
| fetch 抛错（网络异常） | `kind: 'network'`（网络族） | `error.network` |

另钉住两件事：① 模型侧四码 `model-unavailable`(422) / `auth`(422) / `rate-limited`(503) / `timeout`(504) 同归 `unavailable` 一族且各取自己的文案键（折叠证明这不是码原样透传）；② 归一对象只有 `kind` / `code` / `key` 三个键（`Object.keys` 断言），状态码没有位置可漏出去。

### `degraded` / `path` 透传断言

- `missing`：`{ entries: [], degraded: 'missing', path }` → 结果整体等于 `{ ok: true, value: [], degraded: { kind: 'degraded', reason: 'missing', path, key: KEY.emptyMissing } }`。
- `corrupt`：`reason` / `path` / `key`（`KEY.emptyCorrupt`）三项逐条断言。
- 反向两例：无 `degraded` 字段 → `degraded` 为 `null`；`degraded: 'weird'` 这类不认识的标记不当降级（不猜）。
- 边界一例：降级但宿主没给 `path` → 保留原因与文案键，`path` 给空串（不因缺路径就丢掉降级）。

### chip 点击断言

- `每个标签一个 chip；点击切标签筛选、再点取消，条目数据保持原样`：两个标签各渲染一个 `[data-testid="prompt-hub-entry-tag"]`，`aria-pressed` 初始 `false`；点击后 `state.getSnapshot().filter.tags` 等于 `['中文']`、`aria-pressed` 转 `true`；再点回到 `[]` 与 `false`；前后 `entries` 深比较完全一致（chip 只写筛选条件，不碰条目）。
- `点 chip 后列表按标签过滤：不带该标签的行离开，再点恢复`：两行 → 点 chip 后只剩带该标签的一行 → 再点恢复两行（筛选与列表同源）。
- 面板另有三例钉降级区：损坏 → 只读提示就地插入路径、且两种空态都不出现；缺文件 → 引导态文案 + 单独一行 `prompt-hub-degraded-path`（文本等于路径）；无降级 → 降级区不渲染、零条仍给引导态。

### `onSave` 异步化的结论

本票**一并改**，不留给 9.1：取数层五个函数天然回 Promise，表单的保存必然异步；且 9.1 票面已写「`onSave` 按 6.7 的异步签名接线」。落地为 `onSave: (draft) => Promise<EntrySaveResult>` + `saving` 状态：在途时保存按钮 `disabled`，提交入口再判一次（按钮禁用挡不住直接派发的 `submit` 事件），落库结果兑现后才 `onSaved`。9.1 只需把 `onSave` 接到 `api.create/update` 并把回传条目写回列表。

## 裁决与偏差登记（需控制器知悉）

1. **降级不进错误通道**：需求 8.3 / 8.4 要求缺文件与损坏「以空词库启动、不报错」，故 `degraded` + `path` 作为 200 的成功载荷透传（`PromptHubDegrade`），而不是 `kind: 'degraded'` 的失败分支——把可读态塞进错误通道会让「空词库引导态」和「请求失败」在 UI 上共用一条通道。四类里的「损坏」因此落在 `degraded` 这条并列的分支上，文案键取 `empty.missing` / `empty.corrupt`。
2. **触碰面超出 `_Boundary` 的字面**：chip 的 DOM 在 `client/panels/prompt-hub-panel`（票面第二条「承接」已点名 6.5 只交了条目正文渲染），`onSave` 异步签名在 `client/panels/entry-form`（票面第三条与 9.1 票面双向指向本票）。两处均随本票改动与用例一起交付，未改 `tasks.md` / `design.md` / `requirements.md`。
3. **`path` 的呈现分两支**：损坏的文案自带 `{path}` 占位，就地把路径插进句子、不再重复一行；缺文件的文案不提路径，另给一行 `prompt-hub-degraded-path`。两条都满足「提示并带文件路径」，且不出现同一路径写两遍。
4. **未做超时与取消**：`AbortController` 与 `signal` 传导归润色按钮的装配（7.2 的「进行中可取消」），本层不发明第二套取消语义。
