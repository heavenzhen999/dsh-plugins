---
STATUS: APPROVED
TASK: 2.5
RC: 1
EVIDENCE: task-back/review-2.5.md
---

## 变更摘要

- 真实改动 = 4 个新增文件（`prompt-hub-overlay.tsx` 85 行、`prompt-hub-overlay.module.css` 11 行、`prompt-hub-overlay.spec.tsx` 259 行/9 例、`prompt-hub-overlay-source.spec.ts` 32 行/2 例）+ `impl-2.5.md`；`git status` 显示零既有文件被修改，全在 `_Boundary: PromptHubOverlay` 内。
- 探针：`.probe` 为 `display: block; width: 100%; height: 0; margin/padding/border 0; pointer-events: none`，无 `display:none`/`visibility:hidden`；节点无行内 style、无 `hidden`，父节点即槽容器；锚点实例以 `useState(() => createPanelAnchor(probeRef))` 稳定持有（design 允许 useMemo 或 useState 稳定实例）。
- 面板接线：`state`/`trigger`/`saveEntry`/`deleteEntry`/`onReturnFocus` 原样转交；`entries`/`degraded` 按 design 浮层条目节不抄传，面板读会话状态快照（`prompt-hub-panel.tsx:191-192` 已有兜底），与 3.2 装配口径不冲突。
- 草稿面：模块级 `DRAFT_SELECTOR` + `useInput ?? noDraft`（空串）同一调用位；`inputActions` 经 `composeDraftActions` 补成完整 `PromptDraftActions`（插入被拒 + 整段写入空操作），面板不必写可选链。
- 文案：`t = identityTranslate` 缺省与面板自身缺省同值，宿主合成文案优先。
- 机械面（评审者自跑）：test RC=1、608/610，2 条红在 `tests/client/index.spec.ts`（草稿读面两例），该文件与本任务新增文件零 import 关系且 HEAD 未改 → 非本任务引入；overlay 11 例全绿（9+2）；typecheck RC=2、13 条全在 `register.ts`(8)/`client/index.ts`(5)，4 个新文件 0 条；oxfmt RC=0、oxlint 0/0；`check-repo faces styles tests coordinates slots halves barrel imports packages` 9 段 RC=0；无 TODO/FIXME/密钥。
- 判别力：锚点用例只让探针返回非零矩形、其余元素归零——未以探针矩形作锚则 `mustPanel()` 立即失败；草稿两例互为反例（有草稿换行追加 / 无草稿不加前导换行）；探针样式源码例断言 `width: 100%`/`height: 0`/`pointer-events: none` 并排除 `display: none`/`visibility: hidden`，删任一条即红。
- RED：`impl-2.5.log:312` 是真实 import 解析失败（`Tests no tests`、RC=1），随后去 `height: 0`、草稿读空串两次变异各 1 条按预期变红，与验收面相关。
- 需求映射：1.1/1.2（left/width/bottom 取自探针矩形，订阅源为 panel-anchor）、1.5（panel 父节点 == body）、2.1（零私有选择器/CSS 变量）、2.3（探针无效时 `measure()` 为 null，面板不渲染）、3.3（浮层与按钮共用同一 `PanelStateApi`）、7.1（插入换行追加语义不变）。
- FYI（边界外、非本任务引入）：HEAD 的 `prompt-hub-panel.tsx:290-297` 连续两次相同 `insertText(payload, captureInsertion())` 调用，疑似 2.3/2.4 遗留重复；本任务未触碰该文件，不影响本次判定，建议面板侧或后续任务复核。

## 证据明细

### 改动面

`git status --porcelain`（工作区，HEAD=`c0dc90f3`）：

```
?? .kiro/specs/20261216-prompt-hub-overlay/task-back/impl-2.5.md
?? packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-overlay.module.css
?? packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-overlay.tsx
?? packages/dsh-prompt-hub/tests/client/components/panels/prompt-hub-overlay-source.spec.ts
?? packages/dsh-prompt-hub/tests/client/components/panels/prompt-hub-overlay.spec.tsx
```

- `git diff --stat HEAD` 为空：无任何既有文件（launcher / panel / anchor / register / client index / tasks.md）改动，边界与任务声明一致。
- 依赖方向：仅 `import type` 引用 `entry-form` / `prompt-hub-launcher` / `prompt-entry` / `panel-state`，值导入只有 `createPanelAnchor`、`PromptHubPanel` 与样式模块，无跨边界隐藏耦合。

### 机械检查（评审者执行，日志 `/tmp/r25-{test,tc,fmt,lint,repo}.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 测试 | `pnpm -C packages/dsh-prompt-hub exec vitest run --maxWorkers=1` | RC=1；Test Files 1 failed/28 passed；Tests 2 failed/608 passed/610 |
| 新增用例 | 同上，过滤日志 | `prompt-hub-overlay.spec.tsx (9 tests)` ✓、`prompt-hub-overlay-source.spec.ts (2 tests)` ✓ |
| 失败归属 | 同上 | 两条均为 `tests/client/index.spec.ts`：`非空草稿点「覆盖」先要确认，确认前不写草稿`、`追加时草稿非空则以换行分隔`；该文件与 `src/client/index.ts` 对 `overlay` 零引用（grep 无命中），本任务只新增文件 → 非本任务引入，属 3.1/3.2 承接 |
| 类型 | `pnpm -C packages/dsh-prompt-hub typecheck` | RC=2；13 条：`src/client/components/panels/register.ts` 8、`src/client/index.ts` 5；4 个新文件 0 条 |
| 格式 | `pnpm exec oxfmt --check <4 文件>` | RC=0 |
| Lint | `pnpm exec oxlint <4 文件>` | RC=0，0 warnings / 0 errors |
| 占位标记 | grep `TODO|FIXME|TBD|HACK|XXX` | 0 命中 |
| 密钥 | grep `sk-...|api_key|Bearer` | 0 命中 |
| 门禁 | `node scripts/check-repo.mjs faces styles tests coordinates slots halves barrel imports packages` | RC=0，9 段通过 |

### 规格对照

- **design「PromptHubOverlay」**：`PromptHubOverlayInjected` 五字段与 `PromptHubOverlayProps`（`t?`/`useInput?`/`inputActions?`）逐字对应；`probeRef` + 稳定锚点实例、草稿取法与空串兜底、`inputActions` 合并、探针独立于面板、面板自行 portal、`t ?? identityTranslate` 六条要点全部落点。
- **design「System Flows」**：状态订阅 → 浮层渲染、探针测量路径与实现一致（`state.setOpen(true)` 驱动，面板 effect 内 `apply(anchor.measure())` 保证首帧几何）。
- **design「Data Models」**：`PanelSession['saveEntry']` 以等价结构签名落地（`deleteEntry` 放宽为 `Promise | 值`，是超集、对 `ClientShares` 仍可赋值，不构成替换）；`entries/degraded` 属共享库快照，由 `state` 承载，符合隔离边界。
- **design「Testing Strategy」** 组件测试四条（探针存在且保持布局、portal 到 body、打开聚焦搜索框、草稿 props 适配）与 tasks 2.5 五条覆盖全部有对应用例，另有文案回退两例。
- **requirements 1.1 / 1.2 / 1.5 / 2.1 / 2.3 / 3.3 / 7.1**：见变更摘要第 9 条逐条映射；2.3 的「无有效几何不渲染」由 2.3 面板用例承重，本任务只负责传入探针锚点，无缺口。

### 判别力复核（变异敏感性）

1. 锚点：`getBoundingClientRect` 仅对 `data-testid="prompt-hub-overlay-probe"` 返回 `left=40/width=512/top=500`，其余归零；面板若不以探针为锚则 `measure()` 为 null、`mustPanel()` 失败，且 `left/width/bottom` 三条断言钉住矩形三项透传。
2. 草稿兜底：有 `useInput` 断言 `'正在写的草稿\n' + body`，无 `useInput` 断言 `body`（无前导换行）；两者互为反例，兜底若改非空串即红。
3. 探针布局：源码例钉 `width: 100%`、`height: 0`、`pointer-events: none`，并显式否定 `display: none` / `visibility: hidden`；行为例钉无行内 style、非 hidden、父节点为槽容器（jsdom 不加载样式模块，源码例是该面的唯一可判承载）。
4. 文案：宿主 `t` 时断言 `宿主:${KEY.panelTitle}`、无 `t` 时断言 `KEY.panelTitle`，覆盖「宿主合成文案优先 / 键回退」双向。

### 观察项

- `saveEntry`/`deleteEntry` 接线用例只断言「新增/删除入口存在」，未点击走通保存调用；因 `PromptHubOverlayProps` 已把它们定为必填、且 tasks 2.5 未要求该面用例，记为 Suggestion（非阻断），3.2 装配与后续面板用例可覆盖。
- `useInput` 若在运行中由缺省变为提供，`useInput ?? noDraft` 会改变 hook 数量；宿主按会话注入、生命周期内稳定，实际不可达，笔记备查。
- 上述边界外 `insertText` 重复调用（HEAD 既有）建议面板侧复核，不影响本任务。

### 回执

- model: deepseek-v4.1-flash（派发链路指定；会话内无自省接口）
- reasoning_effort: 派发侧指定，会话内不可自省
