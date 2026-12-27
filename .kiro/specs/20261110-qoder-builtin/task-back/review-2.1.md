---
VERDICT: APPROVED
TASK: 2.1
RC: 0
---

## 评审摘要

门禁实测（自跑，非采信回执）：`pnpm -C packages/dsh-open-in-editor test` RC=0（Test Files 25 / Tests 381）；`typecheck` RC=0；`node scripts/check-repo.mjs` RC=1，全文仅 1 处 —— `R-2-CM-PKG-7: 动作文件未进清单 src/routes/index.ts`，除该条外无其它报错。改动面：仅两个未跟踪新文件 `src/routes/editors.ts`、`tests/routes/editors.spec.ts`（外加 `task-back/impl-2.1.md`），无既有文件被改。

## 逐条核查

### 1. 守卫顺序与语义（design.md § 组件与接口 · EditorsRoute，行 225-239；错误处理行 311-322）

三段式与 design「校验 → 委派 → 响应」一致：`editors.ts:32` 本机围栏 → `:39` 方法围栏 → `:47-51` 委派探测（含 fail-open）→ `:54` 写回。逐项：

- 非本机 403：`writeJson(res, 403, { error: { code: 'loopback-denied' } }, NO_STORE)`（`:32-35`），信封形状与 `run.ts:57-61` 的 `writeCodeError` 同形（无 detail 时同字节），未自造第二套错误体。判定体是共享 `isLoopbackRequest`（socket + Host + sec-fetch-site + Origin 四重），fail-closed。
- 非 GET 405 + `allow: GET`：`:39-43`，`{ ...NO_STORE, allow: 'GET' }`，先于探测返回，不触发探测。HEAD/OPTIONS/POST/PUT/PATCH/DELETE 全部落此分支，测试逐个覆盖（`editors.spec.ts:119-128`）。
- 探测抛错 fail-open 空表 200：`:47-51` catch 后 `editors = []`，不落 500、不发错误信封，对齐错误处理表「探测失败 → 返回空表」与 design 行 238「不 500」。
- 成功 `{ editors }` + `cache-control: no-store`：`:54`，`NO_STORE` 对 200/403/405 一律生效（后置条件的超集，无害）。
- 无绕过路径：方法判定用 `!== 'GET'` 白名单式否判（非黑名单），未识别方法一律 405；非本机 + 非 GET 组合先命中 403（顺序钉死，`editors.spec.ts:149-153`）。405 无 body 是设计允许的（API 契约错误列只写「405 非 GET」，protocol 9 码稳定，不为方法不允许新增码），`editors.ts:38` 有对应在码注释。

### 2. 是否只做委派（design.md 行 192-224 / 行 84「host 只回答装没装」）

是。`:48` 唯一数据来源是注入的 `deps.editorRuntime.detect()`，`EditorsRouteDeps`（`:20-23`）只声明 `editorRuntime` 一件事。文件内无 `spawn` / `node:child_process` / `resolveExecutable` / PATH 解析，无缓存字段（每请求现探，符合行 221「探测不缓存」）。

### 3. 响应形状收口（design.md 行 236、行 308）

`import { OPEN_IN_EDITOR_API, type OpenEditorsPayload } from '../shared/protocol.ts'`（`:17`），`:46` 的局部变量类型直接取 `OpenEditorsPayload['editors']`，`:54` 用 `satisfies OpenEditorsPayload` 钉形；无手搓字段名、无自造 `result` 外层包装。端点常量取 `OPEN_IN_EDITOR_API.editors`（`:57`），与 protocol 唯一真源一致（测试 `:85` 另有一道字面量锁）。

### 4. 集成测试判别力（design.md 行 329-331 测试策略首条）

12 组 / 15 例，非空壳：

- 两类 200 均断言 body：空表例断言 `payload === { editors: [] }` 且 `error` 为 undefined（`:94-95`），有编辑器例断言 `{ editors: [...INSTALLED] }` 全字段（id/name/resolved，`:104`）——形状错误的实现会红。
- 4xx 断言值而非仅状态码：405 例断言 `headers.allow === 'GET'` 且 `detect` 未被调用（`:125-126`）；403 例断言 `error.code === 'loopback-denied'`、`editors` 为 undefined、`detect` 未被调用（`:136-138`）。
- 判别性反向验证：返回多加字段、漏 `cache-control`、把探测提前到围栏之前、把 403/405 写成 200，均至少有一例变红；403/405 的「不触发探测」断言正是把这三段顺序钉死的手段。
- 另覆盖 IPv6 `::1` 与 IPv4-mapped 放行（`:141-147`）、路由形状（`:82-87`）、探测抛错 fail-open（`:107-115`）。
- 全部 IO 经 deps 注入（`detect` 用 `vi.fn`），不读 PATH、不依赖本机是否装 Qoder，与「集成（node）」策略一致的测试缝。

### 5. 边界（`_Boundary: EditorsRoute_`）

`git status --porcelain` 只有两个新文件与回执 md：未改 `open-editor` 路由（该文件尚不存在，属 2.2/3.x）、未改 `src/index.ts`、未改 `src/client/**`、未改 `src/shared/protocol.ts`、未改 `routes/index.ts`、未勾 `tasks.md`。

### 已知中间态复核（非缺陷）

`R-2-CM-PKG-7: 动作文件未进清单 src/routes/index.ts` 确为该任务边界外：登记需把 `routes/index.ts` 的 `RouteDeps` 从 `{ dirExists, runtime }`（`run.ts:34-37`）扩为含 `editorRuntime`，连带改 `src/index.ts:107` 的 `makeRoutes({ dirExists: realDirExists, runtime })` 装配，并打破既有 `tests/routes/run.spec.ts:89-90` 的 `expect(routes).toHaveLength(1)` 与 `routes[0]` path 断言。三处均属 2.2/4.1 边界，已实测确认，不是 2.1 可收敛的项。除此之外 check:repo 无其它报错，符合父控制器裁决。

### 机械检查

- 占位标记 / 硬编码密钥：两新文件零命中（`TBD|TODO|FIXME|HACK|XXX|credential` 全无）。
- 静态检查：`tsc --noEmit` RC=0；`check:repo` 仅上述 1 处。
- RED 证据：已核 `.kiro/specs/20261110-qoder-builtin/task-back/impl-2.1.log` 第 1-19 行 `===== RED (before implementation) =====` + `Cannot find module '../../src/routes/editors.ts'` + 既有 366 例全绿；第 25-30 行 GREEN 变为 `Tests 381 passed (381)`。证据存在且与验收标准相关（新增路由文件缺失即红）。
- 错误处理：fail-open 分支有专门用例，无静默吞错（catch 只归一为空表，语义即设计明文）。

## 非阻塞发现

- **S1（Suggestion）「探测不缓存」缺直接断言面。** design 行 221 与行 239 的后置条件要求每请求现探，但 15 例均为单次 `invoke`（每例新建路由实例），若日后在 `makeEditorsRoute` 闭包内加记忆，现有用例仍全绿。建议 4.1 面清单接入时补一条「同一 route 实例连续两次 GET → `detect` 调用 2 次」的用例。
- **S2（FYI）405 无 body 与其余错误响应不统一。** 设计允许（无对应错误码），但 client 侧若未来统一解析 `{ error: { code } }`，405 会是唯一空体分支；2.x 客户端任务读 405 时应按空体处理。
- **S3（FYI）403/405 附带 `cache-control: no-store` 是后置条件的超集**，与 `run.ts` 的 403（无该头）略有差异，无害，仅记录。

## 结论

任务 2.1 的可观察行为（空表 200、有编辑器 200、405 + allow、403 loopback-denied、探测异常 fail-open 空表）全部落地且有可失败集成测试支撑；路由确为「校验 → 委派 → 响应」三段且探测逻辑只在 1.3 的 `EditorRuntime.detect`；响应形状经 `OpenEditorsPayload` 收口；未越 `_Boundary: EditorsRoute_`；check:repo 唯一报错为已裁决的清单登记中间态。需求 1.1 / 1.3 的 host 侧承载成立，批准。
