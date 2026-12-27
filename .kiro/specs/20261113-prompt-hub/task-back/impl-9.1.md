---
STATUS: DONE
TASK: 9.1
RC: 0
EVIDENCE: task-back/impl-9.1.log
---

## 变更摘要

- **C1**：两个槽位组件改为消费宿主标准 props 的 `useInput(s => s.draft)`；`client/index.ts` 头注释恢复「草稿读面归集成装配」并写明 `readDraft` 只是裁剪宿主下的兜底。
- **I1**：`deleteEntry` 返回 `EntryDeleteResult`，成功后 `setForm(null)` + `refresh()`；失败把可读键交给 `EntryForm` 渲染进 `entry-form-save-error` 同一提示位。
- **I2**：`tests/routes/polish.spec.ts` 响应桩补 `once/removeListener/emitClose`，钉「close 未写完 → abort」「`writableEnded` → 不 abort」；补 `logError` 被调一次的正控。
- **I3**：key 隔离用例改为同一挂载内 `state.setForm({ entry: b })`（不经 cancel），删 `key` 必红。
- **I4**：`registerClipAction` 改为「挂载工厂」并成为生产唯一剪藏注册路径（`apply` 改调它）；`apply` 层补首屏 refresh、剪藏浮标 + 提示宿主 + create 通道、枚举成功/失败断言。
- **I5**：`api.polish(text, signal)` 把信号传给 `fetch`；`startPolishRun` 建 `AbortController`，`cancel()`/卸载即 `abort()`。
- **S1**：`refresh()` 失败给 `reason: 'unavailable'` + `KEY.emptyLoadFailed`，空词库仍 `degraded: null`。
- **S2/承接 2**：`decodeLibrary` 任何一行非法即整份判契约失败（不静默丢行）；空数组仍是正常空词库。
- **S3/S4/S5/S6/S7**：用例标题同步、`createClipNoticeRenderer` 去死参、CSS 注释归位、卡侧类型收成协议 DTO 单源、`pnpm fmt` 落盘且补 `logError` 正控。

## 驳回项结论

| 项 | 结论 | 依据 |
|---|---|---|
| C1 | 已做 | `PolishSeatProps.useInput` / `PromptHubButtonProps.useInput` 接线；三条装配层用例（润色读到同一文本 / 覆盖先确认 / 追加带换行）在旧实现（`readDraft` 兜底）上全部变红（red log 变异 1） |
| I1 | 已做 | `deleteEntry` 成功清表单、失败回 `error.key`；`entry-form.tsx` 的 `confirmDelete` 异步处理并复用 `entry-form-save-error`；装配层 + 面板层 + 表单层用例各覆盖成功/失败 |
| I2 | 已做 | 响应桩具备最小事件面；`emitClose()` 在 dispatch 内触发，断言 `signal.aborted`；`writableEnded` 对照例；`logError` 正控用例（`dispatch blew up` → 500 internal + 调用一次） |
| I3 | 已做 | 用例改为同挂载内切 `form` 目标；变异（删 `key`）实测红：`expected 'A 改过' to be 'B 标题'` |
| I4 | 已做 | `registerClipAction(ctx, mount, label)` 由 `apply` 调用（`src/client/index.ts:470`），浮标与提示宿主同一 effect；`apply` 断言首屏 GET、剪藏 POST 载荷、提示宿主带 `data-prompt-hub-surface`、`ClipToast` 组件两态、枚举成功/失败 |
| I5 | 已做 | `api.polish(text, signal)` → `init.signal`；`startPolishRun.cancel()` 先 `abort()` 再收口；用例钉「取消后 signal.aborted 为真、不写草稿」+ 装配层 signal 传导 + api 层 fetch 收到同一 signal |
| S1 | 已做 | 失败降级 `unavailable`（无路径、不渲染路径行），成功空词库 `degraded: null`；`index.spec` 两分支各一断言 |
| S2 / 承接 2 | 已做 | `decodeLibrary` 由「全丢才失败」改为「任何一行非法即失败」；用例改为部分/全部两例并补空数组不误判 |
| S3 | 已做 | `panel-state.spec` 用例标题改为「快照含开合、筛选、表单目标、词库与降级」；模块注释已含四项，design 由控制器同步 |
| S4 | 已做 | `createClipNoticeRenderer()` 无参；调用点 `src/client/index.ts:473` |
| S5 | 已做 | 「单行条目」注释移到 `.item` 之前，`.toolbar` 注释与规则相邻 |
| S6 | 已做 | `PromptHubProviderOption = ProviderOption`、`PromptHubModelOption = ProviderModelOption`（`shared/protocol.ts` 单源），卡侧不再自声明结构 |
| S7 | 已做 | `task-back/impl-9.1-fmt.log`（FMT_RC=0）；`polish.spec.ts` 的 `logError` 有「被调一次」正控，与零调用断言互为对照 |
| 承接 1 | 已做 | 服务端触发源（I2）+ 客户端中止（I5）双端闭环：close 未写完 → abort；取消/卸载 → abort |
| 承接 2 | 已做 | 见 S2（单行丢弃按「不伪造数据」口径处理并给用例） |

## 证据明细

### 验证（落盘，票面命令）

- `typecheck`：`task-back/impl-9.1.log:2` `TYPECHECK_RC=0`
- `test`：`task-back/impl-9.1.log:145-150` `23 files / 708 passed`，`TEST_RC=0`
- `build`：`task-back/impl-9.1.log.build.log:36` `BUILD_RC=0`
- `fmt`：`task-back/impl-9.1-fmt.log` `FMT_RC=0`（637 files）

### RED（行为断言失败，旧实现上必红）

`task-back/impl-9.1-red.log`（4 组变异，均 `RC=1`，全部为 `AssertionError`，无解析/类型错误）：

1. **C1**：座位退回 `readDraft={shares.readDraft}`（旧实现恒空串）→ 三条全红：
   - `expected undefined to be '我的草稿'`（润色未发出真实草稿）
   - `expected null not to be null`（覆盖确认未展开）
   - `expected [ 'A 正文' ] to deeply equal [ '已有草稿\nA 正文' ]`（无换行分隔）
2. **I2**：删 `controller.abort()` → `expected false to be true`（signal 未中止）
3. **I3**：删 `key={form.entry?.id ?? 'new'}` → `expected 'A 改过' to be 'B 标题'`
4. **I1**：删成功后 `state.setForm(null)` → `expected { entry: … } to be null`

恢复后全包复跑：`TEST_RC=0`（708 passed）。

### 注册点与调用链核验

- 槽位注册（等价命令）：`rg -n 'slots\.inject\(CONVERSATION_INPUT_LEFT_SLOT' packages/dsh-prompt-hub/src/client` → **2 命中**（`prompt-hub-launcher.tsx`、`polish-action.tsx`）。
- 字面量 `conversation.input.left`：`rg -c` 4 命中，**全部是注释**（index.ts 1 / polish-action.tsx 1 / prompt-hub-launcher.tsx 2），与票面 S8 的等价口径一致。
- 剪藏：`registerClipAction` 生产调用点 `src/client/index.ts:470`；`createClipNoticeRenderer` 调用点 `:473`；`ClipToast` 生产渲染 `:381`。
- 未建 `tools/` / `commands/`；未改 `tasks.md` / `design.md` / `task-back/decisions.md`。

### 改动文件（本包）

`src/client/index.ts`、`src/client/behaviors/api.ts`、`src/client/components/panels/{polish-action,prompt-hub-launcher,prompt-hub-panel,entry-form,clip-action}.{ts,tsx}`、`src/client/components/settings/prompt-hub-settings-card.tsx`、`src/client/i18n/index.ts`、`src/client/components/panels/prompt-hub-panel.module.css`；测试：`tests/client/index.spec.ts`、`tests/client/components/panels/{polish-action,prompt-hub-panel,entry-form,clip-action}.spec.tsx|ts`、`tests/client/behaviors/{api,panel-state}.spec.ts`、`tests/client/components/settings/prompt-hub-settings-card.spec.tsx`、`tests/routes/polish.spec.ts`。

## 第 2 轮整改

复评 REMEDIATION 只剩 `pnpm lint` 的 4 条，逐条处理，未动 `src/` 与任何测试期望值。

### 1. 三处用例标题去掉评审编号（`dsh(no-plan-coordinate)`，`R-1-CM-DOC-2`）

`tests/client/index.spec.ts` 的 `it` 标题改为行为口径，编号删除：

| 行 | 原标题 | 现标题 | 断言的行为 |
| --- | --- | --- | --- |
| 655 | `取数失败给「读取失败」降级，空词库仍是正常态（S1）` | `取数失败降级为「读取失败」且条目不伪装成空，空词库则不算降级` | 失败时 `degraded={reason:'unavailable',key:emptyLoadFailed}` 且 `entries=[]`；空词库 `degraded=null` |
| 673 | `删除成功后收起表单；失败回可读错误键（I1）` | `删除成功收起表单，删除失败回可读错误键` | 成功后 `form=null` 且请求打到 `/prompts/a`；失败返回 `{ok:false,error:{key:errorNotFound}}` |
| 690 | `润色请求带客户端中止信号（I5）` | `润色请求把调用方传入的中止信号透传给底层请求` | `/polish` 请求携带的 `signal` 与调用方 `controller.signal` 同一实例 |

### 2. 可选链告警（`no-unsafe-optional-chaining`）

`tests/routes/prompts.spec.ts:225` 改为先取局部变量、再断言非空，最后以安全可选链断言：

```ts
const firstCall = dispatch.mock.calls[0]?.[0] as { readonly signal?: unknown } | undefined
expect(firstCall).toBeDefined()
expect(firstCall?.signal).toBeInstanceOf(AbortSignal)
```

`toBeInstanceOf` 在 `undefined` 上会失败，断言语义不变（信号透传仍被实断）。

### 3. 门禁结果（全部 RC=0）

| 命令 | RC | 证据 |
| --- | --- | --- |
| `pnpm -C packages/dsh-prompt-hub typecheck` | 0 | `task-back/impl-9.1.log` |
| `pnpm -C packages/dsh-prompt-hub test` | 0 | `task-back/impl-9.1.log`（708 passed） |
| `pnpm fmt` | 0 | 仅格式化既有改动面，未引入额外文件变更 |
| `pnpm lint`（`--deny-warnings`） | 0 | `task-back/impl-9.1.log.lint.log`（4 problems → 0 problems） |

