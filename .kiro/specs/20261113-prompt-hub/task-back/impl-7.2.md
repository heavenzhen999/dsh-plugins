---
STATUS: DONE
TASK: 7.2
RC: 0
EVIDENCE: task-back/impl-7.2.log
---

## 变更摘要

- 新增 `src/client/components/panels/polish-action.tsx`：润色按钮三态机 `idle → running → shown | error`，点击读当前草稿并发一次请求，进行中按钮 `disabled` + `aria-busy` 并可取消。
- 结果面板给「替换 / 复制 / 放弃」：只有「替换」调 `inputActions.setDraft`；放弃、关闭按钮、`Esc` 走同一动作（丢弃在途、回 idle），草稿不变；写入面类型上没有 `submit`，润色不发送消息。
- 取消语义按已定口径：结论 `{ ok: false }` 且 `error` 缺省（与宿主侧同形），不新增协议码、不借用 `model-unavailable`；客户端 30s 超时归协议已有的 `timeout` 码 + `error.timeout` 文案，可重试。
- 复制走 `@deepseek-ai/dsh-client-ui-primitives` 的 `writeClipboard`（可注入替身），未写 `navigator.clipboard` 包装；复制失败不丢结果正文。
- 新增 `polish-action.module.css`（token 取 `--dsw-*`，几何行内按锚点实测写）与 `tests/client/components/panels/polish-action.spec.tsx`（13 例）；同时提供 `registerPolishButton`（id `prompt-hub-polish`、order 13），供按钮开关的实时挂摘接线。
- 无第三方依赖新增；`src/client/**` 注释外零中文字面量（脚本核对 0 命中）。

## 证据明细

目录：四条必需路径 29–39 ｜ 需求与设计对照 40–45 ｜ CONCERNS 46–51

| 项 | 值 |
| --- | --- |
| 变更文件 | `src/client/components/panels/polish-action.tsx`（新增）、`src/client/components/panels/polish-action.module.css`（新增）、`tests/client/components/panels/polish-action.spec.tsx`（新增）、`tests/stubs/ui-primitives.ts`（补 `writeClipboard` 替身） |
| 测试 | `pnpm -C packages/dsh-prompt-hub test` → RC=0，20 文件 / 617 用例全绿（本票新增 13 例） |
| 类型 | `pnpm -C packages/dsh-prompt-hub typecheck` → RC=0 |
| 附加门 | `oxlint --deny-warnings packages/dsh-prompt-hub` → RC=0；`pnpm fmt:check` → RC=0 |
| RED | 见 `task-back/impl-7.2-red.log`：`Error: Failed to resolve import "../../../src/client/components/panels/polish-action.tsx"`，该 spec 收集为 0 例，RC=1 |

### 四条必需路径（票面「可观察完成」）

| 路径 | 用例 | 断言要点 |
| --- | --- | --- |
| 进行中禁用 | `进行中：按钮禁用、显示润色中，重复点击不发起第二次请求` | `disabled` / `aria-busy="true"` / 文案取 `polish.running`；再点一次请求数仍为 1 |
| 取消丢弃 | `取消：取消之后返回的结果被丢弃，草稿不变、面板关闭` | 取消后才 resolve 的成功结果不入面板、不写草稿、按钮回可用 |
| 替换生效 | `替换：只有这条路径写草稿，只写一次，写完关闭结果面板` | 展示期间 `setDraft` 0 次；点替换后 `setDraft` 恰 1 次且入参为润色正文 |
| 放弃不变 | `放弃：草稿不变、面板关闭`（另有 `关闭按钮` / `Esc` 两例） | `setDraft` 0 次、草稿仍为原文、面板卸载 |

其余用例：复制走注入剪贴板面且面板留在原地、复制默认路径命中共享 `writeClipboard` 替身、失败给 `error.timeout` 可读文案并可重试、结果面板 portal 到 `body` 且底边 = 卡片上沿 −8px（卸载后锚点订阅归 0）、注册元数据（槽名常量 / id / order 13 / locale NS / 退订）、`startPolishRun` 的取消形状与 30s 超时形状。

### 需求与设计对照

- 需求 6.1（发起 + 进行中禁重复）、6.2（三处置、只有替换改草稿）、6.6（可取消、取消后草稿不变）、6.7（只动当前草稿、不发消息）、7.3（按钮以其 id/order 注册，供开关关闭即摘除）逐条被上表用例点名承载。
- design 的 `PromptButton / PolishButton` 段（id `prompt-hub-polish`、order 13、状态机 `idle → running → shown | error`、`writeClipboard` 复用口径）；System Flows 的润色链路（读草稿 → 请求 → 只有替换 `setDraft`；面板关闭即放弃）；Error Handling（错误只渲染文案键，不解析原文）。
- 取消/放弃/关闭/卸载四路共用 `abandon()`：推进运行序号 + 让在途运行原地收口 → 迟到结果按序号丢弃，草稿不变不靠时序侥幸。

### CONCERNS

1. `tests/stubs/ui-primitives.ts` 追加 `writeClipboard` 与 `clipboardWritesSnapshot`：越出 `_Boundary: client/panels/polish-action_` 的测试支撑改动。原因——vitest 把 `@deepseek-ai/dsh-client-ui-primitives` 整块 alias 到该替身，缺该导出会让本模块的值 import 直接解析失败；替身只镜像签名，不参与生产代码。
2. 本票顺带落了 `registerPolishButton`（id/order 元数据）。原因——design 的 `PromptButton / PolishButton` 段把 id/order 归给本组件，7.4 需要挂点存在才能做「开关关闭即不注册」。本票不实现开关联动，只提供注册函数与元数据用例。
3. 复制失败复用 `KEY.errorUnknown`（面板内联提示、结果正文保留）。原因——润色段字典没有剪贴板专用键，`i18n/` 属 5.4 已收口面，本票不越界改字典。
4. 客户端 30s 超时只在组件侧收口结论，未把 `AbortSignal` 传到宿主 `polish()`（票面明确归 9.1）。当前表现：超时后 UI 立即给可读错误并可重试，宿主侧请求自行按其墙钟上限结束。
