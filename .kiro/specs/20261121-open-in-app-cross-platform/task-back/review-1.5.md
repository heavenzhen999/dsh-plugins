---
VERDICT: APPROVED
TASK: 1.5
ROUND: 1
---

# 评审 · 1.5 注入面、线协议与集合不变量

## 核查摘要

独立核实（不采信实现者自述），全部结论来自本机实跑与 `git diff` 实读。

| 票面项 | 判定 | 证据 |
|---|---|---|
| 注入面三项 + 真实缺省 + 测试可替换 | 成立 | `editors.ts:149-186`：`systemReadFile` = `fs/promises.readFile(path,'utf8')`；`systemRun` = 异步 `execFile`（10s 超时 / 8MiB 上限 / 非零退出与 spawn 失败一律 reject）；`systemHome` = `os.homedir()`。`resolveInternals` 只补未注入项，`tests/behaviors/editors-core.spec.ts:425-463` 真读临时文件、真跑 `process.execPath`、真取 `homedir()`，并验 `rejects` 失败语义（需求 4.1 的「失败即抛、调用方逐条 catch」成立；吞错只在调用侧，缺省本身不吞） |
| 测试可替换性是真的 | 成立 | 同上第二例：注入 `home` / `run` 替身后 `toBe(stubRun)`、`partial.home()==='/home/stub'`，未注入项仍走真实实现——替换与缺省同形 |
| 线协议只改注释 | 成立 | `git diff src/shared/protocol.ts` 三处 hunk 全在 JSDoc（`BuiltinEditorStatus` 条目行、`resolved`、`OpenEditorResult.resolved`）；字段名 / 类型 / 顺序 / 可选性零改动，字节形状与 design.md:663,668 一致 |
| 集合不变量 | 已成立（非本票 diff） | `tests/shared/editor-catalog.spec.ts:234-244` 在 `HEAD` 即存在；非重言式：`TERMINAL_FAMILY`（`editor-catalog.ts:142-151` 冻写字面量 8 项）与 `idsInGroup('terminal')`（spec:139-141 按 `EDITOR_SPECS[id].group` 过滤）是两个独立读取，双向 `toEqual` + Set 相等 + 长度 8 + 无重复 + 族内每项 `group==='terminal'` |
| 不动组合根装配 | 成立 | `git status --porcelain` 仅 5 个受改文件（3 个边界内 src + 2 个对应 spec）；`src/index.ts`、`src/routes/index.ts`、`editor-catalog.ts` 零改动 |
| 边界 | WITHIN | `_Boundary: EditorRuntime, route-deps, protocol_` 三项内；未越进 EditorCatalog，未碰装配 |
| 零新增红点 | 成立 | 本机实跑见下 |

**本机机械结果**

- `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → `RC=1`，`Tests 67 failed | 469 passed (536)`。对上 1.4 状态（实现者上一票 log：67/465/532）：失败数不变、总数 +4 = 恰为本票 4 个新用例；4 例单独跑 `RC=0`（3 passed + 1 passed），故不存在「新增 1 红 + 旧 1 绿」的补偿性翻转。67 条失败主题全为旧字段（`candidates`/`macApp`/`macExecutable`/`macDeveloper`）、35 项基数、位置替代、终端条件剔除——分别归 4.1 / 4.2 / 5.1 / 5.2 / 6.1 / 6.3，均在 `tasks.md` 已登记承接票内，票外 0 条。
- `pnpm -C packages/dsh-open-in-editor typecheck` → `RC=2`，26 条，与基线同数；错误全为旧 `EditorSpec` 字段与 `TERMINAL_ROW_ID` 缺失，**无一条提及** `resolveInternals` / `iconStore` / `readFile` / `home` → 本票类型错误新增 0。
- `pnpm fmt:check` → `RC=0`（564 文件）。
- 占位标记 grep（`TODO|FIXME|TBD|XXX|HACK`）0 命中；密钥 grep 0 命中。
- RED 证据：`impl-1.5.md` E1 给出先红实测（3 例 `TypeError: resolveInternals is not a function` + 2 条新类型错误 `TS2305` / `TS2353`），与本票验收面相关，非空。

## FINDINGS

1. **Suggestion** · `resolveInternals` 与 `makeEditorRuntime` 内的既有多项缺省机制并存（`editors.ts:182-184` 走新 helper，`editors.ts:233-238` 六项仍走 inline `??`），且 `src/` 内零消费者（grep `resolveInternals` 仅命中 tests）——三项「真实缺省」在今日生产路径上**不可达**。这不违反票面（「只扩注入面缺省，不动组合根装配」，消费侧是 locator，属 2.1/2.2/3.1），但风险是后一票若沿用本文件既有 inline 风格，`resolveInternals` + `ResolvedInternals` 与其 3 例测试会成为孤儿（测试只护一个没人调用的 helper）。建议在 2.1 / 2.2 / 3.1 的开工判定里明确「注入面经 `resolveInternals` 取」或就地改回 inline——不必回改本票。
2. **Suggestion** · `tests/routes/index.spec.ts:256-265` 的注入点用例只断言「注入与不注入都成三条路由」，不验证 store 被使用；`RouteDeps.iconStore` 永不转发也照样绿——属类型级护栏而非行为护栏。可接受为 5.1 前的过渡位，5.1 转发落地时应改为「注入的 store 被真正调用」。
3. **FYI** · 实现者 CONCERNS ① 判定成立且不违规：`RouteDeps.iconStore?: IconStore`（`route-deps.ts:19-26`）只在依赖面声明，`src/routes/index.ts:37` 仍是 `makeIconsRoute({ editorRuntime: deps.editorRuntime })`。票面「本票只做可选（缺省不填）」、`design.md:201` 与 5.1 票面（`tasks.md:95`）均把转发与转必填归 5.1；且 `IconsRouteDeps.iconStore?` 与 `deps.iconStore ?? makeIconStore(deps.editorRuntime)`（`icons.ts:40,81`）已在位，5.1 只需一行转发。
4. **FYI** · 票面第 4 条的集合不变量由 1.1 落地、本票核实（未改 catalog 与 spec，`git diff` 无该文件）：断言质量足够（双向集合相等，非「同一份常量比自身」）。但需求 7.5 / 7.6 的**运行期**语义（只出最靠前具体终端行、无终端不出行）仍归 6.1 / 6.3，本票只钉住集合真源。
5. **FYI** · 实现者 CONCERNS ② 已闭合：全包 test 由本评审自己跑过一次（见上），失败集与基线同数、同比 +4 全为新增绿例，typecheck 26/26 同身份，故「注释收紧后未重跑全包」不构成残留风险。
6. **FYI** · `RUN_TIMEOUT_MS` / `RUN_OUTPUT_LIMIT` 是硬常量，无覆盖口；2.1（`reg.exe query /s`）与 4.2（PowerShell 提取）若有不同量级需求，届时按各自票面处理，本票不预扩。

## SUMMARY

本票三项交付（注入面真实缺省与可替换、可选 `iconStore` 注入点、线协议纯注释）均在边界内落地且有实证，集合不变量与全包失败归属经独立复核成立；两条非阻塞建议留给 3.1 / 5.1 承接。
