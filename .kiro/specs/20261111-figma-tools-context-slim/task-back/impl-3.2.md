---
STATUS: DONE
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-3.2.log（GREEN）、task-back/red-3.2.log（RED 探针）
---

## 变更摘要

只改测试三件（`src/**` 零改动；RED 探针用 `git checkout` 已撤回，`git status` 仅三个 spec 文件）：

1. `tests/tools/shared/tool-map.spec.ts:158` — 换掉 `tool-map.spec.ts:160` 的 `typeof` 恒真式（`typeof` 恒为字符串），改为运行期断言旧名**不静默成功**：`mapCall('figma_approval_reset', {})` 落空为 `undefined`（无本地分支），或若将来改成显式拒绝则必须 `ok:false` + `upstream-error`；类型面仍由 `@ts-expect-error` 钉死。
2. 新增 `describe('回归断言 · 6.2 / 6.3：错误的码与文案不变')`（`:582`）四例：
   - `:583` 未知 kind `not_a_kind` → 整对象 `{ ok:false, errorCode:'upstream-error', message:'figma_edit.kind 不在允许集合：not_a_kind' }`；
   - `:592` `figma_read` 同类：`errorCode` 同一闭集码，文案前缀仍是 `figma_read.kind 必须是 `、含「或任一上游读工具名」、且不回显非法值；
   - `:602` `figma_edit` 缺 kind → 既有文案 `…不在允许集合：undefined`，`not.toThrow()`；
   - `:611` `figma_files` 缺 action → 既有文案 `figma_files.action 必须是 "list" 或 "use"`，`not.toThrow()`。
3. `tests/tools/tool-registry.spec.ts` — 装配面：
   - `:99`（`makeHarness.get`）改为「注册过的名字才查得到」，让 `ctx.tools.get()` 断言有意义而不是替身空转；
   - `:320` 新增 `ctx.tools.get('figma_approval_reset') === undefined`，并以 `figma_read` 为已注册正例对照；
   - ~~`:330` 运行期映射断言~~ 已删除：提交门禁 lint（R-1-CM-TYPE-2）禁止 `as never`；该断言与 `tool-map.spec.ts:158` 重复，且后者用 `@ts-expect-error` 无 cast，强度更高。
4. `tests/behaviors/index.spec.ts:260` — 宿主行为用例：装配后 5 个定义名逐个 `tools.get()` 可得（正例），旧名 `figma_approval_reset` 查不到（非静默成功）。

「更新常量真源断言与注册装配断言、删除撤销工具用例」在任务 3.1 已落地并复核仍成立（`FACADE_TOOL_NAMES` 恰 5 项、`buildFigmaToolDefinitions` 恰 5 个、disposer 6 项 = 5 工具 + `tools/pre-execute`、无残留撤销用例）；本任务只补 3.1 遗留的恒真式与三条回归缺口。

## 三条回归断言的失败路径（RED 实测）

RED 探针（临时回退生产行为，随后 `git checkout --` 撤回）：`mapCall` 加回旧名静默成功分支、`registerFigmaTools` 重新注册旧名、三处错误文案改写。

| 断言 | 探针下的失败表现 |
|---|---|
| 旧名不可调用 / 不静默成功 | `tool-map.spec.ts:158`、`tool-registry.spec.ts:320`、`behaviors/index.spec.ts:260` 三处 FAIL（注册面回 6 个、`get` 查得到、`mapCall` 回 `ok:true`）；RED 日志里还有一条当时的 `:330`（现已删除） |
| 未知 kind 码与文案不变 | `figma_edit` / `figma_read` 两例 FAIL（码或前缀不匹配） |
| 必填参数缺失报错不变 | `figma_edit` 缺 kind、`figma_files` 缺 action 两例 FAIL |

RED 结果：`RC=1`，3 files / **26 tests failed | 252 passed**（含被探针连带的既有用例，如「register 恰 5 次」；其中 1 条为后来按 lint 要求删除的 `:330` 副本）。

## 验证

| 命令 | RED | GREEN |
|---|---|---|
| `pnpm exec vitest run <3 spec>` | RC=1，26 failed / 252 passed | — |
| `node_modules/.bin/oxlint --config .oxlintrc.json <3 spec>` | — | **RC=0，0 warnings / 0 errors** |
| `pnpm -C packages/dsh-figma-mcp test` | — | **RC=0，18 files / 442 tests passed** |
| `pnpm -C packages/dsh-figma-mcp typecheck` | — | **RC=0** |

用例增量：436 → 442（**+6**：tool-map +4 回归例，registry +1 装配例，behaviors +1 行为例；`typeof` 恒真式那例原地替换，不增不减）。

## 附注

- `review-3.1.md` 发现 4（`src/behaviors/session-port.ts:16,57` 注释仍以旧名举例）属纯注释、在 `src/**`，本任务硬约束为「只改测试」，未动；如需收口请另派文档任务。
- 未改 `tasks.md`、未提交、未改参数 / kind / 工具面。
