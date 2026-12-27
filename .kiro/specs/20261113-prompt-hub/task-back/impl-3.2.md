---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log
---

# 票 3.2 回执 · 词库四个端点

## 变更摘要

- 新增动作文件 `src/routes/prompts.ts`：`GET`/`POST` 集合端点（`exact`）+ `PATCH`/`DELETE` 单条端点（`prefix`），四条全部经 `makeGuardedRoute` 装配；路径只取 `PROMPT_HUB_API` 常量，本文件零路径字面量。
- 方法分流：`WebRoute` 注册维度只有 `(kind, path)`（`@deepseek-ai/dsh-host-webserver` 无方法字段、同键 `register` 直接抛错），故同路径多方法在 handler 内按 `req.method` 分流；分流只读这一个请求元数据，每个分支的第一段仍是 loopback 围栏。
- `GET` 的 `degraded` 取 `PromptStore.load()` 的 `missing` / `corrupt` 与 `path`（需求 8.3/8.4），条目仍由 `PromptService.list()` 出（排序不变）；`ok` 时不写这两个字段。
- 错误映射：`invalid-entry`→400（`detail.fields`）、`not-found`→404、`store-write-failed`→500（`detail.path` / `operation`）；body 形状错由守卫回 400 `body-invalid`。**未引入 409**，未新增错误码（`PROMPT_HUB_STATUS_BY_CODE` 未动）。
- `routes/index.ts`：`makeRoutes` 产出两条端点（`exact` 在前，`prefix` 在后）；依赖面 `PromptHubRoutesDeps extends PromptsRouteDeps`（`promptService` / `store` / `logError?`）。
- `routes/shared/route-face.ts`：按 `tasks.md` 的 Implementation Notes 第三条，日志消息尾部补 `code=internal`（措辞对齐设计 §Monitoring）；接缝签名、上下文与缺省不输出行为均未变。
- `tests/routes/prompts.spec.ts`：新增 11 条端点用例（GET 3 / POST 3 / PATCH 3 / DELETE 2）；把 3.1 的 `makeRoutes({}) === { routes: [] }` 改写成**持久不变量**「清单导入集合恰等于动作文件集合」；日志用例补正向断言（`path` / `stage=dispatch` / `type=Error` / `code=internal`）。
- 未改 `tasks.md` / `design.md` / `requirements.md` / `package.json` / `pnpm-lock.yaml`；未建 git 提交、未引新依赖、未碰 client 半区。

## 证据明细

### RED（断言级，先跑出失败再实现）

`task-back/impl-3.2-red.log`（实现未写、用例已写）：

```text
AssertionError: GET/POST 集合端点（exact /prompts）未进 routes 清单: expected undefined to be defined
...
Test Files  1 failed (1)
     Tests  11 failed | 19 passed (30)
```

红因是**端点未进清单**这条断言（`expect(route).toBeDefined()`），不是模块缺失；19 条 3.1 既有用例同时保持绿。

### 变异自检（两次，跑单文件后立即还原，见 `task-back/impl-3.2-mutation.log`）

1. **未知 id → 404 改成 500**（`promptErrorToRoute` 的 `not-found` 分支改成 `routeError('unknown')`）：
   `2 failed | 28 passed`（`RC=1`）—— 两条 404 用例转红，`AssertionError: expected 500 to be 404`（PATCH 未知 id、DELETE 未知 id 各一）。
2. **body 校验短路**（`shape: isCreateBody` / `shape: isUpdateBody` 改成 `() => true`）：
   `2 failed | 28 passed`（`RC=1`）—— 两条 400 用例转红，`AssertionError: expected { error: { …(2) } } to deeply equal { error: { code: 'body-invalid' } }` 与 `expected 200 to be 400`。
3. 还原核对：`diff -q` 备份与工作副本 → `RESTORED=identical`。

> 本轮整改：变异 log 每条都补了命令回显（变异脚本一行 + `$ pnpm -C packages/dsh-prompt-hub exec vitest run tests/routes/prompts.spec.ts` + 还原 `cp`），两次变异的 `RC=1` 也写进了文件。

### GREEN（验收命令四条，全文落桶 `task-back/impl-3.2.log`；每条都带命令回显 + `RC=`）

```text
$ pnpm -C packages/dsh-prompt-hub test
    Test Files  7 passed (7) / Tests  114 passed (114)   # prompts.spec.ts 30 条
RC=0
$ pnpm check:repo
check:repo通过（扫描 18 段 / 10 包（插件包 9 + 源码直出共享库 1））
RC=0
$ pnpm exec tsc -b packages/dsh-prompt-hub
RC=0
$ pnpm exec oxfmt --check packages scripts
All matched files use the correct format.   # 597 files
RC=0
```

> 本轮整改：`tests/routes/prompts.spec.ts` 有一行超宽令强制 `fmt:check` 整仓红，已 `pnpm exec oxfmt` 该文件（仅换行、零语义变化），整仓格式门从红转绿（597 文件全合规）。

### 写失败 500 不吞用户内容（需求 8.6）

用例走真 `createPromptStore`（临时目录）+ 真 `PromptService`：先 `save` 一份既有条目并记下文件全文 → `chmod 0o500` 目录 → 路由 `POST` 得 `500` / `store-write-failed` / `detail.path` = 数据文件 → 断言 `JSON.stringify(payload)` **不含**用户正文、且失败后磁盘文件与写入前**逐字相同**（原内容仍在，无半截写）。文件在 `tests/routes/prompts.spec.ts` 的「写失败回 500 …」一条。

### 文件拆分说明

- 按 `R-2-CM-PKG-7` 落 `src/routes/prompts.ts` 一个动作文件：集合路径 `/prompts`（GET+POST）与它的 `:id` 子路径（PATCH+DELETE）是同一动作族，设计 §File Structure Plan 与《Components and Interfaces》末段都写明 `Routes → src/routes/{index,prompts,polish}.ts`（`prompts.ts` 一文件承载四个方法）。
- `pnpm check:repo` 的 `faces` 段**未**判出「一文件多动作」（该段对 `routes/` 只把数组字面量里带顶层 `path` 的元素计为一个动作定义；本文件用 `makeGuardedRoute` 调用装配、无数组动作表），故不需要再拆；实测 `RC=0` 通过。
- 一个文件内两条注册（`exact /prompts` 与 `prefix /prompts`）是 `(kind, path)` 不同的两条 `WebRoute`，`prefix` 也匹配集合路径本身，故清单顺序把 `exact` 放前。

### 边界说明（两处票外文件的必要改动）

- `src/routes/index.ts`：`tasks.md` Implementation Notes 第一条要求「3.2 建动作文件时同批把动作加进清单」，故 `makeRoutes` 从 `[]` 改为两条端点；`PromptHubRoutesDeps` 由「只有 `logError`」改为「`extends PromptsRouteDeps`」（原 `logError` 文档注释随字段移到动作文件，字段面不变）。
- `src/routes/shared/route-face.ts`：Implementation Notes 第三条要求补 `code=internal` 与正向断言；改的是消息字符串尾巴一处 + 用例两行断言。`ctx.logger` 的实际接线仍在组合根（`src/index.ts` 的 `apply` 目前为骨架，属后续装配票），本票未触碰。

### 执行路由

派发未显式给 `model` / `reasoning_effort`，本次按父会话继承的执行路由运行（`impl-3-2`）。
